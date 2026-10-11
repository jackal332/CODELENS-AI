# AI Code Review Engineering Platform

Spring Boot orchestrator + FastAPI AI microservice for automated GitHub pull-request review (BRD MVP backend).

## Stack

- Spring Boot 3.3 / Java 21 — webhooks, orchestration, persistence, REST APIs
- Python 3.11+ FastAPI — LLM review (no persistence, no GitHub calls)
- PostgreSQL 15
- Angular 18 — CodeLens AI dashboard (role-based SPA)

## Layout

```
backend/      Spring Boot system of record
ai-service/   FastAPI AI review
frontend/     Angular 18 dashboard
```

## Quick start

```bash
docker compose up -d postgres
cd backend && mvn spring-boot:run
cd ai-service && python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8000

# Dashboard (proxies /api → localhost:8080)
cd frontend && npm install && npm start
# open http://localhost:4200
```

Or run the full stack with `docker compose up --build` (UI on port 4200).

Seeded users (password in README only for local MVP):

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@codebuddies.dev` | `ChangeMe!Admin1` |
| Team Lead | `lead@codebuddies.dev` | `ChangeMe!Lead1` |
| Developer | `dev@codebuddies.dev` | `ChangeMe!Dev1` |

## Pipeline (BRD build order 1–5)

1. `POST /webhooks/github` verifies `X-Hub-Signature-256`, stores the payload, then `@Async` queues a review.
2. Static adapters (ESLint / Checkstyle / SpotBugs / Semgrep-style rules) run on the diff.
3. Secrets are redacted in Spring Boot, then the FastAPI service reviews the redacted diff.
4. Findings are merged, scored (Critical −25 … Info −0), and gated PASS / WARN / BLOCK.
5. Summary + inline comments and a commit status are posted when a GitHub token is stored on the repo.

## Connect a repo (local)

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@codebuddies.dev","password":"ChangeMe!Admin1"}' | jq -r .accessToken)

curl -s -X POST http://localhost:8080/api/repositories \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"fullName":"your-org/your-repo","htmlUrl":"https://github.com/your-org/your-repo","accessToken":"ghp_..."}'
```

Use the returned `webhookSecret` when creating the GitHub webhook pointing at `/webhooks/github` (`pull_request` events).

Without `LLM_API_KEY`, the AI service still returns structured findings via heuristic review so the pipeline can be demonstrated locally.

## Key modules

| Module | Location |
| --- | --- |
| Auth & RBAC | `backend/.../auth`, `.../security` |
| Webhook ingestion | `backend/.../webhook` |
| Review orchestration | `backend/.../orchestration` |
| Static analysis adapters | `backend/.../analysis` |
| AI review contract | `ai-service` + `backend/.../ai` |
| PR comments | `backend/.../github` |
| Repos & teams | `backend/.../api/RepositoryController` |
| Analytics / audit | `backend/.../api` |
| Angular dashboard | `frontend/` |
