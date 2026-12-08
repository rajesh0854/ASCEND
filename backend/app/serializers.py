"""Plain-dict serializers shared by routers."""
from __future__ import annotations

from .models import Attempt, Interview, Note, User


def user_out(u: User) -> dict:
    return {"id": u.id, "email": u.email, "name": u.name, "target_role": u.target_role,
            "experience_years": u.experience_years,
            "interview_date": u.interview_date.isoformat() if u.interview_date else None,
            "resume_text": u.resume_text, "daily_goal_minutes": u.daily_goal_minutes, "onboarded": u.onboarded,
            "prefs": u.prefs or {}, "created_at": u.created_at.isoformat()}


def attempt_out(a: Attempt, full: bool = True) -> dict:
    d = {"id": a.id, "question_id": a.question_id, "question_text": a.question_text, "qtype": a.qtype,
         "topics": a.topics or [], "source": a.source, "interview_id": a.interview_id, "seq": a.seq, "kind": a.kind,
         "status": a.status, "error": a.error, "score": a.score, "skipped": a.skipped, "duration_s": a.duration_s,
         "audio_id": a.audio_id, "created_at": a.created_at.isoformat()}
    if full:
        d.update({"answer_text": a.answer_text, "code": a.code, "evaluation": a.evaluation, "delivery": a.delivery,
                  "words": a.words})
    return d


def interview_out(iv: Interview, with_attempts: bool = False) -> dict:
    d = {"id": iv.id, "title": iv.title, "config": {k: v for k, v in (iv.config or {}).items()
                                                     if k not in ("pending_followup",)},
         "status": iv.status, "cursor": iv.cursor, "question_count": len(iv.plan or []),
         "created_at": iv.created_at.isoformat(), "started_at": iv.started_at.isoformat() if iv.started_at else None,
         "ended_at": iv.ended_at.isoformat() if iv.ended_at else None, "overall_score": iv.overall_score,
         "hire_signal": (iv.report or {}).get("hire_signal")}
    if with_attempts:
        d["attempts"] = [attempt_out(a) for a in iv.attempts]
        d["report"] = iv.report
        d["plan"] = [{"text": p["text"], "qtype": p["qtype"], "topics": p["topics"]} for p in iv.plan or []]
    return d


def note_out(n: Note) -> dict:
    return {"id": n.id, "title": n.title, "content_md": n.content_md, "tags": n.tags or [], "topic_id": n.topic_id,
            "question_id": n.question_id, "pinned": n.pinned, "created_at": n.created_at.isoformat(),
            "updated_at": n.updated_at.isoformat()}
