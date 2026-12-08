from __future__ import annotations

from collections import defaultdict
from datetime import timedelta

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select

from ..deps import DB, CurrentUser
from ..models import CommAttempt, CommPhrase, utcnow
from ..services.background import spawn
from ..services.comm import (DIM_LABEL, DIMENSIONS, EXERCISES, FOCUS_EXERCISE, CommPrompt, daily_prompt, evaluate_comm, mock_prompt,
                             prompt_request, roleplay_reply)
from ..services.llm import prompts as P
from ..services.llm.provider import LLMError
from ..services.llm.registry import llm

router = APIRouter(prefix="/api/comm", tags=["communication"])


def attempt_out(a: CommAttempt, full: bool = True) -> dict:
    d = {"id": a.id, "exercise": a.exercise, "title": (a.prompt or {}).get("title", ""), "prompt": a.prompt,
         "status": a.status, "error": a.error, "score": a.score, "parent_id": a.parent_id,
         "duration_s": a.duration_s, "audio_id": a.audio_id, "created_at": a.created_at.isoformat()}
    if full:
        d |= {"transcript": a.transcript, "turns": a.turns, "delivery": a.delivery, "evaluation": a.evaluation}
    return d


@router.get("/exercises")
async def exercises():
    return [{"id": k, **v} for k, v in EXERCISES.items()]


class PromptIn(BaseModel):
    exercise: str


@router.post("/prompt")
async def new_prompt(body: PromptIn, user: CurrentUser, db: DB):
    if body.exercise not in EXERCISES:
        raise HTTPException(400, "Unknown exercise")
    recent = (await db.scalars(select(CommAttempt).where(CommAttempt.user_id == user.id,
                                                         CommAttempt.exercise == body.exercise)
                               .order_by(CommAttempt.id.desc()).limit(8))).all()
    avoid = [(a.prompt or {}).get("text", "") for a in recent]
    role = P.role_label(user.target_role)
    try:
        out = await llm().structured(prompt_request(body.exercise, P.profile_block(user, 800), avoid), CommPrompt,
                                     tier="fast", temperature=1.0, mock=lambda: mock_prompt(body.exercise, role))
    except LLMError:
        out = mock_prompt(body.exercise, role)
    d = out.model_dump()
    if body.exercise != "roleplay":
        d["persona"] = d["opening"] = ""
    elif not d.get("opening"):
        d = mock_prompt("roleplay", role).model_dump()
    return d | {"exercise": body.exercise}


class Turn(BaseModel):
    role: str = Field(pattern="^(user|model)$")
    text: str = Field(max_length=6000)


class ReplyIn(BaseModel):
    persona: str = Field(max_length=300)
    turns: list[Turn] = Field(max_length=20)


@router.post("/roleplay/reply")
async def reply(body: ReplyIn, user: CurrentUser):
    try:
        text = await roleplay_reply(body.persona, [t.model_dump() for t in body.turns])
    except LLMError as e:
        raise HTTPException(502, str(e))
    return {"reply": text}


class AttemptIn(BaseModel):
    exercise: str
    prompt: dict
    transcript: str = Field(default="", max_length=30000)
    turns: list[Turn] | None = None
    audio_id: str | None = None
    duration_s: float | None = Field(default=None, ge=0, le=3600)
    words: list[dict] | None = None
    parent_id: int | None = None


async def _get(db, user, aid: int) -> CommAttempt:
    a = await db.get(CommAttempt, aid)
    if not a or a.user_id != user.id:
        raise HTTPException(404, "Session not found")
    return a


@router.post("/attempts")
async def create_attempt(body: AttemptIn, user: CurrentUser, db: DB):
    if body.exercise not in EXERCISES:
        raise HTTPException(400, "Unknown exercise")
    if body.audio_id and not body.audio_id.startswith(f"{user.id}_"):
        raise HTTPException(403, "Not your recording")
    if body.parent_id:
        await _get(db, user, body.parent_id)
    turns = [t.model_dump() for t in body.turns] if body.turns else None
    transcript = body.transcript.strip() or " ".join(t["text"] for t in (turns or []) if t["role"] == "user")
    prompt = {k: str(v)[:2000] if isinstance(v, str) else v for k, v in body.prompt.items()
              if k in ("title", "text", "audience", "persona", "opening", "tips", "exercise")}
    a = CommAttempt(user_id=user.id, exercise=body.exercise, prompt=prompt, turns=turns, transcript=transcript,
                    audio_id=body.audio_id, duration_s=body.duration_s, words=body.words, parent_id=body.parent_id)
    db.add(a)
    await db.commit()
    spawn(lambda: evaluate_comm(a.id), f"comm-{a.id}")
    return attempt_out(a)


@router.get("/attempts/{aid}")
async def get_attempt(aid: int, user: CurrentUser, db: DB):
    a = await _get(db, user, aid)
    d = attempt_out(a)
    if a.parent_id:
        p = await db.get(CommAttempt, a.parent_id)
        if p and p.status == "done":
            d["previous"] = {"id": p.id, "score": p.score, "fillers_per_min": (p.delivery or {}).get("fillers_per_min"),
                             "wpm": (p.delivery or {}).get("wpm"), "hedge_count": (p.delivery or {}).get("hedge_count"),
                             "dimensions": (p.evaluation or {}).get("dimensions", [])}
    return d


@router.post("/attempts/{aid}/retry")
async def retry(aid: int, user: CurrentUser, db: DB):
    a = await _get(db, user, aid)
    if a.status == "error":
        a.status, a.error = "pending", None
        await db.commit()
        spawn(lambda: evaluate_comm(a.id), f"comm-{a.id}")
    return attempt_out(a)


@router.delete("/attempts/{aid}")
async def delete(aid: int, user: CurrentUser, db: DB):
    a = await _get(db, user, aid)
    await db.delete(a)
    await db.commit()
    return {"ok": True}


@router.get("/history")
async def history(user: CurrentUser, db: DB, limit: int = 30):
    rows = (await db.scalars(select(CommAttempt).where(CommAttempt.user_id == user.id)
                             .order_by(CommAttempt.id.desc()).limit(max(1, min(100, limit))))).all()
    return [attempt_out(a, full=False) for a in rows]


async def comm_stats(db, user) -> dict:
    rows = (await db.scalars(select(CommAttempt).where(CommAttempt.user_id == user.id, CommAttempt.status == "done",
                                                       CommAttempt.created_at >= utcnow() - timedelta(days=120))
                             .order_by(CommAttempt.created_at))).all()
    dims: dict[str, list[int]] = defaultdict(list)
    for a in rows[-15:]:
        for d in (a.evaluation or {}).get("dimensions", []):
            dims[d["name"]].append(d["score"])
    dim_avg = {k: round(sum(v) / len(v), 2) for k, v in dims.items()}
    spoken = [a.delivery for a in rows[-10:] if a.delivery and a.delivery.get("spoken")]
    fpm = round(sum(d.get("fillers_per_min", 0) for d in spoken) / len(spoken), 1) if spoken else None
    focus = None
    if dim_avg:
        weakest = min(DIMENSIONS, key=lambda k: dim_avg.get(k, 5))
        focus = {"dimension": weakest, "label": DIM_LABEL[weakest], "avg": dim_avg.get(weakest),
                 "exercise": FOCUS_EXERCISE[weakest]}
        if fpm is not None and fpm >= 4:
            focus = {"dimension": "fillers", "label": "Filler words", "avg": fpm, "exercise": "filler_free"}
    recent = [a.score or 0 for a in rows[-10:]]
    return {
        "sessions": len(rows), "avg": round(sum(recent) / len(recent)) if recent else None,
        "dimensions": [{"name": k, "label": DIM_LABEL[k], "avg": dim_avg[k]} for k in DIMENSIONS if k in dim_avg],
        "fillers_per_min": fpm, "focus": focus,
        "trend": [{"date": a.created_at.isoformat(), "score": round(a.score or 0),
                   "fillers_per_min": (a.delivery or {}).get("fillers_per_min"), "wpm": (a.delivery or {}).get("wpm"),
                   "exercise": a.exercise} for a in rows[-40:]],
    }


@router.get("/stats")
async def stats(user: CurrentUser, db: DB):
    return await comm_stats(db, user)


@router.get("/daily")
async def daily(user: CurrentUser, db: DB):
    today = utcnow().date()
    ex, p = daily_prompt(user.id, today.toordinal(), P.role_label(user.target_role))
    days = set((a.created_at.date() for a in (await db.scalars(select(CommAttempt).where(
        CommAttempt.user_id == user.id, CommAttempt.created_at >= utcnow() - timedelta(days=400)))).all()))
    streak, d = 0, today if today in days else today - timedelta(days=1)
    while d in days:
        streak, d = streak + 1, d - timedelta(days=1)
    done = any((a.prompt or {}).get("daily") == today.isoformat() for a in (await db.scalars(select(CommAttempt).where(
        CommAttempt.user_id == user.id, CommAttempt.created_at >= utcnow() - timedelta(days=2)))).all())
    return {"date": today.isoformat(), "exercise": ex, "exercise_title": EXERCISES[ex]["title"],
            "prompt": p.model_dump() | {"exercise": ex, "daily": today.isoformat()}, "done": done, "streak": streak,
            "practised_today": today in days}


def phrase_out(x: CommPhrase) -> dict:
    return {"id": x.id, "kind": x.kind, "said": x.said, "better": x.better, "learned": x.learned,
            "attempt_id": x.attempt_id, "created_at": x.created_at.isoformat()}


@router.get("/phrases")
async def phrases(user: CurrentUser, db: DB, learned: bool | None = None, limit: int = 200):
    stmt = select(CommPhrase).where(CommPhrase.user_id == user.id)
    if learned is not None:
        stmt = stmt.where(CommPhrase.learned.is_(learned))
    rows = (await db.scalars(stmt.order_by(CommPhrase.id.desc()).limit(max(1, min(500, limit))))).all()
    return [phrase_out(x) for x in rows]


class PhrasePatch(BaseModel):
    learned: bool


async def _phrase(db, user, pid: int) -> CommPhrase:
    x = await db.get(CommPhrase, pid)
    if not x or x.user_id != user.id:
        raise HTTPException(404, "Phrase not found")
    return x


@router.patch("/phrases/{pid}")
async def patch_phrase(pid: int, body: PhrasePatch, user: CurrentUser, db: DB):
    x = await _phrase(db, user, pid)
    x.learned = body.learned
    await db.commit()
    return phrase_out(x)


@router.delete("/phrases/{pid}")
async def delete_phrase(pid: int, user: CurrentUser, db: DB):
    await db.delete(await _phrase(db, user, pid))
    await db.commit()
    return {"ok": True}
