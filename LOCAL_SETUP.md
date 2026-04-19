# Local Setup

This branch is configured for a single MacBook deployment:

- PostgreSQL in Docker
- FastAPI backend in Docker
- Frontend web app in Docker
- No separate local LLM VM or service

## Fresh Start

```bash
./scripts/reset-local-stack.sh
./scripts/setup-local-env.sh
./scripts/start-local-stack.sh
```

## Restart After Changes

Use this after making code changes:

```bash
./scripts/restart-local-stack.sh
```

To rebuild only one service, pass it as an argument:

```bash
./scripts/restart-local-stack.sh frontend
./scripts/restart-local-stack.sh backend
```

## Default URLs

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8000`
- Health check: `http://localhost:8000/api/v1/utils/health-check/`

## Login

The setup script generates a fresh admin account in `.env`:

- `INITIAL_ADMIN_EMAIL`
- `INITIAL_ADMIN_PASSWORD`

The backend seeds that user during `prestart`.

## Invite-Only Auth

Public self-signup is disabled. Client accounts are activated from one-time invite links.

1. Sign in as the seeded admin at `http://localhost:5173/login`.
2. Open the `Admin` page and send an invite from the `Invite clients` section.
3. If SMTP is configured, the client receives an email. If SMTP is not configured, copy the returned invite link from the admin UI.
4. The client opens `/accept-invite?token=...`, sets their password, and the account is activated immediately.
5. After activation, the client logs in through the normal login page and continues using the same JWT auth flow.

Invite-related environment variables:

- `INVITE_TOKEN_EXPIRE_HOURS`
- `AUTH_RATE_LIMIT_WINDOW_SECONDS`
- `AUTH_RATE_LIMIT_LOGIN_ATTEMPTS`
- `AUTH_RATE_LIMIT_INVITE_ATTEMPTS`
- `AUTH_RATE_LIMIT_SET_PASSWORD_ATTEMPTS`
- `PASSWORD_MIN_LENGTH`

## Consulting API

Set these in `.env` for the consulting features:

- `CONSULTING_LLM_API_KEY`
- `CONSULTING_LLM_MODEL`
- `CONSULTING_LLM_ENDPOINT`
- `CONSULTING_TRANSCRIPTION_ENDPOINT`
- `CONSULTING_TRANSCRIPTION_MODEL`

The default endpoint is OpenAI-compatible and does not assume a local model server.

## Voice Intake And Transcript Import

The consulting workspace supports:

- step-by-step voice capture for the intake questionnaire
- transcript import for discovery calls or Zoom exports
- shared structured extraction into the same intake object

Voice capture uses the browser microphone plus the configured transcription/model endpoints. Transcript import accepts pasted or uploaded meeting text and maps it into the same intake schema before planning/proposal generation.

## Consultant Profile

Users can personalize the profile shown on external shared proposal links from `Settings -> My profile`.

Supported profile fields:

- profile picture
- full name
- company
- nickname
- email
- phone number

Notes:

- Profile pictures are stored on the user record as image data URLs, so no separate object storage service is required for local development.
- The external proposal approval page shows the current consultant profile in a separate card above the proposal content.
- Missing profile fields degrade gracefully. If no profile picture is set, the UI falls back to initials.

### Local test flow

1. Sign in and open `http://localhost:5173/settings`.
2. Update your profile details and optionally upload a profile image.
3. Save the profile.
4. Generate or open a shared proposal link.
5. Confirm the external proposal page shows the consultant card above the proposal with your photo, name, company, and contact details.

## Notes

- `.env.example` shows the local variable set, including consulting and optional email settings.
- If you want different credentials or database names, edit `.env` before running `docker compose up`.
- The prior multi-service Traefik/Adminer/mailcatcher override stack is not part of this branch.
