#!/bin/bash
# shell lives in tmux so it survives a dropped websocket
touch /tmp/rd-tokens
ttyd -i 127.0.0.1 -p 7681 -W -t titleFixed=server tmux new -A -s main bash -l &
# keep-alive: ping our own public URL so a free instance does not spin down
URL="${RENDER_EXTERNAL_URL:-}"
if [ -n "$URL" ]; then
  ( while true; do sleep 480; curl -s -m 20 -o /dev/null "$URL/" >/dev/null 2>&1 || true; done ) &
fi
exec node /app/rd-tty-proxy.js
