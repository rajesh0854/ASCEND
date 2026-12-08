"""Deterministic offline provider used when no Gemini key is configured (and in tests)."""
from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator, Callable

from .provider import ChatTurn, LLMProvider, T, Tier

GENERIC = (
    "**Offline demo mode.** Add your Gemini API key to `backend/.env` (GEMINI_API_KEY=...) and restart "
    "to get real AI answers. Meanwhile, here is how a good answer is usually structured:\n\n"
    "1. **Define** the concept in one sentence.\n2. **Explain why it matters** with a concrete example.\n"
    "3. **Go one level deeper** — mechanics, trade-offs, failure modes.\n4. **Connect to production** — "
    "what you would monitor and how it breaks at scale."
)


class MockProvider(LLMProvider):
    name = "mock"

    def __init__(self, delay: float = 0.0):
        self.delay = delay

    def model_for(self, tier: Tier) -> str:
        return f"mock-{tier}"

    async def text(self, prompt, *, system=None, tier="fast", temperature=0.7, mock=None) -> str:
        if self.delay:
            await asyncio.sleep(self.delay)
        return mock() if mock else GENERIC

    async def stream(self, turns: list[ChatTurn] | str, *, system=None, tier="fast", temperature=0.7,
                     mock: Callable[[], str] | None = None) -> AsyncIterator[str]:
        text = mock() if mock else GENERIC
        words = text.split(" ")
        for i in range(0, len(words), 3):
            if self.delay:
                await asyncio.sleep(self.delay)
            else:
                await asyncio.sleep(0)
            yield " ".join(words[i:i + 3]) + (" " if i + 3 < len(words) else "")

    async def structured(self, prompt, schema: type[T], *, mock: Callable[[], T], system=None, tier="fast",
                         temperature=0.2) -> T:
        if self.delay:
            await asyncio.sleep(self.delay)
        return mock()
