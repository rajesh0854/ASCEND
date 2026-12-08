"""Optional fallback engine: `pip install faster-whisper` and set STT_ENGINE=faster_whisper."""
from __future__ import annotations

import numpy as np

from .base import STTEngine, STTResult


class FasterWhisperEngine(STTEngine):
    name = "faster_whisper"

    def __init__(self, model_size: str = "small.en", threads: int = 8, cache_dir: str | None = None):
        self.model_size, self.threads, self.cache_dir = model_size, threads, cache_dir
        self.model = None

    def load(self) -> None:
        from faster_whisper import WhisperModel

        self.model = WhisperModel(self.model_size, device="cpu", compute_type="int8", cpu_threads=self.threads,
                                  download_root=self.cache_dir)

    def transcribe(self, audio: np.ndarray, language: str = "en") -> STTResult:
        segs, _ = self.model.transcribe(audio, language=language, word_timestamps=True, vad_filter=True)
        words, texts = [], []
        for s in segs:
            texts.append(s.text)
            words += [{"w": w.word.strip(), "start": w.start, "end": w.end} for w in (s.words or [])]
        return STTResult(text=" ".join(t.strip() for t in texts).strip(), words=words, duration=len(audio) / 16000)
