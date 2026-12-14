#!/bin/zsh

set -u

PROJECT_DIR="${0:A:h:h}"
RUN_DIR="/tmp/agrisphere-local-server"
mkdir -p "$RUN_DIR/matplotlib"

running() {
  [[ -f "$1" ]] && kill -0 "$(<"$1")" 2>/dev/null
}

start_process() {
  local name="$1"
  shift
  local pid_file="$RUN_DIR/$name.pid"
  if running "$pid_file"; then
    return
  fi
  (
    cd "$PROJECT_DIR" || exit 1
    nohup "$@" >"$RUN_DIR/$name.log" 2>&1 < /dev/null &
    echo $! >"$pid_file"
  )
}

wait_for() {
  local name="$1" url="$2" pid_file="$RUN_DIR/$1.pid"
  for _ in {1..120}; do
    curl -fsS "$url" >/dev/null 2>&1 && return 0
    running "$pid_file" || break
    sleep 1
  done
  echo "$name failed to start. Check $RUN_DIR/$name.log"
  return 1
}

stop_process() {
  local name="$1" pid_file="$RUN_DIR/$1.pid"
  if running "$pid_file"; then
    local pid="$(<"$pid_file")"
    pkill -TERM -P "$pid" 2>/dev/null || true
    kill "$pid" 2>/dev/null || true
  fi
  rm -f "$pid_file"
}

case "${1:-start}" in
  start)
    start_process backend env PYTHONUNBUFFERED=1 MPLCONFIGDIR="$RUN_DIR/matplotlib" .venv/bin/uvicorn backend.main:app --host 127.0.0.1 --port 8000
    start_process frontend npm run dev
    wait_for backend http://127.0.0.1:8000/api/health || exit 1
    wait_for frontend http://localhost:3000/ || exit 1
    echo "AgriSphere is running at http://localhost:3000"
    echo "You can close Terminal now."
    ;;
  stop)
    stop_process frontend
    stop_process backend
    echo "AgriSphere stopped."
    ;;
  status)
    running "$RUN_DIR/frontend.pid" && echo "Frontend: running" || echo "Frontend: stopped"
    running "$RUN_DIR/backend.pid" && echo "Backend: running" || echo "Backend: stopped"
    ;;
  *)
    echo "Usage: $0 {start|stop|status}"
    exit 2
    ;;
esac
