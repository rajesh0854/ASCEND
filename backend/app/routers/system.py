from __future__ import annotations

from ..config import get_settings
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sqlalchemy import select

from ..deps import DB, CurrentUser
from ..models import Activity, Attempt, ChatMessage, ChatThread, Interview, Note, UserQuestion
from ..roles import CATEGORIES, QTYPES, ROLES
from ..serializers import attempt_out, interview_out, note_out, user_out
from ..services.background import spawn
from ..services.enrichment import enrichment_status, run_enrichment
from ..services.llm.registry import registry
from ..services.stt.manager import stt_manager

router = APIRouter(prefix="/api/system", tags=["system"])


@router.get("/status")
async def status(user: CurrentUser):
    return {"llm": registry.status(), "stt": stt_manager.status(), "enrichment": await enrichment_status()}


@router.get("/meta")
async def meta():
    return {"roles": {k: v["label"] for k, v in ROLES.items()}, "categories": CATEGORIES, "qtypes": QTYPES}


@router.get("/models")
async def models(user: CurrentUser, db: DB):
    if not registry.models_cache:
        await registry.configure(db)
    usable = [m for m in registry.models_cache if "generateContent" in m.get("actions", [])]
    return {"models": usable, "quality_model": registry.quality_model, "fast_model": registry.fast_model}


class LLMConfigIn(BaseModel):
    quality_model: str
    fast_model: str


@router.put("/llm")
async def set_llm(body: LLMConfigIn, user: CurrentUser, db: DB):
    names = {m["name"] for m in registry.models_cache}
    if names and (body.quality_model not in names or body.fast_model not in names):
        raise HTTPException(400, "Unknown model name")
    await registry.save_models(db, body.quality_model, body.fast_model)
    return registry.status()


@router.post("/llm/reload")
async def reload_llm(user: CurrentUser, db: DB):
    get_settings.cache_clear()  # re-read backend/.env so a newly added key is picked up without a restart
    await registry.configure(db)
    return registry.status()


@router.post("/enrich")
async def enrich(user: CurrentUser):
    if not registry.is_live:
        raise HTTPException(400, "Connect Gemini first (GEMINI_API_KEY in backend/.env)")
    spawn(run_enrichment, "enrich")
    return await enrichment_status()


@router.post("/stt/load")
async def stt_load(user: CurrentUser):
    stt_manager.start_loading()
    return stt_manager.status()


@router.get("/export")
async def export(user: CurrentUser, db: DB):
    uid = user.id

    async def rows(model):
        return (await db.scalars(select(model).where(model.user_id == uid))).all()

    threads = (await db.scalars(select(ChatThread).where(ChatThread.user_id == uid))).all()
    msgs = (await db.scalars(select(ChatMessage).where(ChatMessage.thread_id.in_([t.id for t in threads])))).all() if threads else []
    return {
        "user": {k: v for k, v in user_out(user).items()},
        "attempts": [attempt_out(a) for a in await rows(Attempt)],
        "interviews": [{**interview_out(i), "report": i.report} for i in await rows(Interview)],
        "notes": [note_out(n) for n in await rows(Note)],
        "chats": [{"title": t.title, "mode": t.mode,
                   "messages": [{"role": m.role, "content": m.content} for m in msgs if m.thread_id == t.id]}
                  for t in threads],
        "bookmarks": [q.question_id for q in await rows(UserQuestion) if q.bookmarked],
        "activity_count": len(await rows(Activity)),
    }
