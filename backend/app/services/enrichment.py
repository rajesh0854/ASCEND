"""Background job: classify bank questions (type, difficulty, topics) with the LLM."""
from __future__ import annotations

import logging

from sqlalchemy import select

from ..db import SessionLocal
from ..models import Question, Topic
from .llm import prompts as P
from .llm import schemas as S
from .llm.provider import LLMError
from .llm.registry import llm, registry

log = logging.getLogger(__name__)
BATCH = 20
state: dict = {"running": False, "done": 0, "total": 0, "error": None}


async def run_enrichment() -> None:
    if state["running"] or not registry.is_live:
        return
    state.update(running=True, error=None, done=0)
    try:
        async with SessionLocal() as db:
            topics = (await db.scalars(select(Topic).order_by(Topic.track_id, Topic.order))).all()
            taxonomy = [(t.id, t.title) for t in topics]
            valid = {t.id for t in topics}
            pending = (await db.scalars(select(Question).where(Question.source == "bank", Question.enriched.is_(False))
                                        .order_by(Question.id))).all()
            state["total"] = len(pending)
            for i in range(0, len(pending), BATCH):
                batch = pending[i:i + BATCH]
                by_id = {q.id: q for q in batch}
                try:
                    out = await llm().structured(P.enrich_prompt([(q.id, q.text) for q in batch], taxonomy), S.EnrichOut,
                                                 tier="fast", temperature=0.0, mock=lambda: S.EnrichOut(items=[]))
                except LLMError as e:
                    state["error"] = str(e)
                    log.warning("enrichment batch failed: %s", e)
                    break
                for it in out.items:
                    q = by_id.get(it.id)
                    if not q:
                        continue
                    tps = [t for t in it.topics if t in valid][:3]
                    if tps:
                        q.topics = tps
                    q.qtype, q.difficulty, q.enriched = it.qtype, it.difficulty, True
                await db.commit()
                state["done"] += len(batch)
    finally:
        state["running"] = False


async def enrichment_status() -> dict:
    async with SessionLocal() as db:
        from sqlalchemy import func
        total = await db.scalar(select(func.count()).select_from(Question).where(Question.source == "bank"))
        enriched = await db.scalar(select(func.count()).select_from(Question).where(Question.source == "bank",
                                                                                   Question.enriched.is_(True)))
    return {**state, "bank_total": total, "bank_enriched": enriched}
