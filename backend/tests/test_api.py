import json

from tests.conftest import wait_for


def sse_events(resp):
    return [json.loads(l[6:]) for l in resp.text.splitlines() if l.startswith("data: ")]


def test_auth_required(app_client):
    app_client.cookies.clear()
    assert app_client.get("/api/dashboard").status_code == 401
    assert app_client.get("/api/questions").status_code == 401


def test_simple_signup(app_client):
    app_client.cookies.clear()
    assert app_client.post("/api/auth/signup", json={"email": "short@test.dev", "password": "abc", "name": "sam"}).status_code == 422
    r = app_client.post("/api/auth/signup", json={"email": "simple@test.dev", "password": "abcd", "name": "sam"})
    assert r.status_code == 200 and r.json()["name"] == "sam" and r.json()["onboarded"]
    app_client.cookies.clear()
    assert app_client.post("/api/auth/login", json={"email": "simple@test.dev", "password": "abcd"}).status_code == 200
    app_client.cookies.clear()
    # username login, case-insensitive; wrong password fails
    assert app_client.post("/api/auth/login", json={"login": "SAM", "password": "abcd"}).json()["email"] == "simple@test.dev"
    app_client.cookies.clear()
    assert app_client.post("/api/auth/login", json={"login": "sam", "password": "nope"}).status_code == 401
    assert app_client.post("/api/auth/login", json={"login": "Simple@Test.dev", "password": "abcd"}).status_code == 200
    app_client.cookies.clear()
    # usernames are unique and can't contain @
    assert app_client.post("/api/auth/signup", json={"email": "other@test.dev", "password": "abcd", "name": "Sam"}).status_code == 409
    assert app_client.post("/api/auth/signup", json={"email": "other@test.dev", "password": "abcd", "name": "a@b"}).status_code == 422
    app_client.cookies.clear()


def test_login_logout(client):
    me = client.get("/api/auth/me").json()
    client.post("/api/auth/logout")
    client.cookies.clear()
    assert client.post("/api/auth/login", json={"email": me["email"], "password": "wrong-pass"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": me["email"], "password": "password123"}).status_code == 200
    r = client.patch("/api/me", json={"target_role": "ml_engineer", "interview_date": "2027-01-15", "onboarded": True})
    assert r.json()["target_role"] == "ml_engineer" and r.json()["onboarded"]


def test_tutor_reply(client):
    th = client.post("/api/tutor/threads", json={"mode": "eli5"}).json()
    r = client.post(f"/api/tutor/threads/{th['id']}/messages", json={"content": "What is RAG?"}).json()
    assert r["reply"]["role"] == "model" and r["reply"]["content"] and r["user_message"]["content"] == "What is RAG?"
    full = client.get(f"/api/tutor/threads/{th['id']}").json()
    assert [m["role"] for m in full["messages"]] == ["user", "model"]
    assert full["title"] != "New chat"
    again = client.post(f"/api/tutor/threads/{th['id']}/regenerate").json()
    assert again["reply"]["id"] == r["reply"]["id"]
    assert client.post("/api/tutor/flashcards", json={"text": "x" * 20}).status_code in (404, 405)


def test_drill_and_question_bank(client):
    page = client.get("/api/questions?category=python&page_size=5").json()
    assert page["total"] == 98 and len(page["items"]) == 5
    qid = page["items"][0]["id"]
    assert client.post(f"/api/questions/{qid}/bookmark").json()["bookmarked"]
    assert client.get("/api/questions?bookmarked=true").json()["total"] == 1
    a = client.post("/api/attempts", json={"question_id": qid, "answer_text": "Use a decorator with functools.wraps "
                    "to preserve metadata; closures capture state; trade-offs include readability."}).json()
    done = wait_for(lambda: (r := client.get(f"/api/attempts/{a['id']}").json())["status"] == "done" and r)
    assert 0 <= done["score"] <= 100 and done["evaluation"]["dimensions"]
    q = client.get(f"/api/questions/{qid}").json()
    assert q["attempts"] == 1 and q["model_answer_md"] and q["history"]


def test_mock_interview_end_to_end(client):
    iv = client.post("/api/interviews", json={"count": 3, "source": "mixed"}).json()
    assert iv["question_count"] == 4 and iv["plan"][0]["text"].startswith("Tell me about yourself")
    main_topics = [p["topics"][0] for p in iv["plan"][1:] if p["topics"]]
    assert len(main_topics) == len(set(main_topics))  # one question per topic
    s = client.post(f"/api/interviews/{iv['id']}/start").json()
    assert s["status"] == "active" and s["current"]["index"] == 1
    long_answer = ("I designed a retrieval augmented generation system with hybrid search, re-ranking and evaluation "
                   "using golden datasets; we monitored latency and cost in production and reduced hallucinations. ") * 2
    turns = 0
    nxt = s["current"]
    saw_followup = False
    while nxt and turns < 14:
        r = client.post(f"/api/interviews/{iv['id']}/answer",
                        json={"answer_text": long_answer, "duration_s": 40.0, "skipped": turns == 2}).json()
        nxt = r["next"]
        saw_followup |= bool(nxt and nxt["kind"] == "followup")
        turns += 1
    assert saw_followup
    rep = wait_for(lambda: (r := client.get(f"/api/interviews/{iv['id']}").json())["status"] == "done" and r, 15)
    assert rep["report"]["overall"] >= 0 and rep["report"]["hire_signal"]
    assert rep["report"]["focus_areas"] and len(rep["attempts"]) == turns
    an = client.get("/api/analytics").json()
    assert an["totals"]["interviews"] == 1 and an["interviews"][0]["score"] is not None
    dash = client.get("/api/dashboard").json()
    assert dash["readiness"]["score"] >= 0 and dash["recent_interviews"]


def test_notes(client):
    n = client.post("/api/notes", json={"title": "LoRA", "content_md": "LoRA adds low-rank adapters. It trains far "
                                        "fewer parameters. Rank and alpha control capacity.", "tags": ["GenAI"]}).json()
    assert n["tags"] == ["genai"]
    assert client.get("/api/notes?q=adapters").json()["items"][0]["id"] == n["id"]
    assert client.post(f"/api/notes/{n['id']}/summarize").json()["summary_md"]
    assert client.get("/api/flashcards").status_code == 404


def test_ownership(client, app_client):
    n = client.post("/api/notes", json={"title": "mine"}).json()
    app_client.cookies.clear()
    app_client.post("/api/auth/signup", json={"email": "intruder@test.dev", "password": "password123"})
    assert app_client.get(f"/api/notes/{n['id']}").status_code == 404
    assert app_client.get("/api/audio/1_deadbeef").status_code == 404


def test_communication_lab(client):
    ex = client.get("/api/comm/exercises").json()
    assert {e["id"] for e in ex} >= {"intro", "explain", "star", "roleplay", "filler_free"}
    p = client.post("/api/comm/prompt", json={"exercise": "explain"}).json()
    assert p["text"] and p["tips"]
    talk = ("Um, so basically a language model predicts the next word. I think it's like autocomplete on your phone, "
            "but trained on a huge amount of text, so it learns patterns. Maybe the key point is it doesn't look things up.")
    a = client.post("/api/comm/attempts", json={"exercise": "explain", "prompt": p, "transcript": talk,
                                                 "duration_s": 30.0, "words": [{"w": "um", "start": 0, "end": 0.3},
                                                                               {"w": "so", "start": 3.0, "end": 3.2}]}).json()
    done = wait_for(lambda: (r := client.get(f"/api/comm/attempts/{a['id']}").json())["status"] == "done" and r)
    assert done["score"] is not None and len(done["evaluation"]["dimensions"]) == 7
    d = done["delivery"]
    assert d["hedge_count"] >= 2 and d["filler_count"] >= 2 and d["long_pauses"] == 1 and d["fillers_per_min"] > 0
    b = client.post("/api/comm/attempts", json={"exercise": "explain", "prompt": p, "transcript": talk.replace("Um, so basically ", ""),
                                                 "parent_id": a["id"]}).json()
    again = wait_for(lambda: (r := client.get(f"/api/comm/attempts/{b['id']}").json())["status"] == "done" and r)
    assert again["previous"]["id"] == a["id"]
    rp = client.post("/api/comm/prompt", json={"exercise": "roleplay"}).json()
    assert rp["persona"] and rp["opening"]
    r = client.post("/api/comm/roleplay/reply", json={"persona": rp["persona"], "turns": [
        {"role": "model", "text": rp["opening"]}, {"role": "user", "text": "Pretty good, thanks for asking!"}]}).json()
    assert r["reply"]
    st = client.get("/api/comm/stats").json()
    assert st["sessions"] == 2 and st["focus"] and st["dimensions"]
    assert client.get("/api/dashboard").json()["comm"]["sessions"] == 2
    assert len(ex) == 8 and any(e["id"] == "persuade" for e in ex)
    pp = client.post("/api/comm/prompt", json={"exercise": "persuade"}).json()
    assert pp["text"] and pp["exercise"] == "persuade"
    dly = client.get("/api/comm/daily").json()
    assert dly["exercise"] in {e["id"] for e in ex} and dly["prompt"]["text"] and dly["streak"] >= 1
    assert client.get("/api/comm/daily").json()["prompt"] == dly["prompt"]  # stable for the day
    phr = client.get("/api/comm/phrases").json()
    assert phr and phr[0]["better"]
    assert client.patch(f"/api/comm/phrases/{phr[0]['id']}", json={"learned": True}).json()["learned"]
    assert len(client.get("/api/comm/phrases?learned=false").json()) == len(phr) - 1


PROFILE = {
    "header": {"name": "Asha Rao", "headline": "ML Engineer", "email": "asha@example.test"},
    "summary": "ML engineer building retrieval systems.",
    "experience": [{"company": "Acme", "role": "ML Engineer", "start": "2022-01", "end": "",
                    "bullets": [{"text": "Built a RAG pipeline serving 2000 users"}, {"text": "Wrote evaluation scripts in Python"}]}],
    "projects": [{"name": "DocQA", "tech": "Python, FAISS", "bullets": [{"text": "Question answering over PDFs"}]},
                 {"name": "Chess bot", "bullets": [{"text": "Minimax engine"}]}],
    "skills": [{"group": "Core", "items": ["Python", "PyTorch", "FAISS"]}],
}


def test_resume_truthfulness_and_match():
    from app.services import resume as R
    data = R.normalize(PROFILE)
    e = data["experience"][0]
    b1, b2 = e["bullets"]
    out = R.TailorOut(
        summary="ML engineer focused on RAG and evaluation.",
        experience=[R.ExpTailor(id=e["id"], bullet_order=[b2["id"], b1["id"]], rewrites=[
            R.BulletEdit(id=b1["id"], text="Built a RAG pipeline serving 2000 users, cutting latency 40%"),  # invented 40
            R.BulletEdit(id=b2["id"], text="Designed LLM evaluation scripts in Python")])],
        project_order=[data["projects"][0]["id"]],
        skills=[R.SkillOrder(id=data["skills"][0]["id"], items=["FAISS", "Python", "Kubernetes", "PyTorch"])],
        missing_skills=["Docker"])
    new, rep = R.apply_tailoring(data, data, out, R.DEFAULT_MODES)
    ne = new["experience"][0]
    assert [b["id"] for b in ne["bullets"]] == [b2["id"], b1["id"]]
    assert ne["bullets"][1]["text"] == b1["text"] and rep["reverted_numbers"]  # invented number reverted
    assert ne["bullets"][0]["ai"] and ne["bullets"][0]["original"] == b2["text"]
    assert new["summary_ai"] and new["summary_original"] == PROFILE["summary"]
    assert "Kubernetes" not in new["skills"][0]["items"] and new["skills"][0]["items"][0] == "FAISS"
    assert {"Kubernetes", "Docker"} <= set(rep["missing_skills"])
    assert new["projects"][1]["hidden"] and not new["projects"][0].get("hidden")
    m = R.keyword_match(new, {"must_have": ["Python", "RAG", "Kubernetes"], "keywords": ["LLMs"], "nice_to_have": []})
    assert "Python" in m["matched"] and "LLMs" in m["matched"]
    assert any(x["term"] == "Kubernetes" and x["must"] for x in m["missing"]) and 0 < m["score"] < 100


def test_resume_flow_and_print_token(client, app_client):
    from app.routers.resume import make_print_token, read_print_token
    assert client.put("/api/resume/profile", json={"data": PROFILE}).status_code == 200
    r = client.post("/api/resume/resumes", json={"jd_text": "Senior ML Engineer at Globex. Must have Python, RAG, Kubernetes."}).json()
    assert r["analysis"] and r["match"]["score"] is not None and r["data"]["header"]["name"] == "Asha Rao"
    t = client.post(f"/api/resume/resumes/{r['id']}/tailor").json()
    assert "suggestions" in t and "score_before" in t["suggestions"] and "modes" not in t
    for tid in ("harvard", "clean", "compact", "elegant", "sidebar", "split", "banner", "monogram"):
        assert client.put(f"/api/resume/resumes/{r['id']}", json={"design": {"template": tid}}).json()["design"]["template"] == tid
    assert client.put(f"/api/resume/resumes/{r['id']}", json={"design": {"template": "executive"}}).json()["design"]["template"] == "banner"
    r2 = client.post("/api/resume/resumes", json={"name": "General", "design": {"template": "sidebar", "accent": "#0f766e"}}).json()
    assert r2["design"]["template"] == "sidebar" and r2["design"]["accent"] == "#0f766e"
    client.delete(f"/api/resume/resumes/{r2['id']}")
    upd = client.put(f"/api/resume/resumes/{r['id']}", json={"design": {"template": "nope", "accent": "red", "size": 40}}).json()
    assert upd["design"]["template"] == "clean" and upd["design"]["accent"].startswith("#") and upd["design"]["size"] == 12
    tok = client.post(f"/api/resume/resumes/{r['id']}/print-token").json()["token"]
    assert client.get(f"/api/resume/print/{r['id']}", params={"t": tok}).status_code == 200
    assert client.get(f"/api/resume/print/{r['id'] + 999}", params={"t": tok}).status_code == 403
    assert read_print_token(make_print_token(1, 5), 6) is None
    dup = client.post(f"/api/resume/resumes/{r['id']}/duplicate").json()
    assert dup["id"] != r["id"] and len(client.get("/api/resume/resumes").json()) == 2
    # another user can't see or touch it
    app_client.cookies.clear()
    app_client.post("/api/auth/signup", json={"email": "other-resume@example.test", "password": "password123"})
    assert app_client.get(f"/api/resume/resumes/{r['id']}").status_code == 404
    assert app_client.post(f"/api/resume/resumes/{r['id']}/print-token").status_code == 404


def test_prepared_questions(client):
    page = client.get("/api/questions?page_size=5").json()
    qid = page["items"][0]["id"]
    assert client.post(f"/api/questions/{qid}/prepared").json()["prepared"] is True
    todo = client.get("/api/questions?page_size=100&view=todo").json()
    assert qid not in [x["id"] for x in todo["items"]] and todo["stats"]["prepared"] >= 1
    prep = client.get("/api/questions?view=prepared").json()
    assert [x["id"] for x in prep["items"]] == [qid] and prep["items"][0]["prepared"]
    cat = page["items"][0]["category"]
    for _ in range(25):
        assert client.get(f"/api/questions/random?category={cat}").json()["id"] != qid
    assert client.post(f"/api/questions/{qid}/prepared", json={"prepared": False}).json()["prepared"] is False


def test_ensure_columns_adds_missing(tmp_path):
    from sqlalchemy import create_engine, inspect, text
    from app.db import Base, ensure_columns
    import app.models  # noqa: F401
    eng = create_engine(f"sqlite:///{tmp_path / 'old.db'}")
    with eng.begin() as c:
        Base.metadata.create_all(c)
        c.execute(text("ALTER TABLE user_questions DROP COLUMN prepared_at"))
        c.execute(text("ALTER TABLE user_questions DROP COLUMN prepared"))
        assert set(ensure_columns(c)) == {"user_questions.prepared", "user_questions.prepared_at"}
        assert "prepared" in {x["name"] for x in inspect(c).get_columns("user_questions")}
