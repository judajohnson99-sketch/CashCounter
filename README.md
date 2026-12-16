# SweepRewards

An information and organization tool for free promotional rewards from sweepstakes platforms.
It is not a gambling product. See `CLAUDE.md` for product and engineering rules and `docs/DECISIONS.md` for stack choices.

Status: Phase 1 (foundation, authentication) and Phase 2A (platform schema, eligibility and availability engines; no UI yet).

## Requirements

- Node.js 22+
- PostgreSQL 14+ (local install, Docker, or a hosted dev database such as Neon/Supabase)
- A Postgres role that can `CREATE DATABASE` for tests (each test run creates and drops its own database)

## Local setup

```bash
npm install
cp .env.example .env            # then edit DATABASE_URL etc.
```

Create a local database (example for a local Postgres):

```bash
sudo -u postgres psql -c "CREATE ROLE sweeprewards LOGIN CREATEDB PASSWORD 'sweeprewards'"
sudo -u postgres createdb -O sweeprewards sweeprewards_dev
```

```bash
npm run db:migrate
npm run dev                     # http://localhost:3000
```

Variables already set in your shell override `.env` (dotenv does not overwrite them).

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit + integration tests on a throwaway database (uses `TEST_DATABASE_URL`, else `DATABASE_URL`) |
| `npm run test:e2e` | Playwright against `next start` on its own throwaway database. Run `npm run build` first. |
| `npm run db:generate` | Generate a SQL migration from `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations to `DATABASE_URL` |
| `npm run db:seed` | Idempotent seed (Phase 1: optional demo user via `SEED_DEMO_USER_PASSWORD`) |
| `npm run admin:create -- --email you@example.com` | Create an admin (password from `ADMIN_PASSWORD` or stdin). `--promote` upgrades an existing user. |

## Email

`MAIL_DRIVER=console` prints emails (such as password-reset links) to the server log.
Use `smtp` with `SMTP_URL`, or `resend` with `RESEND_API_KEY`, in real environments.

## Background jobs

Jobs are plain idempotent functions in `src/jobs/`. Run them from a scheduler that calls
`GET|POST /api/v1/cron/<job>` with `Authorization: Bearer $CRON_SECRET`, for example:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/v1/cron/cleanup-auth
```

## API (v1)

All routes live under `/api/v1`. Mutating requests need the cookie set by `GET /api/v1/auth/csrf`, the token
it returns in the `x-csrf-token` header, and a same-origin `Origin`. Typed contracts are in `src/contracts/v1.ts`.

| Method | Path | Auth |
| --- | --- | --- |
| GET | `/auth/csrf` | public |
| POST | `/auth/register` (`email`, `password`, `ageConfirmed: true`) | public |
| POST | `/auth/login` | public |
| POST | `/auth/logout` | public (ends the current session) |
| GET | `/auth/session` | user |
| POST | `/auth/password-reset/request` | public |
| POST | `/auth/password-reset/confirm` | public (token) |
| PATCH | `/account/email` | user + current password |
| PATCH | `/account/password` | user + current password |
| DELETE | `/account` | user + current password + `confirm: "DELETE"` |
| GET/POST | `/cron/cleanup-auth` | cron secret |

## Responsible use

If gambling is causing problems for you or someone you know, call the National Problem Gambling Helpline at 1-800-GAMBLER.
(Verify the number is current before launch.)
