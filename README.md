# ConsultWAi

ConsultWAi is a full-stack AI consulting platform designed to streamline the lifecycle of a client engagement from intake to proposal, approval, and ongoing client communication.

This repository started from the open source [FastAPI Full Stack Template](https://github.com/fastapi/full-stack-fastapi-template), then evolved into a product-specific platform with a redesigned frontend, new backend domains, invite-only auth, proposal workflow, client portal, meeting intelligence, and AI-assisted consulting workflows.

## What This Project Demonstrates

For recruiters and engineering teams, this project is intended to show end-to-end ownership across product, application architecture, infrastructure, and security:

- full-stack product development across React, FastAPI, and PostgreSQL
- adapting an open source foundation into a product-specific platform
- secure auth design with invite-only account activation and role separation
- AI workflow integration with guardrails and per-client token policy enforcement
- external client-facing surfaces with scoped access controls
- Docker-based local development with a path toward more robust multi-host deployment
- product-minded UI work across marketing, auth, internal tools, and external portal experiences

## Product Overview

ConsultWAi is built around a simple idea: consultants lose too much time to admin work, fragmented notes, scattered project context, and repetitive proposal writing.

The platform is designed to reduce that friction by keeping the core consulting workflow inside one system:

- capture client discovery information
- organize planning and open work
- generate structured consulting output
- draft and share proposals
- collect approvals and feedback
- give clients a secure external portal

## Core Capabilities

### Internal Consultant Workspace

- premium landing page and login experience
- internal dashboard and consultant workspace
- calendar and scheduling
- task and to-do management
- project planning surfaces
- proposal builder workflow

### AI-Assisted Consulting Workflow

- structured intake form for discovery
- staged workflow from intake to internal plan to proposal
- AI-assisted planning and proposal generation
- guardrails for consulting-oriented output
- per-client token controls and usage tracking

### Proposal Pipeline

- save and manage proposal drafts
- version proposals over time
- generate secure external share links
- collect approval or change-request feedback
- link proposals to client records
- carry approved proposals into downstream engagement context

### Meeting Intelligence

- create meetings and link them to clients
- store transcript or notes
- generate summaries, decisions, and next steps
- sync meeting intelligence into the client workspace

### Invite-Only Authentication

- public self-signup disabled
- client accounts created through admin-issued invites
- secure random invite tokens
- hashed token storage
- invite expiration and one-time use enforcement
- password setup after invite validation
- rate limiting on auth endpoints

### Client Portal

The client portal is a separate external-facing workspace, not a copy of the internal consultant dashboard.

Current portal sections:

- proposals
- approvals
- files
- project updates
- open items
- messages

Client users are restricted to their own linked client account and blocked from internal consultant APIs.

### Consultant Identity and Trust Layer

- editable consultant profile
- profile photo
- full name, company, nickname, email, phone
- consultant identity card shown on external proposal approval pages

## Architecture

### Backend

- [FastAPI](https://fastapi.tiangolo.com/)
- SQLModel / Pydantic-based models and validation
- PostgreSQL
- JWT authentication
- Alembic migrations

### Frontend

- [React](https://react.dev/)
- [Vite](https://vitejs.dev/)
- TypeScript
- TanStack Router
- TanStack Query
- Tailwind / shadcn-style component patterns from the template ecosystem

### Runtime

- Docker Compose
- containerized frontend
- containerized backend
- containerized PostgreSQL for local development

## Built On Top Of The FastAPI Full Stack Template

This project is not presented as a greenfield-from-scratch framework. It is deliberately built on top of the FastAPI Full Stack Template and uses that open source foundation as the starting point.

That template provided the initial:

- API structure
- frontend shell
- auth scaffolding
- Docker workflow
- deployment conventions
- testing and CI baseline

From there, the codebase was extended into a product-specific application with:

- consulting-specific backend routes
- proposal and client data models
- meeting intelligence
- invite-only access flow
- external client portal
- profile personalization
- updated UX across the landing page, login flow, dashboard, and portal surfaces

That kind of extension work is intentional and reflects real-world product engineering: taking a strong open source base and shaping it into a differentiated system.

## Security and Access Model

Security is a core part of the application design.

### Auth

- JWT-based auth for active users
- invite-only client activation flow
- rate limiting on login, invite validation, and password setup
- secure password hashing

### Invite Security

- raw invite tokens are generated securely
- only token hashes are stored
- invite tokens expire
- invite tokens are one-time use

### Role Separation

The app distinguishes between:

- internal consultant users
- external client portal users

Portal users can access the portal but are blocked from consultant workspace APIs.

### Data Scoping

Client-facing data is scoped by linked client/account so one client cannot access another client's:

- proposals
- files
- updates
- open items
- messages

## AI Integration

ConsultWAi includes AI-assisted workflow support, but the goal is not raw prompt output. The goal is structured consulting operations.

The current implementation includes:

- intake-to-plan workflow support
- proposal generation support
- prompt guardrails
- client-level token allowances
- token usage tracking

This is intended to show practical AI integration inside a product workflow rather than a standalone chat demo.

## Local Development

This branch is set up to run entirely on one machine, including a MacBook.

### Services

- `db`
- `prestart`
- `backend`
- `frontend`

### Fresh Start

```bash
./scripts/reset-local-stack.sh
./scripts/setup-local-env.sh
./scripts/start-local-stack.sh
```

### Restart After Changes

```bash
./scripts/restart-local-stack.sh
```

To rebuild just one service:

```bash
./scripts/restart-local-stack.sh frontend
./scripts/restart-local-stack.sh backend
```

### Default Local URLs

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8000`
- Health check: `http://localhost:8000/api/v1/utils/health-check/`

More local detail is in [LOCAL_SETUP.md](./LOCAL_SETUP.md).

## Environment Configuration

Real secrets belong in `.env`, which is intentionally not tracked.

Use [.env.example](./.env.example) as the public template.

Important runtime variables include:

- `APP_SECRET_KEY`
- `DATABASE_HOST`
- `DATABASE_PORT`
- `DATABASE_NAME`
- `DATABASE_USER`
- `DATABASE_PASSWORD`
- `INITIAL_ADMIN_EMAIL`
- `INITIAL_ADMIN_PASSWORD`
- `CONSULTING_LLM_API_KEY`
- `CONSULTING_LLM_MODEL`
- `CONSULTING_LLM_ENDPOINT`
- `FRONTEND_ORIGIN`
- `VITE_API_URL`

For public publishing hygiene, see [PUBLIC_REPO_CHECKLIST.md](./PUBLIC_REPO_CHECKLIST.md).

## Infrastructure Direction

### Current branch

This version is optimized for a single-machine Docker workflow so the full system can be developed and run locally without the old multi-VM setup.

### Intended more robust deployment model

The longer-term architecture is still compatible with a more separated deployment model, such as:

1. `Database VM`
   - PostgreSQL
   - backups
   - restricted network access

2. `Application VM`
   - FastAPI backend
   - frontend
   - reverse proxy / TLS termination

3. `AI / model-serving VM`
   - local model runtime or AI-adjacent worker infrastructure
   - optional if using hosted LLM APIs

This separation improves robustness through:

- fault isolation
- easier resource tuning by workload
- stronger database isolation
- cleaner scaling boundaries
- more production-friendly operational separation

In other words, the current MacBook-friendly version is for convenience and iteration speed, not because the product depends on a single-host design.

## Project Structure

```text
backend/   FastAPI application, API routes, models, migrations, services
frontend/  React/Vite application, routes, features, UI
scripts/   local setup, restart, build, deploy, and test helpers
```

Important implementation areas:

- `backend/app/api/routes/consulting.py`
- `backend/app/api/routes/auth.py`
- `backend/app/api/routes/portal.py`
- `backend/app/api/routes/agenda.py`
- `backend/app/models.py`
- `frontend/src/features/consulting/`
- `frontend/src/features/dashboard/`
- `frontend/src/routes/portal.tsx`
- `frontend/src/routes/proposal.$token.tsx`

## Why This Repo Is Useful As A Portfolio Project

This repository combines several engineering dimensions that are often split across different projects:

- product UI and brand execution
- internal productivity tooling
- external client-facing application design
- backend API architecture
- relational data modeling
- auth and authorization
- AI integration with practical constraints
- Dockerized local/devops workflow
- deployment-oriented thinking beyond localhost

It is meant to represent applied software engineering, not just a collection of isolated coding exercises.

## Additional Docs

- [LOCAL_SETUP.md](./LOCAL_SETUP.md)
- [deployment.md](./deployment.md)
- [development.md](./development.md)
- [backend/README.md](./backend/README.md)
- [frontend/README.md](./frontend/README.md)

## License

The original FastAPI Full Stack Template is MIT licensed. Review the existing license and attribution requirements in this repository before public distribution.
