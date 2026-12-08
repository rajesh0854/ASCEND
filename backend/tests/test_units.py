
from app.config import get_settings
from app.seed.loader import heuristic_qtype, parse_question_bank, parse_question_file
from app.services.delivery import compute_delivery
from app.services.evaluation import overall_score
from app.services.interview_engine import hire_signal
from app.services.llm.gemini import auto_pick


def test_question_bank_counts():
    d = get_settings().questions_dir
    counts = {f: len(parse_question_file(d / f, "x")) for f in [
        "questions_ai_ml_genai.md", "questions_scenario_based.md", "questions_python_coding.md",
        "questions_deployment_cloud_mlops.md", "questions_data_sql_other.md"]}
    assert list(counts.values()) == [426, 367, 98, 153, 115]
    assert len(parse_question_bank(d)) == 1159


def test_qtype_heuristics():
    assert heuristic_qtype("Live coding: Write a Python function to reverse a list", "python") == "coding"
    assert heuristic_qtype("Tell me about a time you had a conflict with a peer", "scenario") == "behavioral"
    assert heuristic_qtype("Walk through your RAG project architecture", "ai_ml_genai") == "experience"
    assert heuristic_qtype("What is the difference between L1 and L2 regularization?", "ai_ml_genai") == "conceptual"


def test_delivery_metrics():
    words = [{"w": w, "start": i * 0.4, "end": i * 0.4 + 0.3} for i, w in enumerate("um so basically you know".split())]
    words[-1] = {"w": "know", "start": 5.0, "end": 5.3}
    d = compute_delivery("Um so basically you know it works", 6.0, words)
    assert d["word_count"] == 7 and d["filler_count"] == 3
    assert d["longest_pause_s"] > 3 and d["spoken"]
    typed = compute_delivery("A typed answer", None)
    assert "wpm" not in typed and not typed["spoken"]


def test_scoring():
    ev = {"dimensions": [{"score": 5}] * 5, "covered_points": ["a", "b"], "missed_points": []}
    assert overall_score(ev, False, False) == 100
    ev = {"dimensions": [{"score": 1}] * 5, "covered_points": [], "missed_points": ["a"]}
    assert overall_score(ev, False, False) == 0
    assert overall_score(ev, True, False) == 0
    assert hire_signal(85) == "strong_hire" and hire_signal(30) == "no_hire"


def test_auto_pick_models():
    models = [{"name": n, "actions": ["generateContent"]} for n in
              ["gemini-2.5-flash", "gemini-3.5-pro", "gemini-3.5-flash", "gemini-3.5-flash-lite", "text-embedding-004",
               "gemini-3.5-flash-image"]]
    q, f = auto_pick(models)
    assert q == "gemini-3.5-pro" and f == "gemini-3.5-flash-lite"
    # newer flash beats an older pro; codenamed / special-purpose models are never auto-picked
    models = [{"name": n, "actions": ["generateContent"]} for n in
              ["gemini-2.5-pro", "gemini-3.8-flash", "gemini-4-neon", "gemini-3.1-flash-lite", "gemini-3-pro-image"]]
    assert auto_pick(models) == ("gemini-3.8-flash", "gemini-3.1-flash-lite")
