# Ascend — AI interview prep for you and your friends

- **Mock interviews**: starts with "Tell me about yourself", then random questions from your bank
  (or AI-written, or mixed), with spoken questions, adaptive follow-ups, camera self-view, answers
  transcribed **on this machine** and rubric-based AI grading.
- **Question bank**: random question → record or type → what was good, what to improve, what you missed.
  Mark questions **prepared** and they move out of your "To prepare" list, so new ones stay on top.
- **AI Tutor**: recommends what to study from your interview and question results, and teaches it.
  Answers arrive whole (no flicker), with diagrams and collapsible code.
- **Communication lab**: eight speaking exercises (self-introduction, explain simply, impromptu, STAR,
  workplace scenarios, spoken role-play, filler-free, persuade) with coaching on clarity, structure,
  confidence and fillers, plus a daily challenge, a phrasebook of your corrections, and listen-and-shadow.
- **Resume builder**: your details once, a tailored resume per job in three steps, eight professional
  templates and one-click PDF export.
- **Notes** (Markdown editor with line numbers, themes, split preview and checklists) and **Analytics**.

## Quick start

```bash
scripts/setup.sh          # one time: Python venv + deps (CPU PyTorch), npm install, creates backend/.env
```

Add your Gemini key to `backend/.env`:

```
GEMINI_API_KEY=your-key-here
```

Then run it on your Wi-Fi so friends on the same network can use it:

```bash
scripts/ascend.sh start      # backend https://<wifi-ip>:8002, app https://<wifi-ip>:8003
scripts/ascend.sh status     # running? responding? which address?
scripts/ascend.sh restart    # after pulling changes or when your Wi-Fi IP changes
scripts/ascend.sh stop
scripts/ascend.sh logs backend   # or: logs frontend
```

Everyone opens **https://<wifi-ip>:8003** and creates an account. `start` rebuilds the frontend
when its source changed, makes a certificate for the current Wi-Fi IP, and keeps logs in
`backend/data/logs/`. Different ports: `BACKEND_PORT=9002 FRONTEND_PORT=9003 scripts/ascend.sh start`.

Or, the older one-port options:

```bash
scripts/start.sh          # HTTPS on your Wi-Fi: https://<this-PC's-IP>:8000 (see below)
scripts/start.sh --local  # plain http://localhost:8000, this machine only
scripts/dev.sh            # development: API on :8000 (auto-reload) + Vite on http://localhost:5173
```

Open the app and create an account (email, username and a password of at least 4 characters). You can sign in with either your email or your username. Pick the Gemini models in
**Settings → Advanced** (the app auto-selects sensible ones if you don't). Then run
**Settings → Advanced → Question tagging** once (about 60 Gemini calls) to classify all 1,159 questions by
type, difficulty and topic. Until you do, a keyword heuristic handles that.

## Using it from other devices on your Wi-Fi

`scripts/start.sh` detects this PC's Wi-Fi address, creates a self-signed certificate for it in
`backend/data/certs/` (made again automatically if the address changes) and serves the app on
`https://<ip>:8000` to every device on the same network. HTTPS is required because browsers only
allow the microphone and camera on secure pages.

- On each device, the first visit shows a "Not secure" warning: choose **Advanced → Proceed**.
- If devices can't connect, open the port: `sudo ufw allow 8000/tcp`.
- Everyone shares this PC's Gemini key and speech engine; fine for a few people at once.
- To limit who can sign up, add `SIGNUP_CODE=some-word` to `backend/.env`. New users then need that
  code. Without it, anyone on your network can create an account.

## Resume builder

1. **Your details** (first visit): import your current resume (PDF or pasted text) or fill it in.
   Everything you've done lives here.
2. **New resume**, three steps:
   1. **Job**: paste the job description, or choose a general resume.
   2. **Design**: pick one of eight templates, each shown with your own details, and a colour.
      - Single column: **Harvard**, **Clean**, **Compact**, **Elegant**
      - Two column: **Sidebar**, **Split**
      - Bold header: **Banner**, **Monogram**
   3. **Review**: the AI rewrites the summary, rewords and reorders bullets, and picks your most
      relevant projects. Each change is shown before → after with Accept / Reject, along with the
      keyword match before and after. Then **Download PDF**.
3. **Editor** for later tweaks: Content and Style tabs, lock any bullet or project, re-tailor from
   the job-match button, and **Fit to one page** when it runs long.

The AI may not invent employers, numbers or skills. Edits that add numbers not in your details are
rejected, and skills you don't list go to a "missing" list for you to decide. PDFs are rendered by
headless Google Chrome from the same template as the preview, with real, selectable text and "•"
bullets, so applicant tracking systems can read them. Harvard is the safest choice for strict ATS.

**Without a key** the app runs in *offline demo* mode: everything works, but grading, tutoring and
tailoring come from a simple built-in stand-in provider. Use it to explore, not to judge answers.

## Speech recognition

- Engine: **Cohere Transcribe 2 Nano** via `transformers` on CPU. On first start it downloads the
  weights (~1–2 GB) into `backend/data/models/`. On a Ryzen 9 5900HX it runs about 8–17× faster than
  real time.
- Live captions: the browser cuts your speech into segments at natural pauses and streams them over
  a WebSocket. Captions run one segment behind your voice, and the full transcript (with word
  timings) is ready as soon as you stop.
- Your answer audio is saved under `backend/data/audio/` so you can replay it in reports. Camera
  video is **never** recorded or uploaded; it's only a self-view in your browser.
- To switch engines, set `STT_ENGINE=faster_whisper` (needs `pip install faster-whisper`) or `none`
  in `backend/.env`.
- Mic and camera work on `http://localhost`, and on other devices through `scripts/start.sh` (HTTPS).

## How grading works

1. Each question gets a **key-point rubric** generated once and cached, so every attempt is scored
   against the same yardstick.
2. Gemini grades with structured output: 1–5 per dimension (correctness, depth, structure,
   communication, relevance; coding questions use correctness, complexity and code quality instead),
   each with a quoted evidence span, plus covered and missed key points. The grader is told to
   tolerate speech-recognition slips on technical terms.
3. Overall = 75% dimension score + 25% key-point coverage. Delivery metrics (pace, fillers, pauses)
   are computed in code from the word timings, not by the LLM.
4. Topic mastery is a recency-weighted average of drills and interview answers. The tutor's
   suggestions combine your weakest topics, missed key points from recent interviews and low answer scores.

## Project layout

```
backend/   FastAPI + SQLAlchemy (SQLite, data in backend/data/)
  app/routers/          auth, tutor, questions, interview, comm, resume, stt, analytics, notes, system
  app/services/         evaluation, interview_engine, suggestions, comm, resume, mastery, delivery, llm/, stt/
  app/seed/             curriculum.yaml (topic list for tagging), question-bank importer
  tests/                pytest (runs fully offline)
frontend/  Vite + React 19 + TypeScript + Tailwind v4
  src/features/         dashboard, interview, questions, communication, tutor, notes, resume, analytics, settings
interview_questions/    your source question lists (imported into the database on first start)
```

## Useful commands

```bash
cd backend && .venv/bin/python -m pytest -q        # backend tests
cd frontend && npx tsc -b --noEmit                  # typecheck
cd frontend && npm run build                        # production bundle → frontend/dist
```

Data export: **Settings → Your data → Export JSON**.
A local test account used during development is listed in `scripts/test-account.txt`. Delete that
file, or `backend/data/app.db` to start fresh, whenever you like.

## Known limits

- The question bank doesn't say how often each question is asked, so "most asked" ranking works at
  topic level only.
- The Nano model has no native streaming, so captions trail speech by one segment.
- PDF export needs Google Chrome or Chromium installed on the PC running the server.
- The interviewer voice uses the browser's speech synthesis, so quality depends on your OS voices.

## Terminal Aliases

### Control Ascend from Any Terminal (Host Machine)

Add the `ascend` alias to `~/.bashrc` so you can run `ascend start`, `ascend stop`, `ascend status`, and `ascend logs` from anywhere (`ascend start` also opens the app in your default browser):

```bash
echo "alias ascend='/datadisk/ASCEND/scripts/ascend.sh'" >> ~/.bashrc && source ~/.bashrc
```

### Open Ascend from Other Devices on the Same Wi-Fi

Point the alias at the host machine's `.local` mDNS name (e.g., `ryzen.local`, or replace with the server IP shown by `ascend status`):

**Ubuntu (Linux)** — add `ascend-open` to `~/.bashrc`:

```bash
echo 'alias ascend-open="xdg-open \"https://ryzen.local:8003\" >/dev/null 2>&1 &"' >> ~/.bashrc && source ~/.bashrc
```

**macOS** — add `ascend-open` to `~/.zshrc`:

```bash
echo 'alias ascend-open="open \"https://ryzen.local:8003\""' >> ~/.zshrc && source ~/.zshrc
```

> Note: On the first visit from another device, your browser will show a self-signed certificate warning (HTTPS is required for microphone and camera access on non-`localhost` origins). Choose **Advanced → Proceed**.
