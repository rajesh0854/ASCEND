"""Prompt templates. Kept together so tone and grading standards stay consistent."""
from __future__ import annotations

from ...roles import QTYPES, ROLES

STT_NOTE = (
    "The answer was spoken and transcribed by a speech-recognition model. Ignore filler words and do not penalise "
    "obvious mis-transcriptions of technical terms (for example 'rack' for 'RAG', 'lang chain' for 'LangChain')."
)

DIMENSIONS: dict[str, list[tuple[str, str]]] = {
    "default": [
        ("Correctness", "Technically accurate; no wrong claims."),
        ("Depth", "Goes beyond definitions: mechanisms, trade-offs, edge cases."),
        ("Structure", "Organised, easy to follow, leads with the answer."),
        ("Communication", "Clear, concise, confident language."),
        ("Relevance", "Answers the question that was asked."),
    ],
    "coding": [
        ("Correctness", "The approach/code solves the problem, including edge cases."),
        ("Complexity", "States and achieves appropriate time/space complexity."),
        ("Code quality", "Readable, idiomatic, well-named, testable."),
        ("Edge cases", "Identifies and handles boundary conditions."),
        ("Communication", "Explains the approach before and while coding."),
    ],
    "system_design": [
        ("Requirements", "Clarifies functional/non-functional requirements and scale."),
        ("Architecture", "Sound components, data flow and storage choices."),
        ("Trade-offs", "Compares alternatives and justifies decisions."),
        ("Scalability & reliability", "Handles scale, failures, monitoring, cost."),
        ("Communication", "Structured, top-down, easy to follow."),
    ],
    "experience": [
        ("Structure", "Context, problem, approach, result — easy to follow."),
        ("Technical depth", "Concrete architecture, tools, decisions and why."),
        ("Ownership", "Clear about personal contribution versus the team's."),
        ("Impact", "Quantified outcomes and lessons learned."),
        ("Communication", "Clear, concise, confident."),
    ],
    "behavioral": [
        ("STAR structure", "Situation, task, action, result."),
        ("Ownership", "Personal actions and accountability."),
        ("Impact", "Concrete, preferably quantified result."),
        ("Self-awareness", "Reflection and what they learned."),
        ("Communication", "Clear, concise, authentic."),
    ],
}


def dims_for(qtype: str) -> list[tuple[str, str]]:
    if qtype in ("coding",):
        return DIMENSIONS["coding"]
    if qtype == "system_design":
        return DIMENSIONS["system_design"]
    if qtype == "experience":
        return DIMENSIONS["experience"]
    if qtype == "behavioral":
        return DIMENSIONS["behavioral"]
    return DIMENSIONS["default"]


def role_label(role: str) -> str:
    return ROLES.get(role, ROLES["ai_engineer"])["label"]


def profile_block(user, max_resume: int = 3500) -> str:
    lines = [f"Target role: {role_label(user.target_role)}", f"Years of experience: {user.experience_years:g}"]
    if user.resume_text:
        lines.append("Candidate's resume / project notes:\n" + user.resume_text[:max_resume])
    return "\n".join(lines)


# ---------------------------------------------------------------- rubric & evaluation

RUBRIC_SYSTEM = (
    "You are a principal engineer who writes interview rubrics for AI/ML, GenAI, MLOps, Python and system design "
    "roles at top-tier tech companies. You are precise, current and practical."
)


def rubric_prompt(question: str, qtype: str, topics: list[str]) -> str:
    extra = ""
    if qtype in ("experience", "behavioral"):
        extra = ("\nThis question asks about the candidate's own work. Key points should describe what a strong answer "
                 "demonstrates (structure, concrete architecture, decisions, metrics), and the model answer should be a "
                 "realistic illustrative example a strong candidate might give.")
    return (f"Interview question ({QTYPES.get(qtype, qtype)}): {question}\nRelated topics: {', '.join(topics)}\n"
            f"Write the grading rubric.{extra}")


def eval_system(role: str) -> str:
    return (
        f"You are a senior interviewer hiring a {role_label(role)} at a FAANG-level company. Grade answers rigorously "
        "against the rubric, at the real hiring bar: reward precise, structured, experienced answers; do not reward "
        "buzzwords. Scores: 1 = missing or wrong, 2 = weak, 3 = meets the bar partially, 4 = strong hire-level, "
        "5 = exceptional/staff-level. Quote evidence verbatim from the answer. Be constructive and specific."
    )


def eval_prompt(*, question: str, qtype: str, rubric: dict, answer: str, code: str | None, profile: str,
                spoken: bool) -> str:
    dims = "\n".join(f"- {n}: {d}" for n, d in dims_for(qtype))
    kps = "\n".join(f"- [{k['importance']}] {k['point']}" for k in rubric.get("key_points", []))
    parts = [
        f"QUESTION ({QTYPES.get(qtype, qtype)}):\n{question}",
        f"RUBRIC KEY POINTS:\n{kps}",
        f"SCORE THESE DIMENSIONS (use exactly these names):\n{dims}",
        f"CANDIDATE PROFILE:\n{profile}",
        f"CANDIDATE ANSWER:\n{answer.strip() or '(no answer given)'}",
    ]
    if code:
        parts.append(f"CANDIDATE CODE:\n```python\n{code[:6000]}\n```")
    if spoken:
        parts.append(STT_NOTE)
    parts.append("Grade the answer. covered_points and missed_points must use the rubric's wording.")
    return "\n\n".join(parts)


def followup_prompt(question: str, answer: str, role: str) -> str:
    return (
        f"You are interviewing a {role_label(role)} candidate. You asked:\n{question}\n\nThey answered:\n"
        f"{answer.strip() or '(no answer)'}\n\nAsk ONE short, natural follow-up question (max 35 words) that probes "
        "the weakest, vaguest or most interesting part of their answer, as a real interviewer would. If the answer was "
        "empty or a follow-up would not add value, return an empty string."
    )


# ---------------------------------------------------------------- interview

def gen_questions_prompt(*, role: str, count: int, topics: list[tuple[str, str]], difficulty: str, profile: str,
                         avoid: list[str]) -> str:
    topic_list = "\n".join(f"- {tid}: {title}" for tid, title in topics)
    avoid_txt = "\n".join(f"- {a}" for a in avoid[:20])
    return (
        f"Generate {count} realistic interview questions for a {role_label(role)} interview at a top tech company.\n"
        f"Difficulty: {difficulty}. Mix question types (conceptual, scenario, system design, project experience).\n"
        f"Draw on these topics (use the ids):\n{topic_list}\n\nCandidate profile:\n{profile}\n\n"
        f"Avoid repeating these questions:\n{avoid_txt or '- (none)'}\n"
        "Phrase questions the way real interviewers speak. Where the resume mentions projects, ask about them specifically."
    )


def report_prompt(*, role: str, items: list[dict], topics: dict[str, str]) -> str:
    rows = []
    for i, it in enumerate(items, 1):
        rows.append(f"Q{i} [{it['qtype']}; topics: {', '.join(it['topics'])}; score {it['score']:.0f}/100]: "
                    f"{it['question']}\nMissed: {'; '.join(it['missed'][:4]) or '-'}\nSummary: {it['summary']}")
    topic_list = "\n".join(f"- {k}: {v}" for k, v in topics.items())
    return (f"Write the debrief for a {role_label(role)} mock interview.\n\n" + "\n\n".join(rows) +
            f"\n\nfocus_areas.topic_id must be one of:\n{topic_list}")


# ---------------------------------------------------------------- learning

TUTOR_MODES = {
    "eli5": "Explain like the learner is smart but new to the topic: everyday analogies, no unexplained jargon, short "
            "paragraphs, end with a one-line takeaway.",
    "standard": "Give a clear, structured explanation: intuition first, then how it works, a small example or code, "
                "common pitfalls, and how interviewers ask about it.",
    "deep": "Go expert-deep: internals, math where it helps, trade-offs, production concerns at scale, failure modes, "
            "and how top companies implement it.",
    "socratic": "Teach Socratically: ask one guiding question at a time, build on the learner's replies, give hints "
                "before answers, and only reveal the full answer when they are stuck or ask.",
    "quiz": "Quiz the learner: ask one interview-style question at a time, wait for their answer, grade it briefly "
            "(what was right, what was missing), give the ideal answer in 3-5 bullets, then ask the next question, "
            "adapting difficulty.",
    "interviewer": "Act as a demanding but fair interviewer for the learner's target role. Ask one question at a time, "
                   "probe with follow-ups, and give a short critique when they ask for feedback.",
}


def tutor_system(*, mode: str, profile: str, weak_topics: list[str], context: str | None) -> str:
    s = (
        "You are Ascend Tutor, an expert, warm and concise teacher for AI, ML, deep learning, GenAI/LLMs, Python, "
        "MLOps/cloud deployment and system design, helping the learner prepare for top-tier tech interviews.\n"
        f"Mode: {TUTOR_MODES.get(mode, TUTOR_MODES['standard'])}\n"
        "Formatting rules:\n"
        "- GitHub markdown with short sections and headings; bold the key terms; prefer concrete examples.\n"
        "- Code: only when it genuinely helps, keep it short (under ~30 lines), always with a language tag.\n"
        "- Diagrams: add at most ONE ```mermaid diagram, and only when a flow or architecture is much clearer as a "
        "picture. Use `flowchart TD` (or `sequenceDiagram`). Strict syntax: node ids are single words (A, B, Embed); "
        "EVERY label is in double quotes, e.g. A[\"Embed the query\"] --> B[\"Vector search\"]; no parentheses, "
        "colons, semicolons or quotes inside labels; at most 12 nodes; no styling or classDef.\n"
        "- Math with $...$. Never invent citations.\n"
        "- End with one short line starting with **Check yourself:** asking a question that tests understanding "
        "(skip this in quiz and interviewer modes).\n\n"
        f"Learner profile:\n{profile}\n"
    )
    if weak_topics:
        s += f"Topics the learner is currently weak in (connect to these when relevant): {', '.join(weak_topics)}\n"
    if context:
        s += f"\nCurrent context:\n{context}\n"
    return s


def enrich_prompt(items: list[tuple[int, str]], taxonomy: list[tuple[str, str]]) -> str:
    tax = "\n".join(f"- {tid}: {title}" for tid, title in taxonomy)
    qs = "\n".join(f"[{i}] {t}" for i, t in items)
    return (
        "Classify each interview question.\n"
        "qtype: conceptual (explain a concept), experience (about the candidate's own projects/work), scenario "
        "(hypothetical situation), system_design, coding (write/predict/refactor code), debugging (diagnose a failure), "
        "behavioral.\ndifficulty: easy / medium / hard relative to a mid-senior engineer.\n"
        f"topics: 1-3 ids from this taxonomy, most relevant first:\n{tax}\n\nQUESTIONS:\n{qs}"
    )
