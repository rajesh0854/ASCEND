"""Loads the configured STT engine in the background and serialises inference on one worker thread."""
from __future__ import annotations

import asyncio
import logging
import threading
import time
from concurrent.futures import ThreadPoolExecutor

import numpy as np

from ...config import get_settings
from .base import STTEngine, STTResult

log = logging.getLogger(__name__)


class STTManager:
    def __init__(self) -> None:
        self.engine: STTEngine | None = None
        self.state = "idle"  # idle | loading | ready | error | disabled
        self.error: str | None = None
        self.load_seconds: float | None = None
        self._executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="stt")
        self._lock = threading.Lock()
        self.stats = {"requests": 0, "audio_s": 0.0, "compute_s": 0.0}

    def _build(self) -> STTEngine:
        s = get_settings()
        if s.stt_engine == "faster_whisper":
            from .faster_whisper_engine import FasterWhisperEngine
            return FasterWhisperEngine(threads=s.stt_threads, cache_dir=str(s.models_dir))
        from .cohere_nano import CohereNanoEngine
        return CohereNanoEngine(s.stt_model_id, s.stt_threads, str(s.models_dir))

    def start_loading(self) -> None:
        s = get_settings()
        if s.stt_engine == "none":
            self.state = "disabled"
            return
        with self._lock:
            if self.state in ("loading", "ready"):
                return
            self.state, self.error = "loading", None

        def work():
            t = time.time()
            try:
                eng = self._build()
                eng.load()
                self.engine, self.state = eng, "ready"
                self.load_seconds = round(time.time() - t, 1)
                log.info("STT engine %s ready in %.1fs", eng.name, self.load_seconds)
            except Exception as e:  # noqa: BLE001
                self.state, self.error = "error", f"{type(e).__name__}: {e}"[:400]
                log.exception("STT engine failed to load")

        self._executor.submit(work)

    async def transcribe(self, audio: np.ndarray, language: str = "en") -> STTResult:
        if self.state != "ready" or not self.engine:
            if self.state == "idle":
                self.start_loading()
            raise RuntimeError(f"Speech recognition is {self.state}" + (f": {self.error}" if self.error else ""))
        loop = asyncio.get_running_loop()
        t = time.time()
        res = await loop.run_in_executor(self._executor, self.engine.transcribe, audio, language)
        self.stats["requests"] += 1
        self.stats["audio_s"] += res.duration
        self.stats["compute_s"] += time.time() - t
        return res

    def status(self) -> dict:
        s = get_settings()
        st = self.stats
        return {"engine": s.stt_engine, "model": s.stt_model_id if s.stt_engine == "cohere_nano" else s.stt_engine,
                "state": self.state, "error": self.error, "load_seconds": self.load_seconds,
                "realtime_factor": round(st["audio_s"] / st["compute_s"], 1) if st["compute_s"] else None,
                "requests": st["requests"]}


stt_manager = STTManager()
