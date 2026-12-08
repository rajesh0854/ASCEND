"""Gemini provider (google-genai SDK)."""
from __future__ import annotations

import json
import logging
import re
from collections.abc import AsyncIterator

from google import genai
from google.genai import types
from pydantic import ValidationError

from .provider import ChatTurn, LLMError, LLMProvider, T, Tier

log = logging.getLogger(__name__)

_EXCLUDE = re.compile(r"(embedding|embed|image|imagen|veo|tts|audio|live|aqa|vision|learnlm|robotics|computer-use|"
                      r"native|gemma|nano|banana|lyria|thinking-exp)", re.I)


def _version(name: str) -> float:
    m = re.search(r"gemini-(\d+(?:\.\d+)?)", name)
    return float(m.group(1)) if m else 0.0


_STANDARD = re.compile(r"^gemini-\d+(?:\.\d+)?-(pro|flash|flash-lite)(?:-preview(?:-[\w-]+)?)?$")


def rank_models(models: list[dict]) -> tuple[list[str], list[str]]:
    """Ranked (quality, fast) candidates from the account's model list: newest standard pro/flash first.

    Only plain `gemini-<version>-pro|flash|flash-lite` names are considered; codenamed and
    special-purpose models can still be chosen by hand in Settings.
    """
    names = [m["name"] for m in models if "generateContent" in m.get("actions", []) and _STANDARD.match(m["name"])]
    key = lambda n: (_version(n), "-pro" in n, "preview" not in n)  # noqa: E731
    full = sorted((n for n in names if "lite" not in n), key=key, reverse=True)
    lite = sorted((n for n in names if "lite" in n), key=key, reverse=True)
    return full + lite, lite + full


def auto_pick(models: list[dict]) -> tuple[str, str]:
    q, f = rank_models(models)
    return (q[0] if q else ""), (f[0] if f else "")


class GeminiProvider(LLMProvider):
    name = "gemini"

    def __init__(self, api_key: str, quality_model: str, fast_model: str):
        self.client = genai.Client(api_key=api_key)
        self.quality_model = quality_model
        self.fast_model = fast_model or quality_model

    async def ping(self, model: str) -> bool:
        """True if the model answers a trivial request (a listed model is not always callable)."""
        try:
            await self.client.aio.models.generate_content(
                model=model, contents="Reply with OK.", config=types.GenerateContentConfig(max_output_tokens=16))
            return True
        except Exception as e:  # noqa: BLE001
            log.info("model %s unavailable: %s", model, str(e)[:120])
            return False

    def model_for(self, tier: Tier) -> str:
        return self.quality_model if tier == "quality" else self.fast_model

    @staticmethod
    def _contents(turns: list[ChatTurn] | str):
        if isinstance(turns, str):
            return turns
        return [types.Content(role=t.role, parts=[types.Part(text=t.text)]) for t in turns]

    async def text(self, prompt, *, system=None, tier="fast", temperature=0.7, mock=None) -> str:
        try:
            resp = await self.client.aio.models.generate_content(
                model=self.model_for(tier), contents=prompt,
                config=types.GenerateContentConfig(system_instruction=system, temperature=temperature),
            )
        except Exception as e:  # noqa: BLE001
            raise LLMError(_friendly(e)) from e
        return resp.text or ""

    async def stream(self, turns, *, system=None, tier="fast", temperature=0.7, mock=None) -> AsyncIterator[str]:
        try:
            it = await self.client.aio.models.generate_content_stream(
                model=self.model_for(tier), contents=self._contents(turns),
                config=types.GenerateContentConfig(system_instruction=system, temperature=temperature),
            )
            async for chunk in it:
                if chunk.text:
                    yield chunk.text
        except Exception as e:  # noqa: BLE001
            raise LLMError(_friendly(e)) from e

    async def structured(self, prompt, schema: type[T], *, mock, system=None, tier="fast", temperature=0.2) -> T:
        last: Exception | None = None
        for _ in range(2):
            try:
                resp = await self.client.aio.models.generate_content(
                    model=self.model_for(tier), contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=system, temperature=temperature,
                        response_mime_type="application/json", response_json_schema=schema.model_json_schema(),
                    ),
                )
                raw = resp.text or ""
                return schema.model_validate(json.loads(_strip_fences(raw)))
            except (ValidationError, json.JSONDecodeError) as e:
                last = e
                log.warning("structured output invalid, retrying: %s", e)
            except Exception as e:  # noqa: BLE001
                raise LLMError(_friendly(e)) from e
        raise LLMError(f"Model returned malformed output: {last}")

    async def list_models(self) -> list[dict]:
        out = []
        pager = await self.client.aio.models.list()
        async for m in pager:
            name = (m.name or "").removeprefix("models/")
            out.append({"name": name, "display_name": m.display_name or name,
                        "actions": list(m.supported_actions or []),
                        "input_token_limit": m.input_token_limit})
        return out


def _strip_fences(s: str) -> str:
    s = s.strip()
    if s.startswith("```"):
        s = re.sub(r"^```(?:json)?\s*|\s*```$", "", s)
    return s


def _friendly(e: Exception) -> str:
    msg = str(e)
    if "API key" in msg or "API_KEY" in msg or "401" in msg or "PERMISSION_DENIED" in msg:
        return "Gemini rejected the API key. Check GEMINI_API_KEY in backend/.env."
    if "429" in msg or "RESOURCE_EXHAUSTED" in msg:
        return "Gemini rate limit or quota reached. Wait a moment and try again."
    if "404" in msg or "NOT_FOUND" in msg:
        return "The configured Gemini model was not found. Pick another model in Settings."
    return f"Gemini error: {msg[:300]}"
