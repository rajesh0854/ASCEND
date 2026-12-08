from __future__ import annotations

from collections import defaultdict
from datetime import date, timedelta

from fastapi import APIRouter
from sqlalchemy import func, select

from ..deps import DB, CurrentUser
from ..models import Attempt, CommAttempt, Interview, Question, Track, UserQuestion
from ..roles import CATEGORIES
from .comm import comm_stats
from ..serializers import interview_out
from ..services.activity import active_days, streak, xp_total
from ..services.mastery import readiness, topic_stats, weak_topics
from ..models import utcnow

router = APIRouter(prefix="/api", tags=["analytics"])


def level_for(xp: int) -> dict:
    lvl, need, acc = 1, 300, 0
    while xp >= acc + need:
        acc += need
        lvl += 1
        need = int(need * 1.25)
    return {"level": lvl, "xp_into": xp - acc, "xp_needed": need}


@router.get("/dashboard")
async def dashboard(user: CurrentUser, db: DB):
    stats = await topic_stats(db, user)
    rd = readiness(stats)
    weak = await weak_topics(db, user, n=4, stats=stats)
    st = await streak(db, user.id)
    xp = await xp_total(db, user.id)
    today = date.today()
    recent = (await db.scalars(select(Interview).where(Interview.user_id == user.id)
                               .order_by(Interview.created_at.desc()).limit(4))).all()
    recent_rows = (await db.execute(select(Attempt.score, Attempt.created_at).where(
        Attempt.user_id == user.id, Attempt.status == "done", Attempt.skipped.is_(False))
        .order_by(Attempt.created_at.desc()).limit(20))).all()
    recent_scores = [r[0] for r in recent_rows][:10]
    attempted = await db.scalar(select(func.count()).select_from(UserQuestion).where(UserQuestion.user_id == user.id,
                                                                                    UserQuestion.attempts > 0))
    week = await active_days(db, user.id, utcnow() - timedelta(days=7))
    cs = await comm_stats(db, user)
    return {
        "readiness": rd, "streak": st, "xp": xp, "level": level_for(xp), "weak_topics": weak,
        "recent_interviews": [interview_out(i) for i in recent],
        "avg_recent_score": round(sum(s or 0 for s in recent_scores) / len(recent_scores), 1) if recent_scores else None,
        "questions_attempted": attempted or 0,
        "comm": {"sessions": cs["sessions"], "avg": cs["avg"]},
        "score_series": [{"date": c.isoformat(), "score": round(sc or 0)} for sc, c in reversed(recent_rows)],
        "days_to_interview": (user.interview_date - today).days if user.interview_date else None,
        "week_activity": [{"date": (today - timedelta(days=i)).isoformat(),
                           "count": week.get(today - timedelta(days=i), 0)} for i in range(6, -1, -1)],
    }


@router.get("/analytics")
async def analytics(user: CurrentUser, db: DB):
    stats = await topic_stats(db, user)
    rd = readiness(stats)
    tracks = {t.id: t for t in (await db.scalars(select(Track).order_by(Track.order))).all()}
    since = utcnow() - timedelta(days=90)
    attempts = (await db.scalars(select(Attempt).where(Attempt.user_id == user.id, Attempt.status == "done",
                                                       Attempt.created_at >= since).order_by(Attempt.created_at))).all()
    by_day: dict[str, list[float]] = defaultdict(list)
    for a in attempts:
        by_day[a.created_at.date().isoformat()].append(a.score or 0)
    dims: dict[str, list[int]] = defaultdict(list)
    by_qtype: dict[str, list[float]] = defaultdict(list)
    for a in attempts[-60:]:
        for d in (a.evaluation or {}).get("dimensions", []):
            dims[d["name"]].append(d["score"])
        if not a.skipped:
            by_qtype[a.qtype].append(a.score or 0)
    delivery = [{"date": a.created_at.isoformat(), "wpm": a.delivery["wpm"],
                 "fillers_per_100": a.delivery["fillers_per_100"]}
                for a in attempts if a.delivery and a.delivery.get("spoken")][-40:]
    interviews = (await db.scalars(select(Interview).where(Interview.user_id == user.id, Interview.status == "done")
                                   .order_by(Interview.ended_at))).all()
    qs = (await db.execute(select(Question.id, Question.category).where(Question.source == "bank"))).all()
    attempted_ids = set((await db.scalars(select(UserQuestion.question_id).where(
        UserQuestion.user_id == user.id, UserQuestion.attempts > 0))).all())
    cov: dict[str, list[int]] = defaultdict(lambda: [0, 0])
    for qid, cat in qs:
        cov[cat][1] += 1
        cov[cat][0] += qid in attempted_ids
    cal = await active_days(db, user.id, utcnow() - timedelta(days=371))
    return {
        "readiness": rd,
        "tracks": [{"id": k, "title": tracks[k].title, "color": tracks[k].color, "score": v}
                   for k, v in rd["by_track"].items() if k in tracks],
        "topics": [{"topic_id": s.topic_id, "title": s.title, "track_id": s.track_id, "mastery": s.mastery,
                    "evidence": s.evidence, "frequency": s.frequency, "relevance": s.relevance} for s in stats],
        "score_trend": [{"date": d, "avg": round(sum(v) / len(v), 1), "count": len(v)} for d, v in sorted(by_day.items())],
        "interviews": [{"id": i.id, "title": i.title, "date": (i.ended_at or i.created_at).isoformat(),
                        "score": i.overall_score, "hire_signal": (i.report or {}).get("hire_signal")} for i in interviews],
        "dimensions": [{"name": k, "avg": round(sum(v) / len(v), 2), "n": len(v)} for k, v in dims.items()],
        "qtypes": [{"qtype": k, "avg": round(sum(v) / len(v), 1), "n": len(v)} for k, v in by_qtype.items()],
        "delivery": delivery,
        "coverage": [{"category": c, "label": CATEGORIES.get(c, c), "attempted": v[0], "total": v[1]}
                     for c, v in cov.items()],
        "calendar": [{"date": d.isoformat(), "count": c} for d, c in sorted(cal.items())],
        "comm_trend": (await comm_stats(db, user))["trend"],
        "totals": {"attempts": len(attempts), "interviews": len(interviews),
                   "comm_sessions": await db.scalar(select(func.count()).select_from(CommAttempt).where(
                       CommAttempt.user_id == user.id, CommAttempt.status == "done")) or 0, "xp": await xp_total(db, user.id),
                   "streak": await streak(db, user.id)},
    }
