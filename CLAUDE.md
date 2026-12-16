# CLAUDE.md

## SHARED RULES

PRODUCT
- SweepRewards is an information and organization tool for free promotional rewards from sweepstakes platforms. It is not a gambling product. No gameplay, odds, or "win" framing. Copy says "promotional rewards", never "free money" or "earn cash". Promotional currency is never presented as cash.
- Never automate operator logins, claims, gameplay or redemptions. Never collect or store casino passwords, session cookies, payment cards or bank logins. No geo-bypass or VPN logic.
- UNKNOWN is never AVAILABLE. Missing data displays "Not confirmed". Never fill an operator fact from model memory. Every operator fact needs a source URL and a verification date.
- Never encourage gambling to meet playthrough. Settings and footer carry a responsible-use note and the National Problem Gambling Helpline (1-800-GAMBLER; verify current before launch).
- Referral and affiliate links are labeled as sponsored, shown separately from the official-site button, and never affect ordering, eligibility or verification display.
- Balances the user enters are labeled "recorded by you", never "verified". The app cannot verify balances with an operator.
- Do not copy or hotlink operator logos. Use a generated monogram tile; the logo field stays optional until permission is reviewed.

ENGINEERING
- Modular monolith. Business logic lives in pure, framework-free, unit-tested domain modules. Platform facts live only in the database, never in components or code constants.
- Reward and balance amounts: integers or decimals, never floats. Time: store UTC instants plus IANA timezone names; compute with a timezone-aware library; never manual offset arithmetic.
- API: versioned under /api/v1, validated input, auth check on every route, typed contracts, so a browser extension can reuse it later.
- Small focused changes. Reuse before creating. Targeted file reads. No unrelated edits. Ask before destructive changes or out-of-scope architectural changes.
- Report in plain text. Report real command output. Never claim a feature works unless it was run and verified.

## Project map (for orientation; the rules above take precedence)

- `src/modules/<module>/domain/` — pure logic (no Next.js, no DB). Unit-tested in `tests/unit`.
- `src/modules/<module>/*.ts` — use cases that take their dependencies (`db`, `mailer`, `now`) explicitly.
- `src/app/api/v1/**/route.ts` — thin HTTP handlers. Every handler is built with `defineRoute(policy, ...)` from
  `src/server/route.ts`, where policy is `public | user | admin | cron`. A test enforces this.
- `src/contracts/v1.ts` — request schemas and response types shared with clients.
- `src/jobs/` — idempotent background jobs, callable from a cron route or a pg-boss worker.
- `src/db/schema.ts` + `drizzle/` — schema and generated SQL migrations (`npm run db:generate`).
- Decisions and reasons: `docs/DECISIONS.md`.
- `src/modules/platforms/domain/` — the eligibility engine (`eligibility.ts`), availability engine (`availability.ts`)
  and read-time verification/staleness (`verification.ts`). Time math uses `temporal-polyfill` (Temporal API).

## Environment: database URLs in the Claude Code web container

The container presets `DATABASE_URL` and `TEST_DATABASE_URL` to Neon hosts. Outbound TCP 5432 is blocked there,
so Neon is unreachable, and these shell variables override `.env`. Start the local Postgres
(`service postgresql start`) and override both on every command that touches the database, e.g.:

```bash
DATABASE_URL=postgres://sweeprewards:sweeprewards@127.0.0.1:5432/sweeprewards_dev \
TEST_DATABASE_URL=postgres://sweeprewards:sweeprewards@127.0.0.1:5432/postgres \
npm test
```
