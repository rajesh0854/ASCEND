from __future__ import annotations



from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select

from ..deps import DB, CurrentUser
from ..models import Note
from ..serializers import note_out
from ..services.activity import log_activity
from ..services.llm.provider import LLMError
from ..services.llm.registry import llm
from ..models import utcnow

router = APIRouter(prefix="/api", tags=["notes"])


# ---------------------------------------------------------------- notes

class NoteIn(BaseModel):
    title: str = Field(default="Untitled", max_length=200)
    content_md: str = Field(default="", max_length=100000)
    tags: list[str] = []
    topic_id: str | None = None
    question_id: int | None = None
    pinned: bool = False


class NotePatch(BaseModel):
    title: str | None = Field(default=None, max_length=200)
    content_md: str | None = Field(default=None, max_length=100000)
    tags: list[str] | None = None
    topic_id: str | None = None
    pinned: bool | None = None


async def _note(db, user, nid: int) -> Note:
    n = await db.get(Note, nid)
    if not n or n.user_id != user.id:
        raise HTTPException(404, "Note not found")
    return n


@router.get("/notes")
async def list_notes(user: CurrentUser, db: DB, q: str = "", tag: str = "", topic: str = ""):
    rows = (await db.scalars(select(Note).where(Note.user_id == user.id)
                             .order_by(Note.pinned.desc(), Note.updated_at.desc()))).all()
    terms = q.lower().split()
    out = [n for n in rows
           if (not terms or all(t in (n.title + " " + n.content_md).lower() for t in terms))
           and (not tag or tag in (n.tags or [])) and (not topic or n.topic_id == topic)]
    tags = sorted({t for n in rows for t in (n.tags or [])})
    return {"items": [note_out(n) for n in out], "tags": tags}


@router.post("/notes")
async def create_note(body: NoteIn, user: CurrentUser, db: DB):
    n = Note(user_id=user.id, **body.model_dump())
    n.tags = [t.strip().lower()[:30] for t in body.tags if t.strip()][:12]
    db.add(n)
    log_activity(db, user.id, "note", n.title)
    await db.commit()
    return note_out(n)


@router.get("/notes/{nid}")
async def get_note(nid: int, user: CurrentUser, db: DB):
    return note_out(await _note(db, user, nid))


@router.patch("/notes/{nid}")
async def patch_note(nid: int, body: NotePatch, user: CurrentUser, db: DB):
    n = await _note(db, user, nid)
    data = body.model_dump(exclude_unset=True)
    if "tags" in data:
        data["tags"] = [t.strip().lower()[:30] for t in data["tags"] or [] if t.strip()][:12]
    for k, v in data.items():
        setattr(n, k, v)
    n.updated_at = utcnow()
    await db.commit()
    return note_out(n)


@router.delete("/notes/{nid}")
async def delete_note(nid: int, user: CurrentUser, db: DB):
    n = await _note(db, user, nid)
    await db.delete(n)
    await db.commit()
    return {"ok": True}


@router.post("/notes/{nid}/summarize")
async def summarize_note(nid: int, user: CurrentUser, db: DB):
    n = await _note(db, user, nid)
    if len(n.content_md.strip()) < 40:
        raise HTTPException(400, "Write a bit more before summarising")
    try:
        text = await llm().text(
            "Summarise these study notes as a crisp revision sheet: 5-8 bullets of the key ideas, then a 'Remember' "
            f"line. Markdown only.\n\nNOTES:\n{n.content_md[:12000]}", tier="fast", temperature=0.3,
            mock=lambda: "*(Offline)* Key lines:\n\n" + "\n".join(
                f"- {ln.strip()}" for ln in n.content_md.splitlines() if ln.strip())[:800])
    except LLMError as e:
        raise HTTPException(502, str(e))
    return {"summary_md": text}
