#! /usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

if [ ! -f "$ROOT_DIR/.env" ]; then
  "$ROOT_DIR/scripts/setup-local-env.sh"
fi

cd "$ROOT_DIR"

docker compose up --build -d "$@"

echo "Restarted local stack."
echo "Frontend: http://localhost:5173"
echo "Backend:  http://localhost:8000"
