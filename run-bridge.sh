#!/usr/bin/env bash
# Start the IPC bridge from repo root so it uses mods/ipc next to the game.
set -eu
BASE_DIR="$(cd "$(dirname "$0")" && pwd)"
LOG="$BASE_DIR/node_bridge.log"
echo "Starting ipc-bridge.js, logging to $LOG"
nohup node "$BASE_DIR/node/ipc-bridge.js" > "$LOG" 2>&1 &
echo "Bridge started PID $!"
