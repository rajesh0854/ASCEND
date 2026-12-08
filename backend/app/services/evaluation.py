"""Rubric generation and answer evaluation."""
from __future__ import annotations

import logging


from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..db import SessionLocal
from ..models import Attempt, Question, Topic, User, UserQuestion
from . import mocks
from .activity import log_activity
from .delivery import compute_delivery
from .llm import prompts as P
from .llm import schemas as S
from .llm.provider import LLMError
from .llm.registry import llm
from .mastery import add_evidence
from ..models import utcnow

log = logging.getLogger(__name__)


async def _topic_info(db: AsyncSession, topic_ids: list[str]) -> tuple[list[str], list[str]]:
    if not topic_ids:
        return [], []
    rows = (await db.scalars(select(Topic).where(Topic.id.in_(topic_ids)))).all()
    titles = [t.title for t in rows]
    kws = [k for t in rows for k in (t.keywords or [])]
    return titles, kws


async def build_rubric(db: AsyncSession, text: str, qtype: str, topics: list[str]) -> dict:
    titles, kws = await _topic_info(db, topics)
    out = await llm().structured(
        P.rubric_prompt(text, qtype, titles or topics), S.RubricOut, system=P.RUBRIC_SYSTEM, tier="quality",
        temperature=0.3, mock=lambda: mocks.rubric(text, titles, kws),
    )
    return out.model_dump()


async def ensure_rubric(db: AsyncSession, q: Question) -> dict:
    live = llm().name != "mock"
    if q.rubric and q.model_answer_md:
        # Rubrics made by the offline stand-in (or before rubrics were tagged) are replaced once Gemini is live.
        if not live or q.rubric.get("by") not in (None, "mock"):
            return q.rubric
    r = await build_rubric(db, q.text, q.qtype, q.topics or [])
    q.rubric = {"key_points": r["key_points"], "common_mistakes": r["common_mistakes"], "by": llm().name}
    q.model_answer_md = r["model_answer_md"]
    await db.commit()
    return q.rubric


def overall_score(ev: dict, skipped: bool, empty: bool) -> float:
    if skipped or empty:
        return 0.0
    dims = ev.get("dimensions") or []
    dim_avg = sum(d["score"] for d in dims) / len(dims) if dims else 1
    dim_pct = (dim_avg - 1) / 4 * 100
    cov, mis = len(ev.get("covered_points") or []), len(ev.get("missed_points") or [])
    cov_pct = 100 * cov / (cov + mis) if (cov + mis) else dim_pct
    return round(0.75 * dim_pct + 0.25 * cov_pct, 1)


async def evaluate_attempt(attempt_id: int) -> None:
    """Background job: evaluate one attempt, update stats and mastery, then finalise its interview if complete."""
    async with SessionLocal() as db:
        a = await db.get(Attempt, attempt_id)
        if not a or a.status == "done":
            return
        user = await db.get(User, a.user_id)
        q = await db.get(Question, a.question_id) if a.question_id else None
        empty = not a.answer_text.strip() and not (a.code or "").strip()
        try:
            # duration_s on typed answers is time-on-question, not speaking time
            spoken_s = a.duration_s if (a.audio_id or a.words) else None
            a.delivery = compute_delivery(a.answer_text, spoken_s, a.words)
            if a.skipped or empty:
                a.evaluation = {"dimensions": [], "covered_points": [], "missed_points": [], "strengths": [],
                                "improvements": ["Attempt every question — partial answers still earn credit."],
                                "improved_answer_md": "", "summary": "Skipped." if a.skipped else "No answer given."}
                if q:
                    try:
                        rub = await ensure_rubric(db, q)
                        a.evaluation["missed_points"] = [k["point"] for k in rub.get("key_points", [])]
                    except LLMError:
                        pass
            else:
                rubric = await ensure_rubric(db, q) if q else await build_rubric(db, a.question_text, a.qtype, a.topics)
                prompt = P.eval_prompt(question=a.question_text, qtype=a.qtype, rubric=rubric, answer=a.answer_text,
                                       code=a.code, profile=P.profile_block(user), spoken=bool(a.duration_s))
                ev = await llm().structured(prompt, S.EvaluationOut, system=P.eval_system(user.target_role),
                                            tier="quality", temperature=0.1,
                                            mock=lambda: mocks.evaluation(a.question_text, a.qtype, rubric, a.answer_text))
                a.evaluation = ev.model_dump()
                if not q:
                    a.evaluation["rubric"] = rubric
            a.score = overall_score(a.evaluation, a.skipped, empty)
            a.status, a.error = "done", None

            if a.question_id:
                uq = await db.scalar(select(UserQuestion).where(UserQuestion.user_id == a.user_id,
                                                                UserQuestion.question_id == a.question_id))
                if not uq:
                    uq = UserQuestion(user_id=a.user_id, question_id=a.question_id, attempts=0)
                    db.add(uq)
                uq.attempts = (uq.attempts or 0) + 1
                uq.last_score = a.score
                uq.best_score = max(uq.best_score or 0, a.score)
                uq.last_attempt_at = utcnow()
            add_evidence(db, a.user_id, a.topics, (a.score or 0) / 100, "interview" if a.interview_id else "drill", a.id)
            if a.source == "drill":
                log_activity(db, a.user_id, "drill", a.question_text[:120])
            await db.commit()
        except LLMError as e:
            a.status, a.error = "error", str(e)
            await db.commit()
            log.warning("evaluation failed for attempt %s: %s", a.id, e)
        interview_id = a.interview_id

    if interview_id:
        from .interview_engine import maybe_finalize
        await maybe_finalize(interview_id)


async def resume_pending() -> None:
    """Re-queue evaluations interrupted by a restart."""
    from .background import spawn

    async with SessionLocal() as db:
        ids = (await db.scalars(select(Attempt.id).where(Attempt.status == "pending"))).all()
    for i in ids:
        spawn(lambda i=i: evaluate_attempt(i), f"eval-{i}")
