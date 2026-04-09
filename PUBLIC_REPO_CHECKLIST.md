# Public Repo Checklist

This repo is prepared so local environment files are not committed publicly.

## Safe To Publish

- application source code
- Docker files
- `.env.example`
- setup scripts that generate local secrets at runtime
- GitHub Actions workflows that reference repository secrets by name only

## Must Not Be Committed

- `.env`
- `.env.local`
- any file containing real API keys, SMTP credentials, DB passwords, or JWT secrets
- exported database dumps with real user data
- private certificates or SSH keys

## Current Env Handling

- `.env` is ignored by Git
- `.env.example` is allowed so the public repo still includes a setup template
- `.DS_Store` is ignored

## Secrets To Configure Outside Git

Set these in your deployment environment, GitHub repository secrets, or server env:

- `APP_SECRET_KEY`
- `DATABASE_PASSWORD`
- `INITIAL_ADMIN_PASSWORD`
- `CONSULTING_LLM_API_KEY`
- `SMTP_USER`
- `SMTP_PASSWORD`
- `EMAILS_FROM_EMAIL`
- any production `VITE_API_URL`, frontend host, or domain-specific values

## Before First Public Push

1. Review `git diff -- .gitignore .env.example PUBLIC_REPO_CHECKLIST.md`
2. Review `git status --short`
3. Confirm `.env` is not tracked:
   `git ls-files .env`
4. Confirm `.env.example` is tracked:
   `git add .env.example .gitignore PUBLIC_REPO_CHECKLIST.md`
5. If you ever committed real secrets in another branch or old repo, rotate them before publishing

## Suggested New Repo Push Flow

```bash
git add .
git commit -m "Prepare ConsultWAi for public repo"
git remote remove origin
git remote add origin <your-new-github-repo-url>
git push -u origin <your-branch>
```

If you want to avoid pushing old history, create a clean root commit in a new repository before pushing.
