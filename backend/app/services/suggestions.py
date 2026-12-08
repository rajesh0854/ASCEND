"""What to study next: deterministic picks from mock interviews, drills and topic mastery (no LLM call)."""
from __future__ import annotations

from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import Attempt, Interview, Topic, User, utcnow
from .mastery import weak_topics


def _day(dt) -> str:
    return dt.strftime("%b %-d")


async def tutor_suggestions(db: AsyncSession, user: User, n: int = 4) -> list[dict]:
    titles = {t.id: t.title for t in (await db.scalars(select(Topic))).all()}
    out: list[dict] = []
    seen: set[str] = set()

    def add(topic_id: str | None, title: str, reason: str, missed: list[str], score: float | None, source: str):
        key = topic_id or title.lower()
        if key in seen or len(out) >= n:
            return
        seen.add(key)
        out.append({"topic_id": topic_id, "title": title, "reason": reason, "missed": [m for m in missed if m][:3],
                    "score": round(score) if score is not None else None, "source": source})

    interviews = (await db.scalars(select(Interview).where(Interview.user_id == user.id, Interview.status == "done")
                                   .order_by(Interview.ended_at.desc()).limit(3))).all()
    for iv in interviews:
        rep = iv.report or {}
        topic_scores = {t["topic_id"]: t["score"] for t in rep.get("topics", [])}
        attempts = (await db.scalars(select(Attempt).where(Attempt.interview_id == iv.id, Attempt.status == "done"))).all()
        for f in rep.get("focus_areas", []):
            tid = f.get("topic_id")
            missed = [m for a in attempts if tid in (a.topics or []) for m in (a.evaluation or {}).get("missed_points", [])]
            score = topic_scores.get(tid)
            when = _day(iv.ended_at or iv.created_at)
            lead = f"You scored {round(score)} on this in your {when} mock" if score is not None else f"Flagged in your {when} mock"
            add(tid if tid in titles else None, titles.get(tid, f.get("title") or tid), f"{lead}. {f.get('why', '')}".strip(),
                missed, score, "interview")

    drills = (await db.scalars(select(Attempt).where(
        Attempt.user_id == user.id, Attempt.source == "drill", Attempt.status == "done", Attempt.skipped.is_(False),
        Attempt.score < 60, Attempt.created_at >= utcnow() - timedelta(days=30)).order_by(Attempt.score).limit(6))).all()
    for a in drills:
        tid = next((t for t in a.topics or [] if t in titles), None)
        q = a.question_text if len(a.question_text) <= 70 else a.question_text[:67] + "…"
        add(tid, titles.get(tid, q) if tid else q, f"You scored {round(a.score or 0)} on “{q}” ({_day(a.created_at)}).",
            (a.evaluation or {}).get("missed_points", []), a.score, "drill")

    for w in await weak_topics(db, user, n=8):
        if w["evidence"] and w["mastery"] < 0.6:
            add(w["topic_id"], w["title"], f"Your mastery here is {round(w['mastery'] * 100)}% across recent answers.",
                w["missed"], w["mastery"] * 100, "topic")
    return out
