"""Offline fallbacks for every LLM task, so the app is fully usable without an API key.

They are deliberately simple but grounded in real data (topic summaries, keywords, the user's own answer)."""
from __future__ import annotations

import random
import re


from .llm import schemas as S
from .llm.prompts import dims_for

_TOK = re.compile(r"[a-z0-9]+")
STOP = set("the a an and or of to in for on with is are be by as at it this that how what why when your you do does "
           "did from into which would can could should their them they we our i my me".split())


def _tokens(s: str) -> set[str]:
    return {t for t in _TOK.findall(s.lower()) if t not in STOP and len(t) > 2}


def rubric(question: str, topic_titles: list[str], keywords: list[str]) -> S.RubricOut:
    kws = [k for k in keywords if len(k) > 2][:6]
    core = [f"Explains {k} accurately and when it applies" for k in kws[:3]] or ["Gives an accurate, direct answer"]
    pts = [S.KeyPoint(point=p, importance="core") for p in core]
    pts += [
        S.KeyPoint(point="Discusses trade-offs or alternatives", importance="core"),
        S.KeyPoint(point="Grounds the answer in a concrete example or production experience", importance="core"),
        S.KeyPoint(point="Mentions failure modes, monitoring or evaluation", importance="bonus"),
    ]
    topic = topic_titles[0] if topic_titles else "this topic"
    md = (f"*(Offline demo answer — connect Gemini for a real model answer.)*\n\n**Short answer:** start with a one-line "
          f"definition relevant to {topic}.\n\n**Then:**\n" + "\n".join(f"- {p.point}" for p in pts) +
          "\n\n**Close** with how you would measure success in production.")
    return S.RubricOut(key_points=pts, model_answer_md=md,
                       common_mistakes=["Listing buzzwords without explaining mechanisms", "No concrete example or metric"])


def evaluation(question: str, qtype: str, rubric_d: dict, answer: str) -> S.EvaluationOut:
    a_tok = _tokens(answer)
    q_tok = _tokens(question)
    words = len(answer.split())
    covered, missed = [], []
    for kp in rubric_d.get("key_points", []):
        kt = _tokens(kp["point"])
        (covered if kt and len(kt & a_tok) / len(kt) >= 0.34 else missed).append(kp["point"])
    rel = len(a_tok & q_tok) / max(1, len(q_tok))
    length = min(1.0, words / 160)
    base = 1 + 4 * (0.45 * length + 0.35 * min(1.0, rel * 2) + 0.2 * (len(covered) / max(1, len(covered) + len(missed))))
    rng = random.Random(hash(answer) & 0xFFFF)
    dims = []
    for name, _ in dims_for(qtype):
        s = int(round(max(1, min(5, base + rng.uniform(-0.6, 0.6)))))
        quote = " ".join(answer.split()[:14])
        dims.append(S.DimensionScore(name=name, score=s, evidence=quote if words else "",
                                     comment="Offline heuristic score based on length, relevance and key-point overlap."))
    return S.EvaluationOut(
        dimensions=dims, covered_points=covered, missed_points=missed,
        strengths=["You addressed the question directly."] if rel > 0.2 else ["You attempted the question."],
        improvements=["Add a concrete production example with numbers.", "State trade-offs explicitly."],
        improved_answer_md=("*(Offline demo — connect Gemini for a personalised rewrite.)*\n\n" + answer[:600]),
        summary=f"Heuristic evaluation: {len(covered)} of {len(covered) + len(missed)} key points detected.",
    )


def followup(answer: str) -> S.FollowupOut:
    if len(answer.split()) < 8:
        return S.FollowupOut(followup="")
    return S.FollowupOut(followup="Can you go one level deeper — what trade-offs did you consider, and how would you "
                                  "know in production that it is working?")


def report(items: list[dict], weak_ids: list[str]) -> S.InterviewReportOut:
    best = max(items, key=lambda i: i["score"]) if items else None
    return S.InterviewReportOut(
        summary="Offline debrief: scores are heuristic. Connect Gemini for a detailed, evidence-based debrief.",
        strengths=[f"Strongest answer: \"{best['question'][:80]}\"" if best else "You completed the interview."],
        focus_areas=[S.FocusArea(topic_id=t, why="Lowest scores in this interview.") for t in weak_ids[:3]],
        next_steps=["Review the model answers for your lowest-scoring questions.", "Drill your weakest topic today.",
                    "Retake a focused mock interview in 3 days."],
    )


def generated_questions(topics: list[tuple[str, str]], count: int) -> S.GeneratedQuestionsOut:
    out = []
    for i in range(count):
        tid, title = topics[i % len(topics)]
        out.append(S.GeneratedQuestion(text=f"Explain {title} and describe how you would apply it in a production system.",
                                       qtype="conceptual", difficulty="medium", topics=[tid]))
    return S.GeneratedQuestionsOut(questions=out)
