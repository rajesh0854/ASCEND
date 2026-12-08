from __future__ import annotations



from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from ..deps import DB, CurrentUser
from ..models import ChatMessage, ChatThread, Question, Topic
from ..services.activity import log_activity
from ..services.llm import prompts as P
from ..services.llm.provider import ChatTurn, LLMError
from ..services.llm.registry import llm
from ..services.mastery import weak_topics
from ..services.suggestions import tutor_suggestions
from ..models import utcnow

router = APIRouter(prefix="/api/tutor", tags=["tutor"])
MODES = tuple(P.TUTOR_MODES)


def thread_out(t: ChatThread, messages: bool = False) -> dict:
    d = {"id": t.id, "title": t.title, "mode": t.mode, "topic_id": t.topic_id, "question_id": t.question_id,
         "created_at": t.created_at.isoformat(), "updated_at": t.updated_at.isoformat()}
    if messages:
        d["messages"] = [{"id": m.id, "role": m.role, "content": m.content, "created_at": m.created_at.isoformat()}
                         for m in t.messages]
    return d


async def _thread(db, user, tid: int) -> ChatThread:
    t = await db.scalar(select(ChatThread).where(ChatThread.id == tid, ChatThread.user_id == user.id)
                        .options(selectinload(ChatThread.messages)))
    if not t:
        raise HTTPException(404, "Chat not found")
    return t


@router.get("/suggestions")
async def suggestions(user: CurrentUser, db: DB):
    return await tutor_suggestions(db, user)


@router.get("/threads")
async def list_threads(user: CurrentUser, db: DB):
    rows = (await db.scalars(select(ChatThread).where(ChatThread.user_id == user.id)
                             .order_by(ChatThread.updated_at.desc()).limit(200))).all()
    return [thread_out(t) for t in rows]


class ThreadIn(BaseModel):
    mode: str = "standard"
    topic_id: str | None = None
    question_id: int | None = None
    title: str | None = None


@router.post("/threads")
async def create_thread(body: ThreadIn, user: CurrentUser, db: DB):
    if body.mode not in MODES:
        raise HTTPException(400, "Unknown mode")
    title = body.title
    if not title and body.topic_id:
        t = await db.get(Topic, body.topic_id)
        title = t.title if t else None
    if not title and body.question_id:
        q = await db.get(Question, body.question_id)
        title = q.text[:80] if q else None
    th = ChatThread(user_id=user.id, mode=body.mode, topic_id=body.topic_id, question_id=body.question_id,
                    title=title or "New chat")
    db.add(th)
    await db.commit()
    return thread_out(th) | {"messages": []}


@router.get("/threads/{tid}")
async def get_thread(tid: int, user: CurrentUser, db: DB):
    return thread_out(await _thread(db, user, tid), messages=True)


class ThreadPatch(BaseModel):
    title: str | None = Field(default=None, max_length=200)
    mode: str | None = None


@router.patch("/threads/{tid}")
async def patch_thread(tid: int, body: ThreadPatch, user: CurrentUser, db: DB):
    t = await _thread(db, user, tid)
    if body.mode:
        if body.mode not in MODES:
            raise HTTPException(400, "Unknown mode")
        t.mode = body.mode
    if body.title:
        t.title = body.title
    await db.commit()
    return thread_out(t)


@router.delete("/threads/{tid}")
async def delete_thread(tid: int, user: CurrentUser, db: DB):
    t = await _thread(db, user, tid)
    await db.delete(t)
    await db.commit()
    return {"ok": True}


class MessageIn(BaseModel):
    content: str = Field(min_length=1, max_length=20000)


async def _context(db, user, t: ChatThread) -> str:
    context = None
    if t.topic_id:
        tp = await db.get(Topic, t.topic_id)
        if tp:
            context = f"The learner is studying the topic '{tp.title}': {tp.summary}"
    if t.question_id:
        q = await db.get(Question, t.question_id)
        if q:
            context = (context or "") + f"\nThe learner is preparing this interview question: {q.text}"
            if q.model_answer_md:
                context += f"\nReference answer:\n{q.model_answer_md[:2500]}"
    weak = [w["title"] for w in await weak_topics(db, user, n=4) if w["evidence"]]
    sugg = await tutor_suggestions(db, user, n=3)
    gaps = "; ".join(f"{g['title']} (missed: {', '.join(g['missed'])})" if g["missed"] else g["title"] for g in sugg)
    if gaps:
        context = (context or "") + f"\nGaps seen in the learner's recent mock interviews and drills: {gaps}"
    return P.tutor_system(mode=t.mode, profile=P.profile_block(user, 1500), weak_topics=weak, context=context)


async def _answer(turns: list[ChatTurn], system: str) -> str:
    """Collect the full reply. The UI shows it in one go (no token streaming)."""
    buf: list[str] = []
    try:
        async for chunk in llm().stream(turns, system=system, tier="quality", temperature=0.5):
            buf.append(chunk)
    except LLMError as e:
        raise HTTPException(502, str(e))
    text = "".join(buf).strip()
    if not text:
        raise HTTPException(502, "The tutor returned an empty answer. Please try again.")
    return text


def _msg(m: ChatMessage) -> dict:
    return {"id": m.id, "role": m.role, "content": m.content, "created_at": m.created_at.isoformat()}


@router.post("/threads/{tid}/messages")
async def send_message(tid: int, body: MessageIn, user: CurrentUser, db: DB):
    t = await _thread(db, user, tid)
    history = [ChatTurn(role=m.role, text=m.content) for m in t.messages[-24:]]
    first = not t.messages
    system = await _context(db, user, t)
    reply = await _answer(history + [ChatTurn(role="user", text=body.content)], system)
    um = ChatMessage(thread_id=t.id, role="user", content=body.content)
    bm = ChatMessage(thread_id=t.id, role="model", content=reply)
    db.add_all([um, bm])
    if first and t.title in ("New chat", ""):
        try:
            title = (await llm().text(
                "Write a 3-6 word title (no quotes, no punctuation at the end) for a chat that starts with: "
                f"{body.content[:500]}", tier="fast", temperature=0.3, mock=lambda: body.content[:48])).strip().strip('"')[:80]
            t.title = title or t.title
        except LLMError:
            pass
    t.updated_at = utcnow()
    log_activity(db, user.id, "tutor", t.title)
    await db.commit()
    return {"user_message": _msg(um), "reply": _msg(bm), "title": t.title}


@router.post("/threads/{tid}/regenerate")
async def regenerate(tid: int, user: CurrentUser, db: DB):
    t = await _thread(db, user, tid)
    msgs = list(t.messages)
    if not msgs or msgs[-1].role != "model" or len(msgs) < 2:
        raise HTTPException(400, "Nothing to regenerate")
    last = msgs[-1]
    history = [ChatTurn(role=m.role, text=m.content) for m in msgs[:-1][-25:]]
    reply = await _answer(history, await _context(db, user, t))
    last.content = reply
    t.updated_at = utcnow()
    await db.commit()
    return {"reply": _msg(last)}
