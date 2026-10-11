# CodeLens AI — Frontend

Angular 18 SPA for repository configuration, role-based dashboards, PR review/findings, analytics, notifications, settings, and audit log.

## Develop

```bash
npm install
npm start
# http://localhost:4200 — proxies /api to http://localhost:8080
```

## Build

```bash
npm run build:prod
```

## Auth notes

- Access token is kept in memory; refresh token in `sessionStorage` for local MVP.
- Production is prepared for HttpOnly cookie sessions (`environment.useHttpOnlyCookies`).
- Never store JWT access tokens in `localStorage`.

## Seeded logins

See root README — `admin@codebuddies.dev` / `lead@codebuddies.dev` / `dev@codebuddies.dev`.
