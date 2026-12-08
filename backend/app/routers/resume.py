from __future__ import annotations

import re

from fastapi import APIRouter, File, HTTPException, Request, UploadFile
from fastapi.responses import Response
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from pydantic import BaseModel, Field
from sqlalchemy import select

from ..config import get_settings
from ..deps import DB, CurrentUser
from ..models import Resume, ResumeProfile, User, utcnow
from ..services.activity import log_activity
from ..services.llm.provider import LLMError
from ..services.llm.registry import llm
from ..services import resume as R

router = APIRouter(prefix="/api/resume", tags=["resume"])
PRINT_TTL = 180


def _signer() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(get_settings().resolved_secret(), salt="resume-print")


def make_print_token(user_id: int, resume_id: int) -> str:
    return _signer().dumps({"uid": user_id, "rid": resume_id})


def read_print_token(token: str, resume_id: int) -> int | None:
    try:
        d = _signer().loads(token, max_age=PRINT_TTL)
    except (BadSignature, SignatureExpired):
        return None
    return int(d["uid"]) if d.get("rid") == resume_id else None


def _design(r: Resume) -> dict:
    d = {**R.DEFAULT_DESIGN, **(r.design or {})}
    d["template"] = R.LEGACY_TEMPLATES.get(d["template"], d["template"])
    if d["template"] not in R.TEMPLATES:
        d["template"] = R.DEFAULT_DESIGN["template"]
    return d


def resume_out(r: Resume, full: bool = True) -> dict:
    d = {"id": r.id, "name": r.name, "company": r.company, "role": r.role, "match_score": (r.match or {}).get("score"),
         "template": _design(r)["template"], "created_at": r.created_at.isoformat(),
         "updated_at": r.updated_at.isoformat()}
    if full:
        d |= {"jd_text": r.jd_text, "analysis": r.analysis, "data": r.data, "design": _design(r), "suggestions": r.suggestions or {},
              "fit_notes": r.fit_notes or [], "match": r.match}
    return d


async def _profile(db, user: User) -> ResumeProfile:
    p = await db.scalar(select(ResumeProfile).where(ResumeProfile.user_id == user.id))
    if not p:
        p = ResumeProfile(user_id=user.id, data=R.empty_data())
        db.add(p)
        await db.flush()
    return p


async def _resume(db, user: User, rid: int) -> Resume:
    r = await db.get(Resume, rid)
    if not r or r.user_id != user.id:
        raise HTTPException(404, "Resume not found")
    return r


# ---------------------------------------------------------------- profile


@router.get("/profile")
async def get_profile(user: CurrentUser, db: DB):
    p = await _profile(db, user)
    await db.commit()
    return {"data": R.normalize(p.data), "updated_at": p.updated_at.isoformat()}


class ProfileIn(BaseModel):
    data: dict


@router.put("/profile")
async def put_profile(body: ProfileIn, user: CurrentUser, db: DB):
    p = await _profile(db, user)
    p.data = R.normalize(body.data)
    p.updated_at = utcnow()
    text = R.plain_text(p.data)
    if len(text) > 80:  # the interview grader reads this to understand "your project" answers
        user.resume_text = text[:12000]
    await db.commit()
    return {"data": p.data, "updated_at": p.updated_at.isoformat()}


class ImportText(BaseModel):
    text: str = Field(min_length=30, max_length=60000)


async def _parse(text: str) -> dict:
    try:
        out = await llm().structured(R.parse_prompt(text), R.ParsedResume, system=R.WRITER_SYSTEM, tier="quality",
                                     temperature=0.1, mock=lambda: R.mock_parse(text))
    except LLMError as e:
        raise HTTPException(502, str(e))
    d = out.model_dump()
    d["achievements"] = [{"text": t} for t in d.get("achievements", [])]
    return R.normalize(d)


@router.post("/profile/import-text")
async def import_text(body: ImportText, user: CurrentUser):
    return {"data": await _parse(body.text)}


@router.post("/profile/import-pdf")
async def import_pdf(user: CurrentUser, file: UploadFile = File(...)):
    raw = await file.read(8 * 1024 * 1024 + 1)
    if len(raw) > 8 * 1024 * 1024:
        raise HTTPException(413, "PDF is larger than 8 MB")
    if not raw.startswith(b"%PDF"):
        raise HTTPException(400, "That file isn't a PDF")
    try:
        text = R.extract_pdf_text(raw)
    except Exception:  # noqa: BLE001
        raise HTTPException(400, "Couldn't read text from that PDF")
    if len(text) < 30:
        raise HTTPException(400, "The PDF has no selectable text (is it a scanned image?). Paste the text instead.")
    return {"data": await _parse(text)}


# ---------------------------------------------------------------- resumes


@router.get("/resumes")
async def list_resumes(user: CurrentUser, db: DB, preview: bool = False):
    """`preview=1` adds each resume's data and design so the home page can draw thumbnails."""
    rows = (await db.scalars(select(Resume).where(Resume.user_id == user.id).order_by(Resume.updated_at.desc()))).all()
    return [resume_out(r, full=False) | ({"data": r.data, "design": _design(r)} if preview else {}) for r in rows]


class CreateIn(BaseModel):
    name: str = Field(default="", max_length=200)
    jd_text: str = Field(default="", max_length=30000)
    base_id: int | None = None
    design: dict | None = None


async def _analyze(r: Resume) -> None:
    if not r.jd_text.strip():
        r.analysis, r.match = None, None
        return
    try:
        a = await llm().structured(R.analysis_prompt(r.jd_text), R.JDAnalysis, tier="fast", temperature=0.1,
                                   mock=lambda: R.mock_analysis(r.jd_text))
    except LLMError as e:
        raise HTTPException(502, str(e))
    r.analysis = a.model_dump()
    r.company = r.company or a.company
    r.role = r.role or a.role
    if not r.name or r.name == "Untitled resume":
        r.name = " · ".join(x for x in [a.company, a.role] if x)[:200] or "Tailored resume"
    r.match = R.keyword_match(r.data, r.analysis)


@router.post("/resumes")
async def create(body: CreateIn, user: CurrentUser, db: DB):
    if body.base_id:
        base = await _resume(db, user, body.base_id)
        data, design = base.data, base.design
    else:
        data, design = (await _profile(db, user)).data, R.DEFAULT_DESIGN
    if body.design:
        design = _clean_design({**design, **body.design})
    data = R.normalize(data)
    for p in data["projects"]:
        p.pop("hidden", None)
    r = Resume(user_id=user.id, name=body.name.strip() or "Untitled resume", jd_text=body.jd_text.strip(),
               data=data, design=dict(design), modes=dict(R.DEFAULT_MODES))
    await _analyze(r)
    db.add(r)
    log_activity(db, user.id, "resume", r.name)
    await db.commit()
    return resume_out(r)


@router.get("/resumes/{rid}")
async def get(rid: int, user: CurrentUser, db: DB):
    return resume_out(await _resume(db, user, rid))


class UpdateIn(BaseModel):
    name: str | None = Field(default=None, max_length=200)
    company: str | None = Field(default=None, max_length=200)
    role: str | None = Field(default=None, max_length=200)
    jd_text: str | None = Field(default=None, max_length=30000)
    data: dict | None = None
    design: dict | None = None
    suggestions: dict | None = None


_HEX = re.compile(r"^#[0-9a-fA-F]{6}$")


def _clean_design(d: dict) -> dict:
    out = {**R.DEFAULT_DESIGN, **{k: v for k, v in d.items() if k in R.DEFAULT_DESIGN}}
    out["template"] = R.LEGACY_TEMPLATES.get(out["template"], out["template"])
    if out["template"] not in R.TEMPLATES:
        out["template"] = R.DEFAULT_DESIGN["template"]
    if not _HEX.match(str(out["accent"])):
        out["accent"] = R.DEFAULT_DESIGN["accent"]
    out["size"] = max(9.0, min(12.0, float(out["size"])))
    out["order"] = [s for s in out["order"] if s in R.SECTIONS] + [s for s in R.SECTIONS if s not in out["order"]]
    out["titles"] = {k: str(v)[:60] for k, v in (out.get("titles") or {}).items() if k in R.SECTIONS}
    return out


@router.put("/resumes/{rid}")
async def update(rid: int, body: UpdateIn, user: CurrentUser, db: DB):
    r = await _resume(db, user, rid)
    for f in ("name", "company", "role"):
        v = getattr(body, f)
        if v is not None:
            setattr(r, f, v.strip())
    if body.data is not None:
        r.data = R.normalize(body.data)
    if body.design is not None:
        r.design = _clean_design(body.design)
    if body.suggestions is not None:
        r.suggestions = body.suggestions
    if body.jd_text is not None and body.jd_text.strip() != r.jd_text:
        r.jd_text = body.jd_text.strip()
        await _analyze(r)
    elif r.analysis:
        r.match = R.keyword_match(r.data, r.analysis)
    r.updated_at = utcnow()
    await db.commit()
    return resume_out(r)


@router.post("/resumes/{rid}/analyze")
async def analyze(rid: int, user: CurrentUser, db: DB):
    r = await _resume(db, user, rid)
    await _analyze(r)
    await db.commit()
    return resume_out(r)


@router.post("/resumes/{rid}/tailor")
async def tailor(rid: int, user: CurrentUser, db: DB):
    r = await _resume(db, user, rid)
    if not r.jd_text.strip():
        raise HTTPException(400, "Paste the job description first")
    if not r.analysis:
        await _analyze(r)
    modes = dict(R.DEFAULT_MODES)
    data = R.normalize(r.data)
    before = R.keyword_match(data, r.analysis).get("score")
    profile = R.normalize((await _profile(db, user)).data)
    try:
        out = await llm().structured(R.tailor_prompt(data, modes, r.analysis, r.jd_text), R.TailorOut,
                                     system=R.WRITER_SYSTEM, tier="quality", temperature=0.3,
                                     mock=lambda: R.mock_tailor(data, r.analysis))
    except LLMError as e:
        raise HTTPException(502, str(e))
    new, report = R.apply_tailoring(data, profile, out, modes)
    r.data = new
    r.fit_notes = out.fit_notes[:5]
    r.suggestions = {"missing_skills": report["missing_skills"], "reverted_numbers": report["reverted_numbers"],
                     "changed": report["changed"], "score_before": before}
    r.match = R.keyword_match(r.data, r.analysis)
    r.updated_at = utcnow()
    await db.commit()
    return resume_out(r)


class BulletIn(BaseModel):
    text: str = Field(min_length=3, max_length=2000)
    action: str
    context: str = Field(default="", max_length=1000)


@router.post("/resumes/{rid}/bullet")
async def bullet(rid: int, body: BulletIn, user: CurrentUser, db: DB):
    r = await _resume(db, user, rid)
    if body.action not in R.BULLET_ACTIONS:
        raise HTTPException(400, "Unknown action")
    try:
        out = await llm().structured(R.bullet_prompt(body.action, body.text, body.context, r.analysis), R.BulletOut,
                                     system=R.WRITER_SYSTEM, tier="fast", temperature=0.5,
                                     mock=lambda: R.BulletOut(text=body.text))
    except LLMError as e:
        raise HTTPException(502, str(e))
    text = out.text.strip().lstrip("-•* ").strip()
    invented = R._numbers(text) - R._numbers(body.text) - R._numbers(body.context)
    if invented and body.action != "metric":
        text = body.text  # the model invented a number; refuse the change
    return {"text": text, "unchanged": text == body.text}


@router.post("/resumes/{rid}/duplicate")
async def duplicate(rid: int, user: CurrentUser, db: DB):
    r = await _resume(db, user, rid)
    c = Resume(user_id=user.id, name=f"{r.name} (copy)"[:200], company=r.company, role=r.role, jd_text=r.jd_text,
               analysis=r.analysis, data=r.data, design=r.design, modes=r.modes, suggestions=r.suggestions,
               fit_notes=r.fit_notes, match=r.match)
    db.add(c)
    await db.commit()
    return resume_out(c)


@router.delete("/resumes/{rid}")
async def delete(rid: int, user: CurrentUser, db: DB):
    r = await _resume(db, user, rid)
    await db.delete(r)
    await db.commit()
    return {"ok": True}


# ---------------------------------------------------------------- print & PDF


@router.get("/print/{rid}")
async def print_data(rid: int, t: str, db: DB):
    """Data for the print page that headless Chrome opens. Authorised by a short-lived signed token, not a cookie."""
    uid = read_print_token(t, rid)
    r = await db.get(Resume, rid)
    if not uid or not r or r.user_id != uid:
        raise HTTPException(403, "This print link has expired")
    return {"data": r.data, "design": {**R.DEFAULT_DESIGN, **(r.design or {})}, "name": r.name}


@router.post("/resumes/{rid}/print-token")
async def print_token(rid: int, user: CurrentUser, db: DB):
    await _resume(db, user, rid)
    return {"token": make_print_token(user.id, rid)}


def _filename(r: Resume) -> str:
    who = (r.data or {}).get("header", {}).get("name") or "Resume"
    parts = [who, r.company, r.role]
    return re.sub(r"[^A-Za-z0-9]+", "_", "_".join(p for p in parts if p)).strip("_")[:120] + ".pdf"


def _print_base(request: Request) -> str:
    s = get_settings()
    if s.print_base_url:
        return s.print_base_url.rstrip("/")
    u = request.base_url  # in dev this is the Vite origin (the proxy keeps the Host header)
    return f"{u.scheme}://127.0.0.1:{u.port or (443 if u.scheme == 'https' else 80)}"


@router.get("/resumes/{rid}/pdf")
async def pdf(rid: int, request: Request, user: CurrentUser, db: DB):
    r = await _resume(db, user, rid)
    url = f"{_print_base(request)}/resume-print/{r.id}?t={make_print_token(user.id, r.id)}"
    try:
        raw = await R.render_pdf(url)
    except RuntimeError as e:
        raise HTTPException(500, str(e))
    return Response(raw, media_type="application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="{_filename(r)}"'})
