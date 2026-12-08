#!/usr/bin/env bash
# Start the API (port 8000) and the Vite dev server (port 5173) together. Ctrl+C stops both.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
[ -d backend/.venv ] || { echo "Run scripts/setup.sh first"; exit 1; }
trap 'kill 0' EXIT
backend/.venv/bin/uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload --reload-dir backend/app &
npm --prefix frontend run dev &
wait
