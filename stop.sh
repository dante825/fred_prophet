#!/bin/bash
# Stops both servers. We kill the recorded PIDs first, then sweep the known
# ports as a backstop — the Vite dev server can get reparented to launchd
# (PPID 1) on shutdown, which makes process-tree walking unreliable, so the
# port sweep is what guarantees a clean stop.

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

kill_pid_file() {
    local name="$1" pid_file="$2"
    if [ -f "$pid_file" ]; then
        local pid
        pid=$(cat "$pid_file")
        if kill -0 "$pid" 2>/dev/null; then
            kill "$pid" 2>/dev/null
            pkill -P "$pid" 2>/dev/null
            echo "$name stopped (PID $pid)"
        else
            echo "$name not running (stale PID $pid)"
        fi
        rm -f "$pid_file"
    else
        echo "$name not running (no PID file)"
    fi
}

kill_port() {
    local port="$1"
    local pids
    pids=$(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null)
    if [ -n "$pids" ]; then
        kill $pids 2>/dev/null
        echo "  freed port $port (PID $pids)"
    fi
}

kill_pid_file "API" "$SCRIPT_DIR/.api.pid"
kill_pid_file "Web" "$SCRIPT_DIR/.web.pid"

# Backstop: ensure the ports are actually free.
kill_port 8000
kill_port 5173
