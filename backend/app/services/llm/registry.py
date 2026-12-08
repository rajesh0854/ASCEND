"""Holds the active LLM provider; reconfigurable at runtime from the Settings page."""
from __future__ import annotations

import logging
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from ...config import get_settings
from ...models import AppSetting
from .mock import MockProvider
from .provider import LLMProvider

log = logging.getLogger(__name__)


class LLMRegistry:
    def __init__(self) -> None:
        self.provider: LLMProvider = MockProvider()
        self.models_cache: list[dict] = []
        self.quality_model = ""
        self.fast_model = ""
        self.error: str | None = None

    @property
    def is_live(self) -> bool:
        return self.provider.name != "mock"

    async def configure(self, db: AsyncSession) -> None:
        s = get_settings()
        self.error = None
        if s.llm_mock or not s.gemini_api_key:
            self.provider = MockProvider()
            return
        from .gemini import GeminiProvider, rank_models

        row = await db.get(AppSetting, "llm")
        saved: dict[str, Any] = row.value if row else {}
        quality = saved.get("quality_model") or s.gemini_model_quality
        fast = saved.get("fast_model") or s.gemini_model_fast
        probe = GeminiProvider(s.gemini_api_key, quality or "x", fast or "x")
        try:
            self.models_cache = await probe.list_models()
        except Exception as e:  # noqa: BLE001
            self.error = f"Could not list Gemini models: {str(e)[:200]}"
            log.warning(self.error)
        if not (quality and fast) and self.models_cache:
            # Auto-pick: the newest model that actually answers, then remember it so startup stays fast.
            q_cands, f_cands = rank_models(self.models_cache)
            working: dict[str, bool] = {}

            async def first_working(cands: list[str]) -> str:
                for name in cands[:6]:
                    if name not in working:
                        working[name] = await probe.ping(name)
                    if working[name]:
                        return name
                return ""
            quality = quality or await first_working(q_cands)
            fast = fast or await first_working(f_cands)
            if quality and fast:
                row = await db.get(AppSetting, "llm")
                val = {"quality_model": quality, "fast_model": fast, "auto": True}
                if row:
                    row.value = val
                else:
                    db.add(AppSetting(key="llm", value=val))
                await db.commit()
        if not quality:
            self.error = self.error or "No Gemini model configured. Choose one in Settings."
            self.provider = MockProvider()
            return
        self.quality_model, self.fast_model = quality, fast or quality
        self.provider = GeminiProvider(s.gemini_api_key, self.quality_model, self.fast_model)
        log.info("LLM: gemini quality=%s fast=%s", self.quality_model, self.fast_model)

    async def save_models(self, db: AsyncSession, quality: str, fast: str) -> None:
        row = await db.get(AppSetting, "llm")
        if row:
            row.value = {"quality_model": quality, "fast_model": fast}
        else:
            db.add(AppSetting(key="llm", value={"quality_model": quality, "fast_model": fast}))
        await db.commit()
        await self.configure(db)

    def status(self) -> dict:
        s = get_settings()
        return {
            "provider": self.provider.name,
            "live": self.is_live,
            "key_present": bool(s.gemini_api_key),
            "quality_model": self.quality_model if self.is_live else None,
            "fast_model": self.fast_model if self.is_live else None,
            "error": self.error,
        }


registry = LLMRegistry()


def llm() -> LLMProvider:
    return registry.provider
