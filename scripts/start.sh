#!/usr/bin/env bash
# Build the frontend and serve the whole app from one port.
#   scripts/start.sh            HTTPS on 0.0.0.0:8000, reachable from other devices on your Wi-Fi
#   scripts/start.sh --local    plain http://localhost:8000, this machine only
# Browsers only allow the microphone and camera over HTTPS (or on localhost), hence the self-signed certificate.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
PORT="${PORT:-8000}"
UVICORN=backend/.venv/bin/uvicorn

npm --prefix frontend run build

if [[ "${1:-}" == "--local" ]]; then
  echo; echo "  Ascend → http://localhost:$PORT"; echo
  exec "$UVICORN" app.main:app --app-dir backend --host 127.0.0.1 --port "$PORT"
fi

IP="$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for (i=1;i<=NF;i++) if ($i=="src") {print $(i+1); exit}}')"
IP="${IP:-$(hostname -I 2>/dev/null | awk '{print $1}')}"
if [[ -z "$IP" ]]; then
  echo "Couldn't detect a Wi-Fi/LAN IP address. Are you connected? Use --local for this machine only." >&2
  exit 1
fi

CERTS=backend/data/certs
mkdir -p "$CERTS"
if [[ ! -f "$CERTS/cert.pem" || "$(cat "$CERTS/ip" 2>/dev/null)" != "$IP" ]]; then
  echo "Creating a self-signed certificate for $IP …"
  openssl req -x509 -newkey rsa:2048 -nodes -days 825 -sha256 \
    -keyout "$CERTS/key.pem" -out "$CERTS/cert.pem" -subj "/CN=Ascend ($IP)" \
    -addext "subjectAltName=IP:$IP,IP:127.0.0.1,DNS:localhost" >/dev/null 2>&1
  chmod 600 "$CERTS/key.pem"
  echo "$IP" > "$CERTS/ip"
fi

cat <<MSG

  Ascend is running on your network:
    This computer:   https://localhost:$PORT
    Other devices:   https://$IP:$PORT   (same Wi-Fi)

  The first visit on each device shows a "Not secure" warning because the
  certificate is self-signed: choose Advanced → Proceed. Mic and camera work after that.
  If other devices can't connect, allow the port:  sudo ufw allow $PORT/tcp

MSG
export COOKIE_SECURE=true
exec "$UVICORN" app.main:app --app-dir backend --host 0.0.0.0 --port "$PORT" \
  --ssl-keyfile "$CERTS/key.pem" --ssl-certfile "$CERTS/cert.pem"
