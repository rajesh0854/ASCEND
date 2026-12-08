"""Topic mastery, readiness and weak-topic selection (deterministic)."""
from __future__ import annotations

import math
from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import Attempt, MasteryEvidence, Question, Topic, User
from ..roles import track_weight
from ..models import utcnow

HALF_LIFE_DAYS = 21.0
PRIOR_WEIGHT = 0.6
SOURCE_WEIGHT = {"interview": 1.3, "drill": 1.0, "quiz": 0.7, "flashcard": 0.25}


@dataclass
class TopicStat:
    topic_id: str
    title: str
    track_id: str
    mastery: float
    confidence: float
    evidence: int
    last_at: datetime | None
    frequency: int
    relevance: float


def add_evidence(db: AsyncSession, user_id: int, topics: list[str], score01: float, source: str,
                 ref_id: int | None = None) -> None:
    if not topics:
        return
    share = 1.0 / math.sqrt(len(topics))  # multi-topic questions count a bit less per topic
    for i, t in enumerate(topics[:3]):
        db.add(MasteryEvidence(user_id=user_id, topic_id=t, score=max(0.0, min(1.0, score01)),
                               weight=SOURCE_WEIGHT.get(source, 1.0) * share * (1.0 if i == 0 else 0.7),
                               source=source, ref_id=ref_id))


async def topic_frequencies(db: AsyncSession) -> Counter[str]:
    c: Counter[str] = Counter()
    for (topics,) in (await db.execute(select(Question.topics).where(Question.source == "bank"))).all():
        for t in topics or []:
            c[t] += 1
    return c


async def topic_stats(db: AsyncSession, user: User, now: datetime | None = None) -> list[TopicStat]:
    now = now or utcnow()
    topics = (await db.scalars(select(Topic))).all()
    freq = await topic_frequencies(db)
    max_f = max(freq.values()) if freq else 1
    acc: dict[str, list[float]] = defaultdict(lambda: [0.0, 0.0, 0, None])  # sum_sw, sum_w, n, last
    rows = (await db.scalars(select(MasteryEvidence).where(MasteryEvidence.user_id == user.id))).all()
    for ev in rows:
        age = max(0.0, (now - ev.created_at).total_seconds() / 86400)
        w = ev.weight * 0.5 ** (age / HALF_LIFE_DAYS)
        a = acc[ev.topic_id]
        a[0] += ev.score * w
        a[1] += w
        a[2] += 1
        a[3] = ev.created_at if a[3] is None or ev.created_at > a[3] else a[3]
    out = []
    for t in topics:
        sw, w, n, last = acc.get(t.id, [0.0, 0.0, 0, None])
        mastery = sw / (w + PRIOR_WEIGHT) if w else 0.0
        f = freq.get(t.id, 0)
        f_norm = max(0.15, math.log1p(f) / math.log1p(max_f))
        out.append(TopicStat(t.id, t.title, t.track_id, round(mastery, 4), round(w / (w + PRIOR_WEIGHT), 3) if w else 0.0,
                             int(n), last, f, round(track_weight(user.target_role, t.track_id) * f_norm, 4)))
    return out


def readiness(stats: list[TopicStat]) -> dict:
    total_rel = sum(s.relevance for s in stats) or 1.0
    score = sum(s.relevance * s.mastery for s in stats) / total_rel
    coverage = sum(s.relevance for s in stats if s.evidence) / total_rel
    by_track: dict[str, list[float]] = defaultdict(lambda: [0.0, 0.0])
    for s in stats:
        by_track[s.track_id][0] += s.relevance * s.mastery
        by_track[s.track_id][1] += s.relevance
    return {
        "score": round(100 * score),
        "coverage": round(100 * coverage),
        "by_track": {k: round(100 * v[0] / v[1]) if v[1] else 0 for k, v in by_track.items()},
    }


async def weak_topics(db: AsyncSession, user: User, n: int = 5, stats: list[TopicStat] | None = None) -> list[dict]:
    stats = stats or await topic_stats(db, user)
    since = utcnow() - timedelta(days=45)
    missed: dict[str, list[str]] = defaultdict(list)
    attempts = (await db.scalars(
        select(Attempt).where(Attempt.user_id == user.id, Attempt.status == "done", Attempt.created_at >= since)
        .order_by(Attempt.created_at.desc()).limit(80))).all()
    for a in attempts:
        mp = (a.evaluation or {}).get("missed_points", [])
        for t in a.topics or []:
            if len(missed[t]) < 6:
                missed[t].extend(mp[:2])

    def priority(s: TopicStat) -> float:
        p = s.relevance * (1 - s.mastery)
        if s.evidence and s.mastery < 0.6:
            p *= 1.35  # demonstrated weakness beats unknown
        return p

    ranked = sorted(stats, key=priority, reverse=True)[:n]
    return [{"topic_id": s.topic_id, "title": s.title, "track_id": s.track_id, "mastery": s.mastery,
             "relevance": s.relevance, "evidence": s.evidence, "missed": missed.get(s.topic_id, [])[:4]}
            for s in ranked]
