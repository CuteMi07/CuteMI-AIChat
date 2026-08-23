#!/usr/bin/env bash
# Deploy CuteMI backend on a Linux host with Docker.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "Created .env from .env.example — set LLM_API_KEY / TAVILY_API_KEY before production use."
fi

docker compose build cutemi-api
docker compose up -d cutemi-api
docker compose ps
echo "API: ${PUBLIC_BASE_URL:-http://localhost:8003}"
