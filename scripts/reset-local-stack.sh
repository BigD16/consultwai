#! /usr/bin/env bash

set -euo pipefail

docker compose down -v --remove-orphans || true
docker volume rm consultant-full-stack_app-db-data 2>/dev/null || true
docker image rm consultant-full-stack-backend consultant-full-stack-frontend 2>/dev/null || true

echo "Local Docker stack reset complete."
