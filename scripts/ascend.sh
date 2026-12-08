#!/usr/bin/env bash
# Ascend service control: runs the app on this PC's Wi-Fi address so other devices on the same
# network can open it, create an account and use it.
#
#   scripts/ascend.sh start      build if needed, start backend (8002) and frontend (8003)
#   scripts/ascend.sh stop       stop both
#   scripts/ascend.sh restart    stop, then start
#   scripts/ascend.sh status     show what's running, where, and whether it answers
#   scripts/ascend.sh logs [backend|frontend]   follow a log (Ctrl+C to leave)
#
# Both ports use HTTPS with a self-signed certificate made for the current Wi-Fi IP: browsers only
# allow the microphone and camera on secure pages. Override ports with BACKEND_PORT / FRONTEND_PORT.
set -uo pipefail

ROOT="$(cd "$(dirname "$(readlink -f "$0")")/.." && pwd)"
BACKEND_PORT="${BACKEND_PORT:-8002}"
FRONTEND_PORT="${FRONTEND_PORT:-8003}"
RUN="$ROOT/backend/data/run"
LOGS="$ROOT/backend/data/logs"
CERTS="$ROOT/backend/data/certs"
PYTHON="$ROOT/backend/.venv/bin/python"
VITE="$ROOT/frontend/node_modules/vite/bin/vite.js"
mkdir -p "$RUN" "$LOGS" "$CERTS"

if [[ -t 1 ]]; then B=$'\e[1m'; G=$'\e[32m'; R=$'\e[31m'; Y=$'\e[33m'; D=$'\e[2m'; N=$'\e[0m'; else B= G= R= Y= D= N=; fi
ok()   { echo "  ${G}✓${N} $*"; }
warn() { echo "  ${Y}!${N} $*"; }
fail() { echo "  ${R}✗${N} $*" >&2; }
die()  { fail "$*"; exit 1; }

# ---------------------------------------------------------------- helpers

wifi_ip() {
  local ifc ip
  # 1) a wireless interface with an IPv4 address
  for ifc in /sys/class/net/*; do
    [[ -d "$ifc/wireless" || -L "$ifc/phy80211" ]] || continue
    ip="$(ip -4 -o addr show dev "$(basename "$ifc")" 2>/dev/null | awk '{split($4,a,"/"); print a[1]; exit}')"
    [[ -n "$ip" ]] && { echo "$ip"; return; }
  done
  # 2) otherwise the address used for the default route (e.g. Ethernet)
  ip="$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for (i=1;i<=NF;i++) if ($i=="src") {print $(i+1); exit}}')"
  [[ -n "$ip" ]] && { echo "$ip"; return; }
  hostname -I 2>/dev/null | awk '{print $1}'
}

pidfile() { echo "$RUN/$1.pid"; }
pid_of() { local f; f="$(pidfile "$1")"; [[ -f "$f" ]] && cat "$f" 2>/dev/null; }
alive() { [[ -n "${1:-}" ]] && kill -0 "$1" 2>/dev/null; }
running() { local p; p="$(pid_of "$1")"; alive "$p"; }

# PID listening on a TCP port (empty if free)
port_pid() { ss -ltnpH "sport = :$1" 2>/dev/null | grep -o 'pid=[0-9]*' | head -1 | cut -d= -f2; }
port_busy() { ss -ltnH "sport = :$1" 2>/dev/null | grep -q .; }

# Is this PID (or its parent group) one of ours? Used before killing anything found on our ports.
ours() {
  local cmd; cmd="$(tr '\0' ' ' < "/proc/$1/cmdline" 2>/dev/null)"
  [[ "$cmd" == *"app.main:app"* || "$cmd" == *"vite"*"preview"* ]]
}

http_ok() { curl -sk -o /dev/null --max-time 4 -w '%{http_code}' "$1" 2>/dev/null | grep -q '^2'; }

ensure_cert() {
  local ip="$1"
  if [[ ! -s "$CERTS/cert.pem" || ! -s "$CERTS/key.pem" || "$(cat "$CERTS/ip" 2>/dev/null)" != "$ip" ]]; then
    echo "  Creating a certificate for $ip …"
    openssl req -x509 -newkey rsa:2048 -nodes -days 825 -sha256 \
      -keyout "$CERTS/key.pem" -out "$CERTS/cert.pem" -subj "/CN=Ascend ($ip)" \
      -addext "subjectAltName=IP:$ip,IP:127.0.0.1,DNS:localhost" >/dev/null 2>&1 || die "openssl failed to create the certificate"
    chmod 600 "$CERTS/key.pem"
    echo "$ip" > "$CERTS/ip"
  fi
}

needs_build() {
  local idx="$ROOT/frontend/dist/index.html"
  [[ ! -f "$idx" ]] && return 0
  [[ -n "$(find "$ROOT/frontend/src" "$ROOT/frontend/index.html" "$ROOT/frontend/package.json" "$ROOT/frontend/vite.config.ts" \
            "$ROOT/frontend/public" -newer "$idx" -type f -print -quit 2>/dev/null)" ]]
}

# Start a command in its own session (so stop can end it and all its children), log to a file.
launch() {
  local name="$1"; shift
  local log="$LOGS/$name.log"
  [[ -f "$log" ]] && [[ $(stat -c %s "$log") -gt 5000000 ]] && mv -f "$log" "$log.1"
  echo "===== $(date '+%F %T') starting $name =====" >> "$log"
  setsid "$@" >> "$log" 2>&1 < /dev/null &
  echo $! > "$(pidfile "$name")"
}

wait_ready() {  # name url seconds
  local name="$1" url="$2" secs="$3" i
  for ((i = 0; i < secs * 2; i++)); do
    running "$name" || return 2
    http_ok "$url" && return 0
    sleep 0.5
  done
  return 1
}

stop_one() {
  local name="$1" port="$2" pid i
  pid="$(pid_of "$name")"
  if alive "$pid"; then
    kill -TERM -- "-$pid" 2>/dev/null || kill -TERM "$pid" 2>/dev/null
    for ((i = 0; i < 30; i++)); do alive "$pid" || break; sleep 0.5; done
    if alive "$pid"; then kill -KILL -- "-$pid" 2>/dev/null || kill -KILL "$pid" 2>/dev/null; sleep 0.3; fi
    ok "$name stopped"
  else
    echo "  ${D}$name was not running${N}"
  fi
  rm -f "$(pidfile "$name")"
  # leftovers from a crash or an older run still holding the port
  local lp; lp="$(port_pid "$port")"
  if [[ -n "$lp" ]] && ours "$lp"; then
    kill -TERM "$lp" 2>/dev/null; sleep 1; alive "$lp" && kill -KILL "$lp" 2>/dev/null
    ok "cleaned up an old $name process on port $port"
  fi
}

# ---------------------------------------------------------------- commands

open_browser() {
  local url="$1"
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$url" >/dev/null 2>&1 &
  fi
}

cmd_start() {
  echo "${B}Starting Ascend${N}"
  [[ -x "$PYTHON" ]] || die "Python environment missing. Run scripts/setup.sh first."
  [[ -f "$VITE" ]] || die "Frontend packages missing. Run scripts/setup.sh first."
  command -v openssl >/dev/null || die "openssl is required (sudo apt install openssl)"
  command -v ss >/dev/null || die "ss is required (sudo apt install iproute2)"
  command -v curl >/dev/null || die "curl is required (sudo apt install curl)"

  if running backend && running frontend; then
    ok "already running"; cmd_status; open_browser "https://localhost:$FRONTEND_PORT"; return 0
  fi
  # a half-running state is cleaned up first so start is always from a known place
  running backend && stop_one backend "$BACKEND_PORT" >/dev/null
  running frontend && stop_one frontend "$FRONTEND_PORT" >/dev/null

  local ip; ip="$(wifi_ip)"
  [[ -n "$ip" ]] || die "No network address found. Connect to Wi-Fi and try again."
  ok "network address $ip"

  for p in "$BACKEND_PORT" "$FRONTEND_PORT"; do
    if port_busy "$p"; then
      local lp; lp="$(port_pid "$p")"
      if [[ -n "$lp" ]] && ours "$lp"; then
        kill -TERM "$lp" 2>/dev/null; sleep 1; alive "$lp" && kill -KILL "$lp" 2>/dev/null
        warn "stopped an old Ascend process on port $p"
      else
        die "port $p is in use by another program${lp:+ (pid $lp: $(tr '\0' ' ' < /proc/$lp/cmdline 2>/dev/null | cut -c1-80))}. Free it or set ${B}BACKEND_PORT${N}/${B}FRONTEND_PORT${N}."
      fi
    fi
  done

  ensure_cert "$ip"

  if needs_build; then
    echo "  Building the frontend (about 10 s) …"
    if ! (cd "$ROOT/frontend" && node "$VITE" build >> "$LOGS/build.log" 2>&1); then
      tail -n 20 "$LOGS/build.log" >&2; die "frontend build failed (full log: backend/data/logs/build.log)"
    fi
    ok "frontend built"
  fi

  # backend: API (and a copy of the app, used by the PDF renderer)
  (cd "$ROOT" && COOKIE_SECURE=true PRINT_BASE_URL="https://127.0.0.1:$BACKEND_PORT" \
    launch backend "$PYTHON" -m uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port "$BACKEND_PORT" \
      --ssl-keyfile "$CERTS/key.pem" --ssl-certfile "$CERTS/cert.pem" --proxy-headers --forwarded-allow-ips 127.0.0.1)
  echo "  Starting backend on port $BACKEND_PORT …"
  wait_ready backend "https://127.0.0.1:$BACKEND_PORT/api/health" 120
  case $? in
    0) ok "backend ready" ;;
    2) fail "backend exited during start-up. Last lines of backend/data/logs/backend.log:"; tail -n 25 "$LOGS/backend.log" >&2; rm -f "$(pidfile backend)"; exit 1 ;;
    *) fail "backend didn't answer within 120 s. See backend/data/logs/backend.log"; stop_one backend "$BACKEND_PORT" >/dev/null; exit 1 ;;
  esac

  # frontend: the built app, proxying /api (and live-caption WebSockets) to the backend
  (cd "$ROOT/frontend" && ASCEND_API="https://127.0.0.1:$BACKEND_PORT" ASCEND_WEB_PORT="$FRONTEND_PORT" \
    ASCEND_CERT="$CERTS/cert.pem" ASCEND_KEY="$CERTS/key.pem" \
    launch frontend node "$VITE" preview --host 0.0.0.0 --port "$FRONTEND_PORT" --strictPort)
  echo "  Starting frontend on port $FRONTEND_PORT …"
  wait_ready frontend "https://127.0.0.1:$FRONTEND_PORT/api/health" 30
  case $? in
    0) ok "frontend ready" ;;
    2) fail "frontend exited during start-up. Last lines of backend/data/logs/frontend.log:"; tail -n 25 "$LOGS/frontend.log" >&2; rm -f "$(pidfile frontend)"; stop_one backend "$BACKEND_PORT" >/dev/null; exit 1 ;;
    *) fail "frontend didn't answer within 30 s. See backend/data/logs/frontend.log"; stop_one frontend "$FRONTEND_PORT" >/dev/null; stop_one backend "$BACKEND_PORT" >/dev/null; exit 1 ;;
  esac

  cat <<MSG

  ${B}Ascend is running.${N} Open it from any device on the same Wi-Fi:

      ${B}https://$ip:$FRONTEND_PORT${N}
      (this computer: https://localhost:$FRONTEND_PORT)

  First visit on each device: the browser warns the connection isn't private because the
  certificate is self-signed. Choose ${B}Advanced → Proceed${N}. Then create an account.
  If other devices can't connect, allow the ports once:  ${B}sudo ufw allow $FRONTEND_PORT,$BACKEND_PORT/tcp${N}

MSG
  open_browser "https://localhost:$FRONTEND_PORT"
}

cmd_stop() {
  echo "${B}Stopping Ascend${N}"
  stop_one frontend "$FRONTEND_PORT"
  stop_one backend "$BACKEND_PORT"
}

cmd_status() {
  local ip; ip="$(wifi_ip)"
  local cert_ip; cert_ip="$(cat "$CERTS/ip" 2>/dev/null)"
  echo "${B}Ascend status${N}"
  local any=0 name port url pid
  for name in backend frontend; do
    if [[ $name == backend ]]; then port=$BACKEND_PORT; else port=$FRONTEND_PORT; fi
    url="https://127.0.0.1:$port/api/health"
    pid="$(pid_of "$name")"
    if alive "$pid"; then
      any=1
      if http_ok "$url"; then ok "$name  running   pid $pid  port $port  ${G}responding${N}"
      else warn "$name  running   pid $pid  port $port  ${Y}not responding yet${N} (see backend/data/logs/$name.log)"; fi
    else
      [[ -f "$(pidfile "$name")" ]] && rm -f "$(pidfile "$name")"
      if port_busy "$port"; then warn "$name  stopped, but port $port is used by pid $(port_pid "$port")"
      else fail "$name  stopped"; fi
    fi
  done
  echo "  Network address: ${ip:-none}"
  if ((any)); then
    echo "  Open: ${B}https://${cert_ip:-$ip}:$FRONTEND_PORT${N}"
    [[ -n "$ip" && -n "$cert_ip" && "$ip" != "$cert_ip" ]] && warn "your IP changed from $cert_ip to $ip. Run: scripts/ascend.sh restart"
  fi
  running backend && running frontend
}

cmd_logs() {
  local which="${1:-backend}"
  [[ "$which" == backend || "$which" == frontend ]] || die "usage: $0 logs [backend|frontend]"
  [[ -f "$LOGS/$which.log" ]] || die "no $which log yet"
  tail -n 60 -f "$LOGS/$which.log"
}

case "${1:-}" in
  start)   cmd_start ;;
  stop)    cmd_stop ;;
  restart) cmd_stop; echo; cmd_start ;;
  status)  cmd_status ;;
  logs)    cmd_logs "${2:-}" ;;
  *) echo "Usage: $0 {start|stop|restart|status|logs [backend|frontend]}"; exit 1 ;;
esac
