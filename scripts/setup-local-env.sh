#! /usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$ROOT_DIR/.env"

random_secret() {
  openssl rand -hex 32
}

random_password() {
  openssl rand -hex 16
}

cat > "$ENV_FILE" <<EOF
APP_NAME=Consultant Full Stack
APP_ENV=local
APP_SECRET_KEY=$(random_secret)
FRONTEND_ORIGIN=http://localhost:5173
BACKEND_CORS_ORIGINS=http://localhost:5173
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=consultant_local
DATABASE_USER=consultant
DATABASE_PASSWORD=$(random_password)
INITIAL_ADMIN_EMAIL=admin@consultant-local.com
INITIAL_ADMIN_PASSWORD=$(random_password)
CONSULTING_LLM_ENDPOINT=https://api.openai.com/v1/chat/completions
CONSULTING_LLM_MODEL=gpt-5-mini
CONSULTING_LLM_API_KEY=
CONSULTING_LLM_TIMEOUT_SECONDS=60
CONSULTING_TRANSCRIPTION_ENDPOINT=https://api.openai.com/v1/audio/transcriptions
CONSULTING_TRANSCRIPTION_MODEL=gpt-4o-mini-transcribe
SMTP_HOST=
SMTP_PORT=587
SMTP_TLS=true
SMTP_SSL=false
SMTP_USER=
SMTP_PASSWORD=
EMAILS_FROM_EMAIL=
EMAILS_FROM_NAME=
SENTRY_DSN=
VITE_API_URL=http://localhost:8000
EOF

echo "Wrote fresh local environment to $ENV_FILE"
