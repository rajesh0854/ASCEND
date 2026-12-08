"""Communication lab: exercises, AI prompts, role-play replies and communication grading."""
from __future__ import annotations

import logging
import random
from typing import Literal

from pydantic import BaseModel, Field
from sqlalchemy import select

from ..db import SessionLocal
from ..models import CommAttempt, CommPhrase, User
from .activity import log_activity
from .delivery import compute_delivery
from .llm import prompts as P
from .llm.provider import ChatTurn, LLMError
from .llm.registry import llm

log = logging.getLogger(__name__)

# ---------------------------------------------------------------- exercises

EXERCISES: dict[str, dict] = {
    "intro": {"title": "Self-introduction", "blurb": "A tight 60–90 second story of who you are and why you fit.",
              "target_s": 90, "prep_s": 0, "skill": "Story & structure"},
    "explain": {"title": "Explain it simply", "blurb": "Explain a technical idea to someone outside your field.",
                "target_s": 90, "prep_s": 15, "skill": "Clarity"},
    "impromptu": {"title": "Impromptu speaking", "blurb": "A surprise topic, 20 seconds to think, 60 seconds to talk.",
                  "target_s": 60, "prep_s": 20, "skill": "Fluency"},
    "star": {"title": "STAR story", "blurb": "Answer a behavioural question with Situation, Task, Action, Result.",
             "target_s": 120, "prep_s": 30, "skill": "Structure"},
    "scenario": {"title": "Workplace scenario", "blurb": "Push back, disagree, or deliver bad news, professionally.",
                 "target_s": 90, "prep_s": 15, "skill": "Tone & diplomacy"},
    "roleplay": {"title": "Role-play conversation", "blurb": "A short spoken back-and-forth with an AI character.",
                 "target_s": 45, "prep_s": 0, "skill": "Listening & rapport", "turns": 4},
    "filler_free": {"title": "Filler-free challenge", "blurb": "Talk for 60 seconds with a live filler counter.",
                    "target_s": 60, "prep_s": 10, "skill": "Confidence"},
    "persuade": {"title": "Persuade", "blurb": "Pitch an idea or win over a sceptical stakeholder in 90 seconds.",
                 "target_s": 90, "prep_s": 20, "skill": "Persuasion"},
}

DIMENSIONS = ["clarity", "structure", "conciseness", "confidence", "language", "engagement", "relevance"]
DIM_LABEL = {"clarity": "Clarity", "structure": "Structure", "conciseness": "Conciseness", "confidence": "Confidence",
             "language": "Grammar & vocabulary", "engagement": "Tone & engagement", "relevance": "Relevance"}
FOCUS_EXERCISE = {"clarity": "explain", "structure": "star", "conciseness": "impromptu", "confidence": "filler_free",
                  "language": "scenario", "engagement": "roleplay", "relevance": "scenario"}

# Offline prompt banks (also used as inspiration so the AI varies prompts).
BANK = {
    "intro": [("Introduce yourself to a hiring manager for a {role} role.", "Hiring manager, first 2 minutes of the call")],
    "explain": [("How a large language model generates text", "A product manager with no ML background"),
                ("What an API is", "A non-technical friend"),
                ("Why model latency matters in production", "Your company's CEO"),
                ("What retrieval-augmented generation (RAG) is", "A new graduate joining your team"),
                ("How containers differ from virtual machines", "A sales colleague")],
    "impromptu": [("The best piece of advice you've ever received",), ("Should every engineer learn to write well?",),
                  ("A technology you think is overrated",), ("What makes a great team meeting",),
                  ("Remote work or office: which makes you more productive?",)],
    "star": [("Tell me about a time you disagreed with a teammate and how you resolved it.",),
             ("Describe a project that failed. What did you learn?",),
             ("Tell me about a time you had to deliver under a tight deadline.",),
             ("Give an example of when you influenced a decision without authority.",)],
    "scenario": [("Your manager asks you to ship a feature by Friday, but you believe it needs two more weeks of testing. Respond to them.",),
                 ("A production outage affected customers for 40 minutes. Explain what happened to non-technical stakeholders.",),
                 ("A stakeholder keeps changing requirements mid-sprint. Raise this with them constructively.",),
                 ("You disagree with a senior engineer's design in a review. Share your concern.",)],
    "roleplay": [("Hiring manager making small talk at the start of an interview", "Hi! Thanks for making the time today. How has your week been so far?"),
                 ("A product manager who wants a feature faster than you think is safe", "I need this feature live by next Tuesday. Can your team make that happen?"),
                 ("A client unhappy about a delayed delivery", "Honestly, I'm frustrated. We were promised this two weeks ago. What's going on?")],
    "persuade": [("Convince your manager to give the team one day per sprint to pay down technical debt.",),
                 ("Pitch adopting an LLM evaluation pipeline before the next model release to a sceptical product lead.",),
                 ("Persuade your team to move from weekly to daily deployments.",),
                 ("Convince a hiring panel why they should pick you over a more senior candidate.",),
                 ("Persuade a client to run a two-week pilot before committing to a full rollout.",)],
    "filler_free": [("Describe your ideal workday from start to finish.",), ("Explain how you would plan a trip to a new city.",),
                    ("Talk about a skill you learned recently and how you learned it.",)],
}


class CommPrompt(BaseModel):
    title: str = Field(description="Short heading, 2-6 words.")
    text: str = Field(description="The task or question shown and spoken to the learner.")
    audience: str = Field(default="", description="Who they are speaking to, if relevant; '' otherwise.")
    persona: str = Field(default="", description="Role-play only: who the AI plays; '' otherwise.")
    opening: str = Field(default="", description="Role-play only: the AI character's first line; '' otherwise.")
    tips: list[str] = Field(default_factory=list, description="2-3 short, concrete tips for this task.")


TIPS = {
    "intro": ["Present → past → future: what you do now, how you got here, why this role.", "One proof point with a number.", "Finish with why you want this role."],
    "explain": ["Start with why it matters to them.", "Use one everyday analogy.", "Avoid jargon or define it in plain words."],
    "impromptu": ["Lead with your point in one sentence.", "Give a reason and an example.", "Repeat your point to close (PREP)."],
    "star": ["Keep Situation and Task short (20%).", "Spend most time on your Actions: say 'I', not 'we'.", "End with a measurable Result."],
    "scenario": ["Acknowledge their goal first.", "State the risk plainly, with facts.", "Offer options, then recommend one."],
    "roleplay": ["Listen and refer back to what they said.", "Ask one good question.", "Keep each reply under 30 seconds."],
    "persuade": ["Open with the ask in one sentence.", "Give two reasons tied to what THEY care about, with evidence.", "Name the obvious objection and answer it, then restate the ask."],
    "filler_free": ["Pause silently instead of saying 'um'.", "Slow down slightly; fillers come from rushing.", "Know your next sentence before you start it."],
}


def mock_prompt(exercise: str, role_label: str) -> CommPrompt:
    item = random.choice(BANK[exercise])
    if exercise == "intro":
        return CommPrompt(title="Tell me about yourself", text=item[0].format(role=role_label), audience=item[1], tips=TIPS[exercise])
    if exercise == "explain":
        return CommPrompt(title=f"Explain: {item[0]}", text=f"Explain {item[0].lower()} to {item[1].lower()}.",
                          audience=item[1], tips=TIPS[exercise])
    if exercise == "roleplay":
        return CommPrompt(title="Role-play", text=f"You're talking with {item[0].lower()}. Respond naturally.",
                          persona=item[0], opening=item[1], tips=TIPS[exercise])
    titles = {"impromptu": "Impromptu topic", "star": "Behavioural question", "scenario": "Workplace scenario",
              "filler_free": "Speak without fillers", "persuade": "Make your case"}
    return CommPrompt(title=titles[exercise], text=item[0], tips=TIPS[exercise])


def prompt_request(exercise: str, profile: str, avoid: list[str]) -> str:
    ex = EXERCISES[exercise]
    guide = {
        "intro": "Ask the learner to introduce themselves for their target role (a 'tell me about yourself'). Audience: a hiring manager.",
        "explain": "Pick ONE technical concept from the learner's field (AI/ML/software) and ONE non-expert audience (e.g. PM, CEO, new grad, non-technical friend). The text asks them to explain it to that audience.",
        "impromptu": "Give an everyday or light opinion topic anyone can talk about for 60 seconds. Not technical.",
        "star": "Ask one behavioural interview question that calls for a STAR story.",
        "scenario": "Describe a realistic workplace situation in 1-2 sentences (pushing back, disagreeing, explaining an incident, clarifying requirements, giving feedback) and ask the learner to respond as if speaking to the person.",
        "roleplay": "Set up a short spoken role-play: persona = who the AI plays (hiring manager small talk, demanding stakeholder, unhappy client, curious recruiter); opening = the character's natural first line, ending with a question.",
        "filler_free": "Give a simple, concrete topic that is easy to talk about for 60 seconds without preparation.",
        "persuade": "Describe in 1-2 sentences a realistic workplace proposal the learner must pitch (to a manager, product lead, client or panel) and who is sceptical. The text asks them to make the case out loud.",
    }[exercise]
    avoid_s = "\n".join(f"- {a}" for a in avoid[:8]) or "(none)"
    return (f"Create one prompt for a communication-skills exercise: {ex['title']} (about {ex['target_s']} seconds of speaking).\n"
            f"{guide}\nUse plain, natural English. Provide 2-3 short practical tips.\n\nLEARNER\n{profile}\n\n"
            f"Do not repeat or closely resemble these recent prompts:\n{avoid_s}")


def roleplay_system(persona: str) -> str:
    return (f"You are role-playing as: {persona}. Stay in character. Speak naturally, like a real person on a call: "
            "1-3 short sentences, no lists, no stage directions. React to what the learner actually said, and usually "
            "end with a question or a natural prompt to keep the conversation going.")


def mock_reply(turns: list[dict]) -> str:
    return random.choice(["That makes sense. Can you tell me a bit more about that?",
                          "Okay, I hear you. What would you suggest we do?",
                          "Interesting. How did that work out in the end?"])


# ---------------------------------------------------------------- evaluation


class CommDimension(BaseModel):
    name: Literal["clarity", "structure", "conciseness", "confidence", "language", "engagement", "relevance"]
    score: int = Field(ge=1, le=5)
    comment: str = Field(description="One specific sentence about this response.")


class SayInstead(BaseModel):
    issue: str = Field(description="What to improve, specific to this response.")
    instead: str = Field(description="A concrete 'say this instead' example sentence in the learner's voice.")


class GrammarFix(BaseModel):
    said: str = Field(description="Exact words from the transcript.")
    better: str = Field(description="Corrected, natural version.")


class StructurePart(BaseModel):
    part: str = Field(description="e.g. Situation, Task, Action, Result, or Point, Reason, Example, Point.")
    present: bool
    note: str = Field(default="", description="Very short note.")


class CommEvalOut(BaseModel):
    summary: str = Field(description="Two sentences: overall impression and the single biggest lever.")
    dimensions: list[CommDimension]
    strengths: list[str] = Field(description="2-3 specific things that worked.")
    improvements: list[SayInstead] = Field(description="2-4 improvements, each with a say-this-instead example.")
    grammar: list[GrammarFix] = Field(default_factory=list, description="Up to 5 real grammar or word-choice errors. Empty if none.")
    structure: list[StructurePart] = Field(default_factory=list, description="STAR parts for STAR stories, PREP parts otherwise.")
    polished_md: str = Field(description="A polished version of the learner's response, in their voice, same facts, spoken style.")
    next_tip: str = Field(description="One tip to focus on in the next attempt.")


EVAL_SYSTEM = (
    "You are an expert communication coach who trains engineers for interviews and workplace conversations. "
    "You give honest, specific, encouraging feedback grounded in exactly what the person said. Scores: 1 = poor, "
    "2 = below expectations, 3 = acceptable, 4 = strong, 5 = exceptional. Be calibrated: most decent answers are 3."
)


def eval_prompt(a: CommAttempt, profile: str) -> str:
    ex = EXERCISES.get(a.exercise, EXERCISES["impromptu"])
    p = a.prompt or {}
    d = a.delivery or {}
    if a.turns:
        convo = "\n".join(f"{'LEARNER' if t['role'] == 'user' else 'CHARACTER'}: {t['text']}" for t in a.turns)
        body = f"CONVERSATION (persona: {p.get('persona', '')})\n{convo}"
    else:
        body = f"LEARNER'S RESPONSE (transcript)\n{a.transcript}"
    metrics = []
    if d.get("spoken"):
        metrics.append(f"speaking time {d.get('duration_s')}s (target about {ex['target_s']}s), pace {d.get('wpm')} wpm")
        metrics.append(f"{d.get('fillers_per_min', 0)} fillers/min ({', '.join(f['word'] for f in d.get('top_fillers', [])) or 'none'})")
        metrics.append(f"{d.get('long_pauses', 0)} pauses over 2s")
    metrics.append(f"hedges: {d.get('hedge_count', 0)} ({', '.join(h['word'] for h in d.get('top_hedges', [])) or 'none'})")
    metrics.append(f"average sentence length {d.get('avg_sentence_words')} words")
    structure = ("Check STAR: Situation, Task, Action, Result, and whether time is balanced toward Action and Result."
                 if a.exercise == "star" else
                 "Check persuasion: Ask (clear request up front), Reasons (tied to the listener's goals), Evidence, "
                 "Objection (anticipated and answered), Close (restated ask / next step)."
                 if a.exercise == "persuade" else "Check PREP: Point, Reason, Example, Point (restated)."
                 if a.exercise in ("impromptu", "filler_free", "scenario") else
                 "Leave structure empty unless a clear framework applies.")
    return (
        f"EXERCISE: {ex['title']}: {ex['blurb']}\nTASK GIVEN: {p.get('text', '')}\n"
        + (f"AUDIENCE: {p['audience']}\n" if p.get("audience") else "")
        + f"\nLEARNER PROFILE\n{profile}\n\n{body}\n\nMEASURED DELIVERY (computed, trust these numbers)\n- "
        + "\n- ".join(metrics)
        + "\n\nGrade all seven dimensions (clarity, structure, conciseness, confidence, language, engagement, relevance). "
          "Confidence considers hedging and filler words. The transcript comes from speech recognition: ignore missing "
          "punctuation and obvious mis-hearings; never count them as grammar errors. Grammar fixes must quote the "
          f"transcript exactly. {structure} The polished version must keep the learner's own facts (invent nothing), "
          "sound natural when spoken, and fit the target time."
    )


def mock_eval(a: CommAttempt) -> CommEvalOut:
    d = a.delivery or {}
    words = d.get("word_count", 0)
    base = 2 if words < 40 else 3 if words < 160 else 4
    conf = max(1, min(5, base - (1 if d.get("filler_count", 0) + d.get("hedge_count", 0) > 4 else 0)))
    dims = [CommDimension(name=n, score=conf if n == "confidence" else base, comment="Offline estimate from length and fillers.")
            for n in DIMENSIONS]
    return CommEvalOut(
        summary="Offline estimate. Connect Gemini for detailed coaching on what you said.",
        dimensions=dims, strengths=["You completed the exercise."] if words else [],
        improvements=[SayInstead(issue="Lead with your main point.", instead="My answer in one line is…, and here's why.")],
        grammar=[], structure=[], polished_md=a.transcript[:1200], next_tip="Pause instead of using filler words.",
    )


def comm_score(ev: dict, delivery: dict) -> float:
    dims = ev.get("dimensions") or []
    pct = ((sum(x["score"] for x in dims) / len(dims)) - 1) / 4 * 100 if dims else 0
    if not delivery.get("spoken"):
        return round(pct, 1)
    deliv = 100.0
    wpm = delivery.get("wpm", 140)
    if wpm < 110 or wpm > 175:
        deliv -= min(40, abs(wpm - (110 if wpm < 110 else 175)) * 1.2)
    deliv -= min(40, delivery.get("fillers_per_min", 0) * 6)
    deliv -= min(20, delivery.get("long_pauses", 0) * 4)
    return round(0.85 * pct + 0.15 * max(0.0, deliv), 1)


async def evaluate_comm(attempt_id: int) -> None:
    async with SessionLocal() as db:
        a = await db.get(CommAttempt, attempt_id)
        if not a or a.status == "done":
            return
        user = await db.get(User, a.user_id)
        spoken = a.duration_s if (a.audio_id or a.words) else None
        a.delivery = compute_delivery(a.transcript, spoken, a.words)
        try:
            if not a.transcript.strip():
                raise LLMError("Nothing was said. Try again and speak for a bit longer.")
            ev = await llm().structured(eval_prompt(a, P.profile_block(user, 1200)), CommEvalOut, system=EVAL_SYSTEM,
                                        tier="quality", temperature=0.2, mock=lambda: mock_eval(a))
            a.evaluation = ev.model_dump()
            a.score = comm_score(a.evaluation, a.delivery)
            a.status, a.error = "done", None
            add_phrases(db, a)
            log_activity(db, a.user_id, "comm", EXERCISES.get(a.exercise, {}).get("title", a.exercise))
        except LLMError as e:
            a.status, a.error = "error", str(e)
            log.warning("comm evaluation %s failed: %s", a.id, e)
        await db.commit()


def add_phrases(db, a: CommAttempt) -> None:
    """Grow the learner's phrasebook from this session's 'say instead' and grammar fixes."""
    ev = a.evaluation or {}
    for g in ev.get("grammar", [])[:5]:
        if g.get("said") and g.get("better") and g["said"].strip().lower() != g["better"].strip().lower():
            db.add(CommPhrase(user_id=a.user_id, attempt_id=a.id, kind="grammar", said=g["said"][:500], better=g["better"][:500]))
    for s in ev.get("improvements", [])[:4]:
        if s.get("instead"):
            db.add(CommPhrase(user_id=a.user_id, attempt_id=a.id, kind="rephrase", said=s.get("issue", "")[:500],
                              better=s["instead"][:500]))


DAILY_EXERCISES = ["explain", "impromptu", "star", "scenario", "persuade", "filler_free", "intro"]


def daily_prompt(user_id: int, day_ordinal: int, role_label: str) -> tuple[str, CommPrompt]:
    """One deterministic challenge per user per day, drawn from the offline banks (no LLM call)."""
    rng = random.Random(day_ordinal * 7919 + user_id)
    ex = DAILY_EXERCISES[(day_ordinal + user_id) % len(DAILY_EXERCISES)]
    state = random.getstate()
    random.seed(rng.random())
    try:
        p = mock_prompt(ex, role_label)
    finally:
        random.setstate(state)
    return ex, p


async def resume_pending_comm() -> None:
    from .background import spawn
    async with SessionLocal() as db:
        ids = (await db.scalars(select(CommAttempt.id).where(CommAttempt.status == "pending"))).all()
    for i in ids:
        spawn(lambda i=i: evaluate_comm(i), f"comm-{i}")


async def roleplay_reply(persona: str, turns: list[dict]) -> str:
    chat = [ChatTurn(role="user" if t["role"] == "user" else "model", text=t["text"]) for t in turns if t.get("text")]
    # Gemini expects the conversation to start with a user turn.
    if chat and chat[0].role == "model":
        chat.insert(0, ChatTurn(role="user", text="(The call starts.)"))
    return (await llm().text(
        "\n".join(f"{'ME' if c.role == 'user' else 'YOU'}: {c.text}" for c in chat) + "\nYOU:",
        system=roleplay_system(persona), tier="fast", temperature=0.8, mock=lambda: mock_reply(turns))).strip()
