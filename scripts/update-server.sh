#!/usr/bin/env bash
# Update production on 47.103.79.144 (run from dev machine).
set -euo pipefail
HOST=root@47.103.79.144
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "Building linux binary..."
(cd "$ROOT/backend" && CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-s -w" -o cutemi-server-linux ./cmd/server)

echo "Syncing to server..."
rsync -az --exclude node_modules --exclude .expo --exclude backend/data --exclude backend/uploads \
  "$ROOT/" "$HOST:/opt/cutemi/"

scp "$ROOT/backend/cutemi-server-linux" "$HOST:/opt/cutemi/backend/cutemi-server-linux"

ssh "$HOST" "chmod +x /opt/cutemi/backend/cutemi-server-linux && systemctl restart cutemi-api && sleep 1 && curl -s http://127.0.0.1:8003/health"
