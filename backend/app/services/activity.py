"""Activity log -> streaks, XP and the contribution calendar."""
from __future__ import annotations

from datetime import date, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import Activity
from ..models import utcnow

XP = {"drill": 25, "interview": 100, "tutor": 5, "note": 5, "comm": 20, "resume": 10}


def log_activity(db: AsyncSession, user_id: int, kind: str, label: str = "", xp: int | None = None) -> None:
    db.add(Activity(user_id=user_id, kind=kind, label=label[:250], xp=XP.get(kind, 5) if xp is None else xp))


async def active_days(db: AsyncSession, user_id: int, since: datetime | None = None) -> dict[date, int]:
    q = select(func.date(Activity.created_at), func.count()).where(Activity.user_id == user_id)
    if since:
        q = q.where(Activity.created_at >= since)
    rows = (await db.execute(q.group_by(func.date(Activity.created_at)))).all()
    return {date.fromisoformat(str(d)): c for d, c in rows}


async def streak(db: AsyncSession, user_id: int, today: date | None = None) -> dict:
    days = await active_days(db, user_id, utcnow() - timedelta(days=400))
    today = today or utcnow().date()
    cur = 0
    d = today if today in days else today - timedelta(days=1)
    while d in days:
        cur += 1
        d -= timedelta(days=1)
    best = run = 0
    prev: date | None = None
    for d in sorted(days):
        run = run + 1 if prev and (d - prev).days == 1 else 1
        best = max(best, run)
        prev = d
    return {"current": cur, "best": best, "active_today": today in days}


async def xp_total(db: AsyncSession, user_id: int) -> int:
    return int(await db.scalar(select(func.coalesce(func.sum(Activity.xp), 0)).where(Activity.user_id == user_id)) or 0)
