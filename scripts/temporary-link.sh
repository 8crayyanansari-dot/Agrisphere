#!/bin/zsh

set -u

PROJECT_DIR="${0:A:h:h}"
RUN_DIR="/tmp/agrisphere-temporary-link"
mkdir -p "$RUN_DIR"

running() {
  [[ -f "$1" ]] && kill -0 "$(<"$1")" 2>/dev/null
}

stop_process() {
  local pid_file="$1"
  if running "$pid_file"; then
    kill "$(<"$pid_file")" 2>/dev/null || true
  fi
  rm -f "$pid_file"
}

case "${1:-start}" in
  start)
    "$PROJECT_DIR/scripts/local-server.sh" start >/dev/null || exit 1
    if running "$RUN_DIR/tunnel.pid" && running "$RUN_DIR/proxy.pid" && [[ -s "$RUN_DIR/url" ]]; then
      echo "Temporary link: $(<"$RUN_DIR/url")"
      exit 0
    fi

    stop_process "$RUN_DIR/proxy.pid"
    stop_process "$RUN_DIR/tunnel.pid"
    : > "$RUN_DIR/tunnel.log"
    nohup cloudflared tunnel --no-autoupdate --url http://127.0.0.1:3002 >"$RUN_DIR/tunnel.log" 2>&1 < /dev/null &
    echo $! > "$RUN_DIR/tunnel.pid"

    public_url=""
    for _ in {1..60}; do
      public_url="$(grep -Eo 'https://[-a-z0-9]+\.trycloudflare\.com' "$RUN_DIR/tunnel.log" | head -1)"
      [[ -n "$public_url" ]] && break
      running "$RUN_DIR/tunnel.pid" || break
      sleep 1
    done
    if [[ -z "$public_url" ]]; then
      echo "Could not create the temporary link. Check $RUN_DIR/tunnel.log"
      exit 1
    fi

    echo "$public_url" > "$RUN_DIR/url"
    cd "$PROJECT_DIR" || exit 1
    nohup env AGRISPHERE_PUBLIC_URL="$public_url" node scripts/temporary-proxy.mjs >"$RUN_DIR/proxy.log" 2>&1 < /dev/null &
    echo $! > "$RUN_DIR/proxy.pid"

    for _ in {1..30}; do
      curl -fsS http://127.0.0.1:3002/ >/dev/null 2>&1 && break
      running "$RUN_DIR/proxy.pid" || break
      sleep 1
    done
    curl -fsS http://127.0.0.1:3002/ >/dev/null 2>&1 || {
      echo "Temporary proxy failed. Check $RUN_DIR/proxy.log"
      exit 1
    }
    echo "Temporary link: $public_url"
    echo "This is a tunnel to your Mac, not a deployment."
    ;;
  stop)
    stop_process "$RUN_DIR/proxy.pid"
    stop_process "$RUN_DIR/tunnel.pid"
    rm -f "$RUN_DIR/url"
    echo "Temporary link stopped."
    ;;
  *)
    echo "Usage: $0 {start|stop}"
    exit 2
    ;;
esac
