"""Seed curriculum + question bank, and heuristic question tagging."""
from __future__ import annotations

import logging
import re
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

import yaml
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import get_settings
from ..models import Module, Question, Topic, Track

log = logging.getLogger(__name__)

CURRICULUM_PATH = Path(__file__).with_name("curriculum.yaml")

CATEGORY_FILES = {
    "questions_ai_ml_genai.md": "ai_ml_genai",
    "questions_scenario_based.md": "scenario",
    "questions_python_coding.md": "python",
    "questions_deployment_cloud_mlops.md": "deployment",
    "questions_data_sql_other.md": "data",
}

CATEGORY_FALLBACK_TOPIC = {
    "ai_ml_genai": "llm-architecture",
    "scenario": "sd-genai-systems",
    "python": "py-data-model",
    "deployment": "mlops-fundamentals",
    "data": "sql-queries",
}

_ITEM_RE = re.compile(r"^(\d+)\.\s+(.*\S)\s*$")


@dataclass
class ParsedQuestion:
    index: int
    text: str
    category: str


def parse_question_file(path: Path, category: str) -> list[ParsedQuestion]:
    out: list[ParsedQuestion] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        m = _ITEM_RE.match(line)
        if m:
            out.append(ParsedQuestion(int(m.group(1)), m.group(2), category))
    return out


def parse_question_bank(directory: Path) -> list[ParsedQuestion]:
    items: list[ParsedQuestion] = []
    for fname, cat in CATEGORY_FILES.items():
        p = directory / fname
        if p.exists():
            items.extend(parse_question_file(p, cat))
        else:
            log.warning("question file missing: %s", p)
    return items


@lru_cache
def load_curriculum() -> dict:
    return yaml.safe_load(CURRICULUM_PATH.read_text(encoding="utf-8"))


@lru_cache
def topic_keyword_index() -> list[tuple[str, str, list[tuple[re.Pattern[str], float]]]]:
    """[(topic_id, track_id, [(pattern, weight)])]"""
    idx = []
    for tr in load_curriculum()["tracks"]:
        for mod in tr["modules"]:
            for tp in mod["topics"]:
                pats = []
                for kw in tp.get("keywords", []):
                    kw = str(kw).lower()
                    if re.fullmatch(r"[a-z0-9 \-]+", kw):
                        pat = re.compile(r"(?<![a-z0-9])" + re.escape(kw) + r"(?![a-z0-9])")
                    else:
                        pat = re.compile(re.escape(kw))
                    pats.append((pat, 1.0 + 0.15 * len(kw.split())))
                idx.append((tp["id"], tr["id"], pats))
    return idx


def heuristic_topics(text: str, category: str, limit: int = 3) -> list[str]:
    low = text.lower()
    scored: list[tuple[float, str]] = []
    for topic_id, _track, pats in topic_keyword_index():
        s = sum(w for p, w in pats if p.search(low))
        if s:
            scored.append((s, topic_id))
    scored.sort(key=lambda x: -x[0])
    topics = [t for _, t in scored[:limit]]
    return topics or [CATEGORY_FALLBACK_TOPIC.get(category, "llm-architecture")]


def tag_topics(text: str, category: str, qtype: str) -> list[str]:
    topics = heuristic_topics(text, category)
    if qtype == "behavioral" and not any(t.startswith("beh-") for t in topics):
        topics = ["beh-star"]
    return topics


_CODING = re.compile(r"^(live coding|live debugging|write |implement |coding|debug |debugging|refactor |predict the output)", re.I)
_DESIGN = re.compile(r"^(system design|design |how would you design|architect )", re.I)
_BEHAV = re.compile(r"(tell me about a time|describe a time|a situation where|conflict|disagree|why do you want|notice period|"
                    r"flexible to work|where do you see yourself|career goal|relocat)", re.I)
_SCEN = re.compile(r"(^suppose|^if your|^if a |^a production|^an? [a-z]+ .*(is|are) (producing|exhibiting|experiencing|failing|returning)|"
                   r"how would you (investigate|debug|troubleshoot|diagnose|handle|isolate)|systematically)", re.I)
_DEBUG = re.compile(r"(debug|troubleshoot|root cause|diagnos)", re.I)
_EXP = re.compile(r"(your project|you built|did you|have you|your team|your experience|you implemented|you used|your system|"
                  r"you worked|walk through your|your background|your role|your current|your previous|you handled|you designed)", re.I)


def heuristic_qtype(text: str, category: str) -> str:
    t = text.strip()
    if _CODING.search(t):
        return "coding"
    if _DESIGN.search(t):
        return "system_design"
    if _BEHAV.search(t):
        return "behavioral"
    if _SCEN.search(t):
        return "debugging" if _DEBUG.search(t) else "scenario"
    if _EXP.search(t):
        return "experience"
    if category == "scenario":
        return "scenario"
    return "conceptual"


def heuristic_difficulty(text: str, qtype: str) -> str:
    n = len(text)
    if qtype in ("system_design", "scenario", "debugging") or n > 260:
        return "hard"
    if qtype == "conceptual" and n < 120:
        return "easy"
    return "medium"


async def sync_curriculum(db: AsyncSession) -> None:
    data = load_curriculum()
    existing_tracks = {t.id: t for t in (await db.scalars(select(Track))).all()}
    existing_modules = {m.id: m for m in (await db.scalars(select(Module))).all()}
    existing_topics = {t.id: t for t in (await db.scalars(select(Topic))).all()}
    for ti, tr in enumerate(data["tracks"]):
        track = existing_tracks.get(tr["id"]) or Track(id=tr["id"])
        track.title, track.description = tr["title"], tr.get("description", "")
        track.icon, track.color, track.order = tr.get("icon", "book"), tr.get("color", "violet"), ti
        db.add(track)
        for mi, md in enumerate(tr["modules"]):
            mod = existing_modules.get(md["id"]) or Module(id=md["id"])
            mod.track_id, mod.title, mod.order = tr["id"], md["title"], mi
            db.add(mod)
            for pi, tp in enumerate(md["topics"]):
                top = existing_topics.get(tp["id"]) or Topic(id=tp["id"])
                top.module_id, top.track_id, top.title = md["id"], tr["id"], tp["title"]
                top.summary, top.keywords = tp.get("summary", ""), tp.get("keywords", [])
                top.level, top.order = tp.get("level", "core"), pi
                db.add(top)
    await db.commit()


async def import_question_bank(db: AsyncSession, directory: Path | None = None) -> int:
    count = await db.scalar(select(func.count()).select_from(Question).where(Question.source == "bank"))
    if count:
        return 0
    directory = directory or get_settings().questions_dir
    parsed = parse_question_bank(directory)
    for pq in parsed:
        qtype = heuristic_qtype(pq.text, pq.category)
        db.add(Question(
            text=pq.text, category=pq.category, source="bank", source_index=pq.index, qtype=qtype,
            difficulty=heuristic_difficulty(pq.text, qtype), topics=tag_topics(pq.text, pq.category, qtype),
        ))
    await db.commit()
    log.info("imported %d questions", len(parsed))
    return len(parsed)


async def seed_all(db: AsyncSession) -> None:
    await sync_curriculum(db)
    await import_question_bank(db)
