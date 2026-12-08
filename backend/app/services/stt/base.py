from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field

import numpy as np


@dataclass
class STTResult:
    text: str
    words: list[dict] = field(default_factory=list)  # [{"w": str, "start": float, "end": float}]
    duration: float = 0.0


class STTEngine(ABC):
    name = "base"

    @abstractmethod
    def load(self) -> None: ...

    @abstractmethod
    def transcribe(self, audio: np.ndarray, language: str = "en") -> STTResult:
        """audio: float32 mono 16 kHz."""
