"""Resume builder: profile parsing, JD analysis, truthful tailoring, keyword match and PDF export."""
from __future__ import annotations

import asyncio
import copy
import io
import logging
import re
import shutil
import tempfile
import uuid
from pathlib import Path
from typing import Any, Literal

from pydantic import BaseModel, Field


log = logging.getLogger(__name__)

SECTIONS = ["summary", "experience", "projects", "skills", "education", "certifications", "achievements", "custom"]
SECTION_TITLES = {"summary": "Summary", "experience": "Experience", "projects": "Projects", "skills": "Skills",
                  "education": "Education", "certifications": "Certifications", "achievements": "Achievements",
                  "custom": "Additional"}
DEFAULT_DESIGN = {
    "template": "clean", "accent": "#1d4ed8", "font": "inter", "size": 10.5, "spacing": "normal", "margins": "normal",
    "page": "a4", "order": ["summary", "experience", "projects", "skills", "education", "certifications",
                            "achievements", "custom"],
    "hidden": [], "titles": {}, "date_format": "mmm_yyyy", "show_icons": True, "show_links": True,
}
TEMPLATES = ("harvard", "clean", "compact", "elegant", "sidebar", "split", "banner", "monogram")
LEGACY_TEMPLATES = {"classic": "harvard", "modern": "clean", "minimal": "clean", "technical": "compact", "executive": "banner"}
# Tailoring policy is fixed: summary tailored, bullets reordered and reworded, best projects picked, skills reordered.
DEFAULT_MODES = {"summary": "tailor", "experience": "tailor", "projects": "select", "skills": "reorder",
                 "education": "keep", "certifications": "keep", "achievements": "keep"}


def new_id() -> str:
    return uuid.uuid4().hex[:10]


def empty_data() -> dict:
    return {"header": {"name": "", "headline": "", "email": "", "phone": "", "location": "", "links": []},
            "summary": "", "experience": [], "projects": [], "skills": [], "education": [], "certifications": [],
            "achievements": [], "custom": []}


def normalize(data: dict | None) -> dict:
    """Fill defaults and make sure every list item has an id (the editor and the tailor rely on ids)."""
    d = empty_data()
    for k, v in (data or {}).items():
        if k in d and v is not None:
            d[k] = v
    d["header"] = {**empty_data()["header"], **(d.get("header") or {})}
    for sec in ("experience", "projects", "education", "certifications", "skills", "achievements", "custom"):
        for it in d[sec]:
            it.setdefault("id", new_id())
            if sec in ("experience", "projects"):
                it["bullets"] = [b if isinstance(b, dict) else {"text": str(b)} for b in it.get("bullets") or []]
                for b in it["bullets"]:
                    b.setdefault("id", new_id())
            if sec == "custom":
                it["items"] = [x if isinstance(x, dict) else {"text": str(x)} for x in it.get("items") or []]
                for x in it["items"]:
                    x.setdefault("id", new_id())
    for ln in d["header"].get("links") or []:
        ln.setdefault("id", new_id())
    return d


def plain_text(data: dict) -> str:
    """ATS-style plain text, also used to give the interview grader context about the candidate's projects."""
    d = normalize(data)
    h = d["header"]
    out = [h["name"], h["headline"], " | ".join(x for x in [h["email"], h["phone"], h["location"]] if x)]
    out += [ln.get("url", "") for ln in h.get("links", [])]
    if d["summary"]:
        out += ["", "SUMMARY", d["summary"]]
    if d["experience"]:
        out += ["", "EXPERIENCE"]
        for e in d["experience"]:
            out.append(f"{e.get('role', '')}, {e.get('company', '')} ({e.get('start', '')} – {e.get('end') or 'Present'})")
            out += [f"- {b['text']}" for b in e["bullets"] if b.get("text")]
    if d["projects"]:
        out += ["", "PROJECTS"]
        for p in d["projects"]:
            out.append(f"{p.get('name', '')}{' — ' + p['tech'] if p.get('tech') else ''}")
            if p.get("description"):
                out.append(p["description"])
            out += [f"- {b['text']}" for b in p["bullets"] if b.get("text")]
    if d["skills"]:
        out += ["", "SKILLS"] + [f"{g.get('group', '')}: {', '.join(g.get('items', []))}" for g in d["skills"]]
    if d["education"]:
        out += ["", "EDUCATION"] + [f"{e.get('degree', '')}, {e.get('school', '')} {e.get('end', '')}".strip()
                                    for e in d["education"]]
    if d["certifications"]:
        out += ["", "CERTIFICATIONS"] + [f"{c.get('name', '')} — {c.get('issuer', '')}" for c in d["certifications"]]
    if d["achievements"]:
        out += ["", "ACHIEVEMENTS"] + [f"- {a.get('text', '')}" for a in d["achievements"]]
    for c in d["custom"]:
        out += ["", (c.get("title") or "").upper()] + [f"- {x['text']}" for x in c["items"]]
    return "\n".join(x for x in out if x is not None).strip()


# ---------------------------------------------------------------- keyword match (deterministic)

SYNONYMS = {"k8s": "kubernetes", "js": "javascript", "ts": "typescript", "llms": "llm", "gcp": "google cloud",
            "aws": "amazon web services", "ml": "machine learning", "nlp": "natural language processing",
            "ci/cd": "cicd", "genai": "generative ai", "postgres": "postgresql"}


def _norm(s: str) -> str:
    s = s.lower().replace("-", " ").replace("_", " ")
    s = re.sub(r"[^a-z0-9+#./ ]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def _variants(term: str) -> set[str]:
    t = _norm(term)
    v = {t, t.rstrip("s")}
    for a, b in SYNONYMS.items():
        if t == a:
            v.add(b)
        if t == b:
            v.add(a)
    return {x for x in v if x}


def keyword_match(data: dict, analysis: dict | None) -> dict:
    if not analysis:
        return {"score": None, "matched": [], "missing": []}
    text = " " + _norm(plain_text(data)) + " "
    terms: list[tuple[str, int]] = []
    seen = set()
    for t in analysis.get("must_have", []):
        if _norm(t) not in seen:
            terms.append((t, 2)); seen.add(_norm(t))
    for t in analysis.get("keywords", []) + analysis.get("nice_to_have", []):
        if _norm(t) not in seen:
            terms.append((t, 1)); seen.add(_norm(t))
    matched, missing, got, total = [], [], 0, 0
    for t, w in terms:
        total += w
        if any(re.search(r"(?<![a-z0-9])" + re.escape(v) + r"(?![a-z0-9])", text) for v in _variants(t)):
            matched.append(t); got += w
        else:
            missing.append({"term": t, "must": w == 2})
    return {"score": round(100 * got / total) if total else None, "matched": matched, "missing": missing}


# ---------------------------------------------------------------- LLM schemas


class JDAnalysis(BaseModel):
    role: str = Field(description="Job title.")
    company: str = Field(default="", description="Company name if stated, else ''.")
    seniority: str = Field(default="", description="e.g. Junior, Mid, Senior, Staff, Lead.")
    summary: str = Field(description="One sentence: what this role is really about.")
    must_have: list[str] = Field(description="Required skills/technologies, short terms (1-3 words), 5-12 items.")
    nice_to_have: list[str] = Field(default_factory=list, description="Preferred skills, short terms.")
    keywords: list[str] = Field(description="ATS keywords a recruiter would search for, short terms, 8-20 items.")
    responsibilities: list[str] = Field(default_factory=list, description="3-6 key responsibilities, short phrases.")


class PLink(BaseModel):
    label: str
    url: str


class PHeader(BaseModel):
    name: str = ""
    headline: str = ""
    email: str = ""
    phone: str = ""
    location: str = ""
    links: list[PLink] = Field(default_factory=list)


class PExperience(BaseModel):
    company: str
    role: str
    location: str = ""
    start: str = Field(default="", description="YYYY-MM if known, else YYYY or ''.")
    end: str = Field(default="", description="YYYY-MM, or '' if current.")
    bullets: list[str] = Field(default_factory=list)


class PProject(BaseModel):
    name: str
    tech: str = Field(default="", description="Comma-separated tech stack.")
    link: str = ""
    description: str = ""
    bullets: list[str] = Field(default_factory=list)


class PSkillGroup(BaseModel):
    group: str
    items: list[str]


class PEducation(BaseModel):
    school: str
    degree: str
    location: str = ""
    start: str = ""
    end: str = ""
    details: str = ""


class PCert(BaseModel):
    name: str
    issuer: str = ""
    date: str = ""


class ParsedResume(BaseModel):
    header: PHeader
    summary: str = ""
    experience: list[PExperience] = Field(default_factory=list)
    projects: list[PProject] = Field(default_factory=list)
    skills: list[PSkillGroup] = Field(default_factory=list)
    education: list[PEducation] = Field(default_factory=list)
    certifications: list[PCert] = Field(default_factory=list)
    achievements: list[str] = Field(default_factory=list)


class BulletEdit(BaseModel):
    id: str
    text: str


class ExpTailor(BaseModel):
    id: str = Field(description="Experience entry id.")
    bullet_order: list[str] = Field(description="All bullet ids of this entry, most relevant to the job first.")
    rewrites: list[BulletEdit] = Field(default_factory=list, description="Rewritten text for unlocked bullets that benefit from it.")


class ProjTailor(BaseModel):
    id: str
    rewrites: list[BulletEdit] = Field(default_factory=list)


class SkillOrder(BaseModel):
    id: str = Field(description="Skill group id.")
    items: list[str] = Field(description="The SAME items of this group, most relevant first. Never add new items.")


class TailorOut(BaseModel):
    summary: str = Field(default="", description="Tailored summary, 2-4 sentences, or '' to leave unchanged.")
    experience: list[ExpTailor] = Field(default_factory=list)
    project_order: list[str] = Field(default_factory=list, description="Ids of the projects to show, most relevant first.")
    projects: list[ProjTailor] = Field(default_factory=list)
    skill_group_order: list[str] = Field(default_factory=list, description="Skill group ids, most relevant first.")
    skills: list[SkillOrder] = Field(default_factory=list)
    missing_skills: list[str] = Field(default_factory=list, description="Job skills the candidate does not list. Never put these on the resume.")
    fit_notes: list[str] = Field(default_factory=list, description="2-4 short notes on fit and gaps for the candidate.")


class BulletOut(BaseModel):
    text: str


# ---------------------------------------------------------------- prompts

TRUTH = ("Truthfulness rules, which override everything else: never invent employers, titles, dates, degrees, "
         "projects, numbers, percentages, team sizes or skills. Only rephrase, reorder, emphasise and choose wording "
         "that mirrors the job description where the candidate's own facts support it.")

WRITER_SYSTEM = ("You are an expert technical resume writer and recruiter. You write concise, achievement-focused, "
                 "ATS-friendly resume content: strong action verbs, impact first, no fluff, no first person. " + TRUTH)


def analysis_prompt(jd: str) -> str:
    return f"Analyse this job description for resume tailoring.\n\nJOB DESCRIPTION\n{jd[:12000]}"


def parse_prompt(text: str) -> str:
    return ("Extract this resume into the structured format. Keep the candidate's wording for bullets. Dates as YYYY-MM "
            "where possible; '' for an ongoing role's end date. Group skills sensibly (e.g. Languages, ML/AI, Cloud & "
            f"DevOps, Data).\n\nRESUME TEXT\n{text[:20000]}")


def _brief(data: dict, modes: dict, analysis: dict, jd: str) -> str:
    lines = []
    for e in data["experience"]:
        lines.append(f"EXPERIENCE id={e['id']} | {e.get('role', '')} at {e.get('company', '')} ({e.get('start', '')}–{e.get('end') or 'Present'})")
        for b in e["bullets"]:
            lines.append(f"  bullet id={b['id']}{' [LOCKED]' if b.get('locked') or e.get('locked') else ''}: {b['text']}")
    for p in data["projects"]:
        lines.append(f"PROJECT id={p['id']}{' [LOCKED]' if p.get('locked') else ''} | {p.get('name', '')} — {p.get('tech', '')}: {p.get('description', '')}")
        for b in p["bullets"]:
            lines.append(f"  bullet id={b['id']}{' [LOCKED]' if b.get('locked') or p.get('locked') else ''}: {b['text']}")
    for g in data["skills"]:
        lines.append(f"SKILL GROUP id={g['id']} | {g.get('group', '')}: {', '.join(g.get('items', []))}")
    a = analysis or {}
    return (
        f"JOB: {a.get('role', '')} at {a.get('company', '')} ({a.get('seniority', '')})\n{a.get('summary', '')}\n"
        f"Must have: {', '.join(a.get('must_have', []))}\nNice to have: {', '.join(a.get('nice_to_have', []))}\n"
        f"Keywords: {', '.join(a.get('keywords', []))}\nResponsibilities: {'; '.join(a.get('responsibilities', []))}\n\n"
        f"JOB DESCRIPTION (excerpt)\n{jd[:5000]}\n\nCURRENT SUMMARY\n{data.get('summary', '')}\n\nCANDIDATE CONTENT\n"
        + "\n".join(lines)
        + "\n\nSECTION MODES\n"
        + "\n".join(f"- {k}: {v}" for k, v in modes.items())
    )


def tailor_prompt(data: dict, modes: dict, analysis: dict, jd: str) -> str:
    return (
        "Tailor this resume to the job. Follow the section modes exactly:\n"
        "- summary: 'tailor' = rewrite to target this job using only facts from the content; 'polish' = improve "
        "wording only; 'keep' = return ''.\n"
        "- experience: 'tailor' = order bullets by relevance and rewrite unlocked bullets to mirror the job's language "
        "where truthful; 'polish' = keep order, improve wording; 'keep' = return no experience entries.\n"
        "- projects: 'select' = choose and order the most relevant projects (show at most 4), keep their text; "
        "'tailor' = also rewrite unlocked bullets; 'keep' = return no project data.\n"
        "- skills: 'reorder' = order groups and items with the job's skills first; 'keep' = return no skill data.\n"
        "Never change [LOCKED] bullets. Keep every rewritten bullet to one or two lines. Reuse the ids given. "
        "List job skills the candidate lacks in missing_skills (they will NOT be added to the resume).\n\n"
        + _brief(data, modes, analysis, jd)
    )


BULLET_ACTIONS = {
    "rewrite": "Rewrite this resume bullet so it speaks to the target job's language and priorities, where truthful.",
    "stronger": "Make this bullet stronger: lead with a powerful action verb, make the impact and scope explicit.",
    "shorten": "Shorten this bullet to one tight line (under 20 words) without losing the key impact.",
    "metric": "Rewrite this bullet to show measurable impact. Where a number would help but is not given, insert a "
              "placeholder in square brackets like [X%] or [N users] for the candidate to fill in. Never invent numbers.",
}


def bullet_prompt(action: str, text: str, context: str, analysis: dict | None) -> str:
    a = analysis or {}
    job = f"Target job: {a.get('role', '')}. Keywords: {', '.join(a.get('keywords', [])[:15])}." if a else "No target job."
    return f"{BULLET_ACTIONS[action]}\n{job}\nContext: {context[:400]}\n\nBULLET\n{text}\n\nReturn only the new bullet text."


# ---------------------------------------------------------------- mocks

_TECH = ["python", "pytorch", "tensorflow", "kubernetes", "docker", "aws", "gcp", "azure", "sql", "spark", "llm", "rag",
         "langchain", "fastapi", "react", "typescript", "airflow", "mlops", "terraform", "kafka", "pandas", "scikit-learn",
         "vector database", "fine-tuning", "transformers", "ci/cd", "java", "go", "nlp", "computer vision"]


def mock_analysis(jd: str) -> JDAnalysis:
    low = jd.lower()
    found = [t for t in _TECH if t in low]
    first = next((ln.strip() for ln in jd.splitlines() if ln.strip()), "Role")[:80]
    return JDAnalysis(role=first, summary="Offline analysis based on keywords in the job description.",
                      must_have=found[:8] or ["python"], nice_to_have=found[8:12], keywords=found[:16] or ["python"],
                      responsibilities=[])


def mock_parse(text: str) -> ParsedResume:
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    email = next((m.group(0) for m in re.finditer(r"[\w.+-]+@[\w-]+\.[\w.]+", text)), "")
    return ParsedResume(header=PHeader(name=lines[0][:80] if lines else "", email=email),
                        summary=" ".join(lines[1:4])[:600],
                        achievements=[ln.lstrip("-•* ") for ln in lines if ln[:1] in "-•*"][:12])


def mock_tailor(data: dict, analysis: dict) -> TailorOut:
    kws = [k.lower() for k in (analysis or {}).get("keywords", [])]

    def rel(text: str) -> int:
        t = text.lower()
        return sum(k in t for k in kws)

    exp = [ExpTailor(id=e["id"], bullet_order=[b["id"] for b in sorted(e["bullets"], key=lambda b: -rel(b["text"]))])
           for e in data["experience"]]
    projs = sorted(data["projects"], key=lambda p: -rel(p.get("name", "") + p.get("tech", "") + p.get("description", "")))
    skills = [SkillOrder(id=g["id"], items=sorted(g.get("items", []), key=lambda s: -rel(s))) for g in data["skills"]]
    have = {s.lower() for g in data["skills"] for s in g.get("items", [])}
    return TailorOut(experience=exp, project_order=[p["id"] for p in projs[:4]], skills=skills,
                     skill_group_order=[g["id"] for g in data["skills"]],
                     missing_skills=[m for m in (analysis or {}).get("must_have", []) if m.lower() not in have][:6],
                     fit_notes=["Offline tailoring reorders content by keyword overlap. Connect Gemini for rewrites."])


# ---------------------------------------------------------------- tailoring with guard

_NUM = re.compile(r"\d+(?:[.,]\d+)?")


def _numbers(s: str) -> set[str]:
    return {n.replace(",", "") for n in _NUM.findall(s or "")}


def _skill_key(s: str) -> str:
    return _norm(s).replace(" ", "")


def apply_tailoring(data: dict, profile: dict, out: TailorOut, modes: dict) -> tuple[dict, dict]:
    """Apply the model's plan to a copy of `data`, enforcing truthfulness. Returns (new_data, report)."""
    d = copy.deepcopy(data)
    report: dict[str, Any] = {"reverted_numbers": [], "blocked_skills": [], "missing_skills": [], "changed": 0}
    facts_text = plain_text(profile) + "\n" + plain_text(data)
    fact_numbers = _numbers(facts_text)

    def rewrite(b: dict, new: str, locked: bool):
        new = (new or "").strip()
        if not new or locked or b.get("locked") or new == b["text"]:
            return
        invented = _numbers(new) - _numbers(b["text"]) - fact_numbers
        if invented:
            report["reverted_numbers"].append({"id": b["id"], "numbers": sorted(invented)})
            return
        b.setdefault("original", b["text"])
        b["text"], b["ai"] = new, True
        report["changed"] += 1

    if modes.get("summary") in ("tailor", "polish") and out.summary.strip() and out.summary.strip() != d["summary"]:
        invented = _numbers(out.summary) - fact_numbers
        if not invented:
            d.setdefault("summary_original", d["summary"])
            d["summary"], d["summary_ai"] = out.summary.strip(), True
            report["changed"] += 1
        else:
            report["reverted_numbers"].append({"id": "summary", "numbers": sorted(invented)})

    if modes.get("experience") in ("tailor", "polish"):
        by_id = {e["id"]: e for e in d["experience"]}
        for et in out.experience:
            e = by_id.get(et.id)
            if not e:
                continue
            bmap = {b["id"]: b for b in e["bullets"]}
            if modes["experience"] == "tailor" and not e.get("locked"):
                order = [i for i in et.bullet_order if i in bmap]
                e["bullets"] = [bmap[i] for i in order] + [b for b in e["bullets"] if b["id"] not in order]
            for rw in et.rewrites:
                if rw.id in bmap:
                    rewrite(bmap[rw.id], rw.text, bool(e.get("locked")))

    pmode = modes.get("projects", "keep")
    if pmode in ("select", "tailor") and out.project_order:
        pmap = {p["id"]: p for p in d["projects"]}
        keep = [i for i in out.project_order if i in pmap]
        locked = [p for p in d["projects"] if p.get("locked") and p["id"] not in keep]
        if keep:
            for p in d["projects"]:
                p["hidden"] = p["id"] not in keep and not p.get("locked")
            d["projects"] = [pmap[i] for i in keep] + locked + [p for p in d["projects"] if p["id"] not in keep and p not in locked]
    if pmode == "tailor":
        pmap = {p["id"]: p for p in d["projects"]}
        for pt in out.projects:
            p = pmap.get(pt.id)
            if p:
                bmap = {b["id"]: b for b in p["bullets"]}
                for rw in pt.rewrites:
                    if rw.id in bmap:
                        rewrite(bmap[rw.id], rw.text, bool(p.get("locked")))

    profile_skills = {_skill_key(s) for g in normalize(profile)["skills"] for s in g.get("items", [])}
    profile_skills |= {_skill_key(s) for g in data["skills"] for s in g.get("items", [])}
    if modes.get("skills") == "reorder":
        gmap = {g["id"]: g for g in d["skills"]}
        for so in out.skills:
            g = gmap.get(so.id)
            if not g:
                continue
            current = {_skill_key(s): s for s in g.get("items", [])}
            ordered = []
            for s in so.items:
                k = _skill_key(s)
                if k in current and current[k] not in ordered:
                    ordered.append(current[k])
                elif k not in profile_skills:
                    report["blocked_skills"].append(s)
            g["items"] = ordered + [s for s in g.get("items", []) if s not in ordered]
        order = [i for i in out.skill_group_order if i in gmap]
        d["skills"] = [gmap[i] for i in order] + [g for g in d["skills"] if g["id"] not in order]
    report["missing_skills"] = sorted({s for s in out.missing_skills + report["blocked_skills"]
                                       if _skill_key(s) not in profile_skills}, key=str.lower)[:15]
    return d, report


# ---------------------------------------------------------------- PDF


def extract_pdf_text(raw: bytes) -> str:
    from pypdf import PdfReader
    reader = PdfReader(io.BytesIO(raw))
    return "\n".join((p.extract_text() or "") for p in reader.pages[:6]).strip()


def chrome_binary() -> str | None:
    for name in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser"):
        p = shutil.which(name)
        if p:
            return p
    return None


async def render_pdf(url: str, timeout: float = 45) -> bytes:
    exe = chrome_binary()
    if not exe:
        raise RuntimeError("Google Chrome was not found on this machine, so use Print → Save as PDF instead.")
    with tempfile.TemporaryDirectory(prefix="ascend-pdf-") as tmp:
        out = Path(tmp) / "resume.pdf"
        proc = await asyncio.create_subprocess_exec(
            exe, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
            "--hide-scrollbars", "--ignore-certificate-errors", f"--user-data-dir={tmp}/profile",
            "--no-pdf-header-footer", "--virtual-time-budget=15000", "--run-all-compositor-stages-before-draw",
            f"--print-to-pdf={out}", url,
            stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.PIPE)
        try:
            _, err = await asyncio.wait_for(proc.communicate(), timeout)
        except TimeoutError:
            proc.kill()
            raise RuntimeError("PDF rendering timed out")
        if not out.exists() or out.stat().st_size < 500:
            log.warning("chrome pdf failed: %s", (err or b"")[-800:])
            raise RuntimeError("Chrome could not render the PDF")
        return out.read_bytes()


Mode = Literal["keep", "polish", "tailor", "select", "reorder"]
