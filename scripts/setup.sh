#!/usr/bin/env bash
# One-time setup: Python venv + backend deps (incl. CPU-only PyTorch for local speech recognition) and frontend deps.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/backend"
[ -d .venv ] || python3 -m venv .venv
.venv/bin/pip install -U pip
.venv/bin/pip install -r requirements.txt -r requirements-stt.txt
[ -f .env ] || cp .env.example .env
cd "$ROOT/frontend"
npm install
echo "Done. Add GEMINI_API_KEY to backend/.env, then run scripts/dev.sh"
