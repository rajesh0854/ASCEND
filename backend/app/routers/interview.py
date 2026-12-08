from __future__ import annotations


from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from ..deps import DB, CurrentUser
from ..models import Interview
from ..serializers import interview_out
from ..services.interview_engine import build_plan, current_question, default_title, end_interview, submit_answer
from ..services.llm.provider import LLMError
from ..models import utcnow

router = APIRouter(prefix="/api/interviews", tags=["interviews"])


class InterviewConfig(BaseModel):
    source: Literal["bank", "ai", "mixed"] = "bank"
    count: int = Field(default=5, ge=1, le=12)  # questions after the intro


async def _iv(db, user, iid: int) -> Interview:
    iv = await db.scalar(select(Interview).where(Interview.id == iid, Interview.user_id == user.id)
                         .options(selectinload(Interview.attempts)))
    if not iv:
        raise HTTPException(404, "Interview not found")
    return iv


@router.post("")
async def create(body: InterviewConfig, user: CurrentUser, db: DB):
    cfg = body.model_dump() | {"include_intro": True, "followups": True, "interviewer_voice": True,
                               "answer_mode": "voice"}
    try:
        plan = await build_plan(db, user, cfg)
    except LLMError as e:
        raise HTTPException(502, str(e))
    if not plan:
        raise HTTPException(400, "No questions match these settings")
    iv = Interview(user_id=user.id, config=cfg, plan=plan, title=default_title(cfg))
    db.add(iv)
    await db.commit()
    iv = await _iv(db, user, iv.id)
    return interview_out(iv, with_attempts=True)


@router.get("")
async def history(user: CurrentUser, db: DB):
    rows = (await db.scalars(select(Interview).where(Interview.user_id == user.id)
                             .order_by(Interview.created_at.desc()).limit(100))).all()
    return [interview_out(i) for i in rows]


@router.get("/{iid}")
async def get(iid: int, user: CurrentUser, db: DB):
    iv = await _iv(db, user, iid)
    d = interview_out(iv, with_attempts=True)
    d["current"] = current_question(iv) if iv.status in ("ready", "active") else None
    return d


@router.post("/{iid}/start")
async def start(iid: int, user: CurrentUser, db: DB):
    iv = await _iv(db, user, iid)
    if iv.status == "ready":
        iv.status, iv.started_at = "active", utcnow()
        await db.commit()
    return {"status": iv.status, "current": current_question(iv)}


class AnswerIn(BaseModel):
    answer_text: str = Field(default="", max_length=30000)
    code: str | None = Field(default=None, max_length=30000)
    audio_id: str | None = None
    duration_s: float | None = Field(default=None, ge=0, le=3600)
    words: list[dict] | None = None
    skipped: bool = False


@router.post("/{iid}/answer")
async def answer(iid: int, body: AnswerIn, user: CurrentUser, db: DB):
    iv = await _iv(db, user, iid)
    if iv.status != "active":
        raise HTTPException(409, f"Interview is {iv.status}")
    if body.audio_id and not body.audio_id.startswith(f"{user.id}_"):
        raise HTTPException(403, "Not your recording")
    nxt = await submit_answer(db, iv, user, body.model_dump())
    if nxt is None:
        await end_interview(db, iv)
    return {"next": nxt, "done": nxt is None}


@router.post("/{iid}/end")
async def end(iid: int, user: CurrentUser, db: DB):
    iv = await _iv(db, user, iid)
    if iv.status == "ready":
        iv.status = "abandoned"
        await db.commit()
    else:
        await end_interview(db, iv)
    return {"status": iv.status}


@router.delete("/{iid}")
async def delete(iid: int, user: CurrentUser, db: DB):
    iv = await _iv(db, user, iid)
    for a in iv.attempts:
        await db.delete(a)
    await db.delete(iv)
    await db.commit()
    return {"ok": True}
