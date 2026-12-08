from __future__ import annotations

import random
from collections import Counter

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select

from ..deps import DB, CurrentUser
from ..models import Attempt, Question, Topic, UserQuestion, utcnow
from ..serializers import attempt_out
from ..services.background import spawn
from ..services.evaluation import ensure_rubric, evaluate_attempt
from ..services.llm.provider import LLMError

router = APIRouter(prefix="/api", tags=["questions"])


def q_out(q: Question, uq: UserQuestion | None, titles: dict[str, str]) -> dict:
    return {"id": q.id, "text": q.text, "category": q.category, "qtype": q.qtype, "difficulty": q.difficulty,
            "topics": [{"id": t, "title": titles.get(t, t)} for t in q.topics or []], "source": q.source,
            "has_answer": bool(q.model_answer_md), "bookmarked": bool(uq and uq.bookmarked), "prepared": bool(uq and uq.prepared),
            "attempts": uq.attempts if uq else 0, "best_score": uq.best_score if uq else None,
            "last_score": uq.last_score if uq else None}


@router.get("/questions")
async def list_questions(user: CurrentUser, db: DB, q: str = "", category: str = "", qtype: str = "",
                         difficulty: str = "", topic: str = "", track: str = "", status: str = "",
                         bookmarked: bool = False, view: str = "todo", page: int = 1, page_size: int = 30, sort: str = "default"):
    qs = (await db.scalars(select(Question).where(Question.source == "bank"))).all()
    uqs = {u.question_id: u for u in (await db.scalars(select(UserQuestion).where(UserQuestion.user_id == user.id))).all()}
    topics = (await db.scalars(select(Topic))).all()
    titles = {t.id: t.title for t in topics}
    track_of = {t.id: t.track_id for t in topics}
    terms = [w for w in q.lower().split() if w]

    def keep(x: Question, skip: str = "") -> bool:
        u = uqs.get(x.id)
        if terms and not all(w in x.text.lower() for w in terms):
            return False
        if category and skip != "category" and x.category != category:
            return False
        if qtype and skip != "qtype" and x.qtype != qtype:
            return False
        if difficulty and skip != "difficulty" and x.difficulty != difficulty:
            return False
        if topic and topic not in (x.topics or []):
            return False
        if track and skip != "track" and not any(track_of.get(t) == track for t in x.topics or []):
            return False
        if (bookmarked or view == "bookmarked") and not (u and u.bookmarked):
            return False
        if view == "todo" and u and u.prepared:
            return False
        if view == "prepared" and not (u and u.prepared):
            return False
        if status == "new" and u and u.attempts:
            return False
        if status == "attempted" and not (u and u.attempts):
            return False
        if status == "weak" and not (u and u.attempts and (u.last_score or 0) < 60):
            return False
        if status == "strong" and not (u and (u.best_score or 0) >= 75):
            return False
        return True

    filtered = [x for x in qs if keep(x)]
    if view == "todo" and sort == "default":  # never-attempted questions first
        filtered.sort(key=lambda x: 1 if x.id in uqs and uqs[x.id].attempts else 0)
    elif view == "prepared":
        filtered.sort(key=lambda x: uqs[x.id].prepared_at or uqs[x.id].last_attempt_at or x.created_at, reverse=True)
    if sort == "difficulty":
        order = {"easy": 0, "medium": 1, "hard": 2}
        filtered.sort(key=lambda x: order.get(x.difficulty, 1))
    elif sort == "weakest":
        filtered.sort(key=lambda x: (uqs[x.id].last_score if x.id in uqs and uqs[x.id].last_score is not None else 101))
    facets = {
        "category": Counter(x.category for x in qs if keep(x, "category")),
        "qtype": Counter(x.qtype for x in qs if keep(x, "qtype")),
        "difficulty": Counter(x.difficulty for x in qs if keep(x, "difficulty")),
    }
    page_size = max(1, min(100, page_size))
    start = (max(1, page) - 1) * page_size
    return {"total": len(filtered), "page": page, "page_size": page_size,
            "items": [q_out(x, uqs.get(x.id), titles) for x in filtered[start:start + page_size]],
            "facets": {k: dict(v) for k, v in facets.items()},
            "stats": {"bank_total": len(qs), "attempted": sum(1 for u in uqs.values() if u.attempts),
                      "bookmarked": sum(1 for u in uqs.values() if u.bookmarked),
                      "prepared": sum(1 for u in uqs.values() if u.prepared)}}


@router.get("/questions/random")
async def random_question(user: CurrentUser, db: DB, topic: str = "", category: str = "", qtype: str = "",
                          exclude: int | None = None):
    stmt = select(Question).where(Question.source == "bank")
    if category:
        stmt = stmt.where(Question.category == category)
    if qtype:
        stmt = stmt.where(Question.qtype == qtype)
    qs = [q for q in (await db.scalars(stmt)).all() if (not topic or topic in (q.topics or [])) and q.id != exclude]
    if not qs:
        raise HTTPException(404, "No matching questions")
    uqs = {u.question_id: u for u in (await db.scalars(select(UserQuestion).where(UserQuestion.user_id == user.id))).all()}
    todo = [q for q in qs if not (q.id in uqs and uqs[q.id].prepared)]
    if not todo:
        raise HTTPException(404, "You've marked every matching question as prepared")
    fresh = [q for q in todo if not (q.id in uqs and uqs[q.id].attempts)] or todo
    return {"id": random.choice(fresh).id}


async def _q(db, qid: int) -> Question:
    q = await db.get(Question, qid)
    if not q:
        raise HTTPException(404, "Question not found")
    return q


@router.get("/questions/{qid}")
async def get_question(qid: int, user: CurrentUser, db: DB):
    q = await _q(db, qid)
    uq = await db.scalar(select(UserQuestion).where(UserQuestion.user_id == user.id, UserQuestion.question_id == qid))
    titles = {t.id: t.title for t in (await db.scalars(select(Topic))).all()}
    attempts = (await db.scalars(select(Attempt).where(Attempt.user_id == user.id, Attempt.question_id == qid)
                                 .order_by(Attempt.created_at.desc()).limit(20))).all()
    d = q_out(q, uq, titles)
    d.update({"model_answer_md": q.model_answer_md, "rubric": q.rubric,
              "history": [attempt_out(a, full=False) for a in attempts]})
    return d


@router.post("/questions/{qid}/answer-key")
async def answer_key(qid: int, user: CurrentUser, db: DB):
    q = await _q(db, qid)
    try:
        rubric = await ensure_rubric(db, q)
    except LLMError as e:
        raise HTTPException(502, str(e))
    return {"model_answer_md": q.model_answer_md, "rubric": rubric}


@router.post("/questions/{qid}/bookmark")
async def bookmark(qid: int, user: CurrentUser, db: DB):
    await _q(db, qid)
    uq = await db.scalar(select(UserQuestion).where(UserQuestion.user_id == user.id, UserQuestion.question_id == qid))
    if not uq:
        uq = UserQuestion(user_id=user.id, question_id=qid, bookmarked=False, attempts=0)
        db.add(uq)
    uq.bookmarked = not uq.bookmarked
    await db.commit()
    return {"bookmarked": uq.bookmarked}


class PreparedIn(BaseModel):
    prepared: bool | None = None  # omit to toggle


@router.post("/questions/{qid}/prepared")
async def mark_prepared(qid: int, user: CurrentUser, db: DB, body: PreparedIn | None = None):
    await _q(db, qid)
    uq = await db.scalar(select(UserQuestion).where(UserQuestion.user_id == user.id, UserQuestion.question_id == qid))
    if not uq:
        uq = UserQuestion(user_id=user.id, question_id=qid, bookmarked=False, attempts=0)
        db.add(uq)
    uq.prepared = (not uq.prepared) if body is None or body.prepared is None else body.prepared
    uq.prepared_at = utcnow() if uq.prepared else None
    await db.commit()
    return {"prepared": uq.prepared}


class AttemptIn(BaseModel):
    question_id: int
    answer_text: str = Field(default="", max_length=30000)
    code: str | None = Field(default=None, max_length=30000)
    audio_id: str | None = None
    duration_s: float | None = Field(default=None, ge=0, le=3600)
    words: list[dict] | None = None


@router.post("/attempts")
async def create_attempt(body: AttemptIn, user: CurrentUser, db: DB):
    q = await _q(db, body.question_id)
    if body.audio_id and not body.audio_id.startswith(f"{user.id}_"):
        raise HTTPException(403, "Not your recording")
    a = Attempt(user_id=user.id, question_id=q.id, question_text=q.text, qtype=q.qtype, topics=q.topics or [],
                source="drill", answer_text=body.answer_text.strip(), code=body.code, audio_id=body.audio_id,
                duration_s=body.duration_s, words=body.words)
    db.add(a)
    await db.commit()
    spawn(lambda: evaluate_attempt(a.id), f"eval-{a.id}")
    return attempt_out(a)


@router.get("/attempts/{aid}")
async def get_attempt(aid: int, user: CurrentUser, db: DB):
    a = await db.get(Attempt, aid)
    if not a or a.user_id != user.id:
        raise HTTPException(404, "Attempt not found")
    return attempt_out(a)


@router.post("/attempts/{aid}/retry")
async def retry_attempt(aid: int, user: CurrentUser, db: DB):
    a = await db.get(Attempt, aid)
    if not a or a.user_id != user.id:
        raise HTTPException(404, "Attempt not found")
    if a.status == "error":
        a.status, a.error = "pending", None
        await db.commit()
        spawn(lambda: evaluate_attempt(a.id), f"eval-{a.id}")
    return attempt_out(a)
