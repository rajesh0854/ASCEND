"""Audio decoding/encoding helpers."""
from __future__ import annotations

import io
import uuid
from pathlib import Path

import numpy as np
import soundfile as sf

from ...config import get_settings


def decode_to_16k_mono(data: bytes) -> np.ndarray:
    """Decode any container/codec (webm/opus, wav, mp3, flac...) to float32 mono 16 kHz using PyAV."""
    import av

    out: list[np.ndarray] = []
    with av.open(io.BytesIO(data)) as container:
        stream = next(s for s in container.streams if s.type == "audio")
        resampler = av.AudioResampler(format="flt", layout="mono", rate=16000)
        for frame in container.decode(stream):
            for f in resampler.resample(frame):
                out.append(f.to_ndarray().reshape(-1))
        for f in resampler.resample(None):
            out.append(f.to_ndarray().reshape(-1))
    return np.concatenate(out).astype(np.float32) if out else np.zeros(0, dtype=np.float32)


def pcm16_to_float(data: bytes) -> np.ndarray:
    return np.frombuffer(data, dtype="<i2").astype(np.float32) / 32768.0


def save_flac(user_id: int, audio: np.ndarray) -> str:
    audio_id = f"{user_id}_{uuid.uuid4().hex}"
    sf.write(audio_path(audio_id), audio, 16000, format="FLAC", subtype="PCM_16")
    return audio_id


def audio_path(audio_id: str) -> Path:
    if not all(c.isalnum() or c == "_" for c in audio_id):
        raise ValueError("bad audio id")
    return get_settings().audio_dir / f"{audio_id}.flac"
