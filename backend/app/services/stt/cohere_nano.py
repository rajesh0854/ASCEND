"""Cohere Transcribe 2 Nano via Hugging Face transformers, CPU."""
from __future__ import annotations

import logging
import os

import numpy as np

from .base import STTEngine, STTResult

log = logging.getLogger(__name__)


class CohereNanoEngine(STTEngine):
    name = "cohere_nano"

    def __init__(self, model_id: str, threads: int, cache_dir: str):
        self.model_id = model_id
        self.threads = threads
        self.cache_dir = cache_dir
        self.processor = None
        self.model = None

    def load(self) -> None:
        os.environ.setdefault("HF_HOME", self.cache_dir)
        import torch
        from transformers import AutoModelForSpeechSeq2Seq, AutoProcessor

        torch.set_num_threads(self.threads)
        self.processor = AutoProcessor.from_pretrained(self.model_id)
        self.model = AutoModelForSpeechSeq2Seq.from_pretrained(self.model_id, dtype=torch.float32).eval()
        # warm-up so the first real request is fast
        self.transcribe(np.zeros(16000, dtype=np.float32))

    def transcribe(self, audio: np.ndarray, language: str = "en") -> STTResult:
        import torch

        duration = len(audio) / 16000
        if duration < 0.3 or float(np.abs(audio).max(initial=0)) < 1e-4:
            return STTResult(text="", words=[], duration=duration)
        proc, model = self.processor, self.model
        inputs = proc.apply_transcription_request(audio, language=language).to(model.device, dtype=model.dtype)
        with torch.inference_mode():
            out = model.generate(**inputs, return_alignment_logits=True)
        texts = proc.batch_decode(out.sequences, skip_special_tokens=True)
        words: list[dict] = []
        try:
            ts = proc.align_word_timestamps(texts, out.alignment_logits, inputs["attention_mask"], language,
                                            audio_chunk_index=inputs["audio_chunk_index"])
            ts = ts if isinstance(ts, dict) else ts[0]
            text = ts["text"]
            words = [{"w": c["text"], "start": float(c["timestamp"][0]), "end": float(c["timestamp"][1])}
                     for c in ts.get("chunks", []) if c.get("timestamp") and c["timestamp"][0] is not None]
        except Exception as e:  # noqa: BLE001 - timestamps are a bonus
            log.debug("timestamp alignment failed: %s", e)
            text = proc.decode(out.sequences, skip_special_tokens=True,
                               audio_chunk_index=inputs["audio_chunk_index"])[0]
        return STTResult(text=text.strip(), words=words, duration=duration)
