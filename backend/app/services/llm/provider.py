"""LLM provider abstraction. Every call site supplies a `mock` so the app works with no API key."""
from __future__ import annotations

from abc import ABC, abstractmethod
from collections.abc import AsyncIterator, Callable
from typing import Literal, TypeVar

from pydantic import BaseModel

T = TypeVar("T", bound=BaseModel)
Tier = Literal["fast", "quality"]


class LLMError(RuntimeError):
    pass


class ChatTurn(BaseModel):
    role: Literal["user", "model"]
    text: str


class LLMProvider(ABC):
    name: str = "base"

    @abstractmethod
    async def text(self, prompt: str, *, system: str | None = None, tier: Tier = "fast",
                   temperature: float = 0.7, mock: Callable[[], str] | None = None) -> str: ...

    @abstractmethod
    def stream(self, turns: list[ChatTurn] | str, *, system: str | None = None, tier: Tier = "fast",
               temperature: float = 0.7, mock: Callable[[], str] | None = None) -> AsyncIterator[str]: ...

    @abstractmethod
    async def structured(self, prompt: str, schema: type[T], *, mock: Callable[[], T], system: str | None = None,
                         tier: Tier = "fast", temperature: float = 0.2) -> T: ...

    def model_for(self, tier: Tier) -> str:
        return self.name
