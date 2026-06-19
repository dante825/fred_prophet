#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

API_PID_FILE="$SCRIPT_DIR/.api.pid"
WEB_PID_FILE="$SCRIPT_DIR/.web.pid"
mkdir -p "$SCRIPT_DIR/logs"

running() { [ -f "$1" ] && kill -0 "$(cat "$1")" 2>/dev/null; }

if running "$API_PID_FILE" || running "$WEB_PID_FILE"; then
    echo "fred_prophet is already running."
    echo "  API: http://localhost:8000/docs"
    echo "  Web: http://localhost:5173"
    exit 0
fi

# Backend — FastAPI via uvicorn (serves core/ as JSON on :8000)
nohup .venv/bin/uvicorn api.main:app --port 8000 > logs/api.log 2>&1 &
echo $! > "$API_PID_FILE"

# Frontend — Vite dev server (React UI on :5173, proxies /api -> :8000).
# Launch the vite binary directly (not via `npm run dev`) so the recorded PID is
# the server itself — `npm run dev` wraps it in two extra processes that would be
# orphaned on stop.
( cd frontend && nohup node_modules/.bin/vite > "$SCRIPT_DIR/logs/web.log" 2>&1 & echo $! > "$WEB_PID_FILE" )

echo "fred_prophet started"
echo "  API (PID $(cat "$API_PID_FILE")): http://localhost:8000/docs"
echo "  Web (PID $(cat "$WEB_PID_FILE")): http://localhost:5173"
echo "  Logs: $SCRIPT_DIR/logs/"
