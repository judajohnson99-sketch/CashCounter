# Decisions

One line of reasoning per choice. Newest at the bottom.

## Phase 1 — Foundation

| Area | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16 App Router, React 19, TypeScript | One deployable for UI and API; mainstream; runs on Node or serverless. |
| Architecture | Modular monolith: `src/modules/*` with pure `domain/` code; thin route handlers | Business rules stay framework-free and unit-testable. |
| Database | PostgreSQL 16 via `DATABASE_URL` | Required; local Postgres runs in this environment (Docker daemon is not available here). |
| ORM | Drizzle ORM + drizzle-kit, `postgres` (postgres.js) driver | Typed schema, plain SQL migrations committed to git, no codegen step at runtime, small serverless footprint. |
| Migrations | Generated SQL in `drizzle/`, applied by `npm run db:migrate` (drizzle migrator) | Reviewable SQL; the same code path is used by tests. |
| Styling | Tailwind CSS 4 | Default for the stack; no component library needed yet. |
| PWA | Web app manifest + SVG monogram icon | Installable shell now. A service worker (offline) is deferred until there is content worth caching. |
| Unit/integration tests | Vitest; global setup creates a throwaway database per run, migrates it from empty, drops it after | Tests never touch dev data; migrations are exercised every run. |
| Integration style | Tests call the real route handlers with `Request` objects and a cookie-jar test client | Exercises CSRF, cookies, validation and auth policy without a server. |
| E2E | Playwright (desktop + Pixel 7), `scripts/e2e-server.ts` starts `next start` on its own throwaway database | Same isolation rule as unit/integration tests. |
| Password hashing | argon2id via `@node-rs/argon2`, m=19456 KiB, t=2, p=1 | OWASP minimum for argon2id; prebuilt binaries, no node-gyp. |
| Sessions | Random 256-bit token in an httpOnly, SameSite=Lax cookie (`__Host-` + Secure over https); only its SHA-256 is stored | A DB leak does not leak usable sessions; server-side revocation is a row delete. |
| Session lifetime | 30 days, sliding renewal when under 15 days remain (renewed by API calls) | Low friction with bounded lifetime. Server components check without renewing because they cannot set cookies. |
| CSRF | Double-submit token (`GET /api/v1/auth/csrf`, header `x-csrf-token`) + Origin and Sec-Fetch-Site checks on every mutating request, including login and logout | Defense in depth on top of SameSite=Lax. |
| Rate limiting | Fixed-window counters in a Postgres table, atomic upsert; subjects (IP, email, user id) stored hashed | Works across serverless instances with no extra infrastructure. Limits live in `domain/policy.ts`. |
| Client IP | `X-Forwarded-For` is trusted only when `TRUST_PROXY=true` | Prevents spoofing IPs to dodge per-IP limits when not behind a proxy. |
| Account enumeration | Login and password-reset request answer identically for unknown emails; unknown-email login runs a dummy argon2 verify | Limits probing. Registration does return 409 for a taken email (usability trade-off, rate-limited). |
| Password reset | Single-use token (SHA-256 stored), 1 hour, newest link only; success revokes all sessions | Standard, minimal. |
| Password change | Requires current password; revokes all sessions and issues a fresh one to the current browser | Kicks out anyone holding an old session. |
| Email change | Requires current password; revokes other sessions; notifies the old address | Account-takeover signal for the real owner. No verification of the new address yet (no email-verification feature in Phase 1). |
| Account deletion | Hard delete confirmed by password and typing DELETE; FK `ON DELETE CASCADE` removes sessions and reset tokens | Requirement; cascade is enforced by the database, not app code. |
| Roles | `user`/`admin` enum; signup schema is strict so `role` cannot be sent; admins only via `npm run admin:create` | Requirement. |
| Route auth | Every route uses `defineRoute(policy)`; a test fails if a route file exports a raw handler or lives outside `/api/v1` | Makes "auth check on every route" structural, not a convention. |
| Mailer | `Mailer` interface: console (dev), SMTP (nodemailer) or Resend (HTTP), chosen by `MAIL_DRIVER`; in-memory mailer in tests | Requirement; providers swap with no code change. |
| Background jobs | Plain idempotent functions in `src/jobs/`, exposed via `/api/v1/cron/*` guarded by `Authorization: Bearer CRON_SECRET` | Works on serverless cron; a pg-boss worker can call the same functions later. pg-boss is not installed until a job needs it. |
| Time | UTC instants (`timestamptz`) only in Phase 1 | No local-time computation is needed yet. A timezone-aware library (Temporal polyfill or `@date-fns/tz`) will be chosen when the first IANA-zone computation appears; no manual offset arithmetic. |
| Money | No amounts in Phase 1 | When added: integer minor units or Postgres `numeric`, never floats. |
| TypeScript | 6.0.x | `eslint-config-next` 16.5 peers on `typescript <6.1`; 7.x would need `--legacy-peer-deps`. |

## Environment notes (Claude Code on the web, Phase 1)

- Node 22.23, npm 10.9; local PostgreSQL 16 can be started with `service postgresql start`.
- Docker CLI exists but no daemon is running.
- The session environment presets `DATABASE_URL` and `TEST_DATABASE_URL` to Neon hosts. Outbound TCP 5432 is refused here (only HTTPS passes the proxy), so this session overrides both with local Postgres URLs on the command line.
- Outbound HTTPS works (npm registry, PyPI, arbitrary sites), so web fetch for Phase 2B is available.
- Preinstalled Chromium is revision 1243; the project's Playwright 1.66 expects 1259. Set `PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium` here.
- `npm audit` reports 4 moderate advisories, all in `drizzle-kit`'s dev-only esbuild dependency (dev server CORS issue; drizzle-kit does not run a dev server). Not shipped to production.

## Phase 2A — Platform schema and engines

| Area | Choice | Why |
| --- | --- | --- |
| Time library | `temporal-polyfill` (TC39 Temporal API) | Timezone-aware, explicit DST disambiguation, will become native. |
| Skipped/repeated reset times | Temporal "compatible" disambiguation: a reset in a skipped hour moves forward by the gap; in a repeated hour it fires at the first occurrence only | Matches RFC 5545 calendar behaviour; a window never resets twice in one night. Tested for New York and Santiago (DST at midnight). |
| Rolling interval | Elapsed time (instant + minutes), not wall clock | "24 hours after your last claim" is elapsed time; across DST the wall-clock time shifts by an hour, which the display shows. |
| Availability states | FIXED_DAILY: AVAILABLE_NOW / COLLECTED. ROLLING: AVAILABLE_NOW / UPCOMING. UNKNOWN for UNKNOWN resets and any missing/invalid field | Reminders are only possible when `canScheduleReminder` is true, i.e. a time was computed from documented data. |
| Claims in the future | Ignored | A claim after `now` is bad data and must not mark a reward collected. |
| Enums | Domain constant arrays (`src/modules/platforms/domain/types.ts`) feed `pgEnum` | Engines and database cannot drift. |
| OUTDATED | Not a storable enum value; derived at read time from `last_verified_at` vs `PLATFORM_STALE_AFTER_DAYS` (default 90). Never-verified rows keep their stored status but are flagged stale | The stored status is never overwritten. |
| VERIFIED integrity | CHECK: VERIFIED / PARTIALLY_VERIFIED require `last_verified_at` | A verification without a date cannot age. |
| Provenance links | One join table per record type (`*_sources`), cascade on record delete, RESTRICT on source delete | Real FKs; a cited source cannot disappear. The "at least one source" rule is enforced by the engine (unsourced rows are ignored with reason `IGNORED_UNSOURCED`) and will be enforced on write in Phase 5. |
| State rule timing | `effective_from` / `effective_until` as instants (not dates) | A date has no meaning without a zone and US states span zones; the editor resolves the source's local date to an instant once. `effective_until` retires superseded rows without deleting them, otherwise "most restrictive wins" would keep an old restriction alive forever. |
| Row statuses | state_rule rows assert AVAILABLE, PARTIALLY_AVAILABLE or RESTRICTED; absence of a row is UNKNOWN | UNKNOWN is never stored as if it were data. |
| Reset field integrity | CHECK: FIXED_DAILY needs time and zone; ROLLING needs interval > 0; UNKNOWN must have no time, zone or interval | A guessed time cannot be stored on an UNKNOWN rule. |
| Amounts | `numeric` (strings in TypeScript) | Never floats. |
| Jurisdictions | 50 states + DC inserted by migration 0002 (USPS codes) | Reference data, not operator facts; FK target for state rules. |
| Audit log | Table only (`entity_type`, `entity_id`, `field`, previous/new jsonb, editor FK set null + `editor_label`, source FK) | Phase 5 adds the workflow; history survives editor account deletion. |

### Eligibility precedence: two fixes to the specified rules

The specified order was: REGISTRATION RESTRICTED -> RESTRICTED; all five AVAILABLE -> AVAILABLE;
REGISTRATION UNKNOWN or all five UNKNOWN -> UNKNOWN; anything else -> PARTIALLY_AVAILABLE.
Two cases fell into "anything else" and overstated availability:

- **Fix A**: registration open, all four other checks RESTRICTED -> now RESTRICTED (`ONLY_REGISTRATION_OPEN`).
  You can make an account but can use nothing.
- **Fix B**: registration open, no other check AVAILABLE or PARTIALLY_AVAILABLE (a mix of RESTRICTED and UNKNOWN,
  or all UNKNOWN) -> now UNKNOWN (`NOTHING_KNOWN_BEYOND_REGISTRATION`). Otherwise "we only know sign-up works"
  became a positive availability claim, against "UNKNOWN is never AVAILABLE".

"All five UNKNOWN" is already covered by "REGISTRATION UNKNOWN". An exhaustive test over all 1,024 combinations
checks that overall AVAILABLE happens only when all five checks are AVAILABLE.

### Open question for later phases

`state_rules.platform_id` is required, as specified, so a state law that applies to every platform is stored once
per platform. If that gets repetitive, a nullable `platform_id` meaning "all platforms" would be a small change.

## Phase 2B — Research and seed

| Area | Choice | Why |
| --- | --- | --- |
| Seed format | One JSON file per platform in `db/seed/platforms/<slug>.json`, validated by `src/modules/platforms/domain/seed-schema.ts` (zod) | Plain data, reviewable in a diff; platform names stay out of application code. |
| Seed rules enforced by schema | Every record cites a source declared in its file; VERIFIED needs a date and an official or regulator source; THIRD_PARTY_REPORTED needs a third-party or news source; STATE_LAW rows need a REGULATOR source; amounts are decimal strings; reset fields match the reset type; unknown fields are rejected | The research rules become machine checks, not conventions. |
| Idempotency | Platforms upsert by slug, sources by URL; child records get a deterministic UUID from (slug, section, key) and upsert by id; their source links are replaced to match the file | Re-running never duplicates, ids stay stable for later foreign keys (claims). |
| Rows not in the seed file | Never deleted; counted and reported as "unmanaged" | Admin edits arriving in Phase 5 must not be wiped by a seed run. Removing a seeded record is a deliberate manual step. |
| Platform-level facts | Migration 0003 adds `legal_entity`, `operational_notice`, provenance columns and `platform_sources` to `platforms` | "Every operator fact needs a source URL and a verification date" applies to the operator entity and to shutdown or state-exit notices too. |
| Unknown | A fact that could not be confirmed is a null field or a missing record; a state with no row is UNKNOWN | Same rule as Phase 2A. Gaps are listed in `docs/RESEARCH_REPORT.md`. |
| Operator affiliate programs | Recorded in the research report only; `affiliate_info` stays empty | That table is for our own sponsored links, which do not exist yet. |

## Phase 3 — Directory UI and per-user tracking

| Area | Choice | Why |
| --- | --- | --- |
| User data | Migration 0004: `user_profiles` (home state, IANA zone), `reward_claims` (user's own "collected" marks, server timestamp), `balance_entries` (numeric, history kept) — all cascade on user delete | Kept apart from auth's `users` table; deleting an account removes every personal record. |
| Directory reads | `GET /platforms` and `/platforms/{slug}` are `public`, personalized when a session cookie is valid; signed-out reads are rate limited per IP | Platform facts are public information and a public directory helps people check eligibility before signing up. |
| Order | Eligibility in the viewer's state (available, partial, unknown, restricted), then name. `orderPlatforms` takes no sponsorship input | CLAUDE.md: affiliate links never affect ordering. A unit test checks it. |
| Claims | Only active `DAILY_BONUS` rules can be marked; a second mark within 60 s is a 409; claim time is the server clock, never client input | Prevents double clicks and back-dated records. The user collects on the operator's site; we only record that they said so. |
| Balances | Decimal strings `^(0|[1-9]\d{0,11})(\.\d{1,4})?$`, stored as `numeric(18,4)`, labelled "Recorded by you" | No floats; balances can never be shown as verified. |
| Unknown display | No state rule → "Not confirmed"; unknown amount → "Amount not confirmed"; unknown reset → "Reset time not confirmed", no next time | UNKNOWN is never AVAILABLE and nothing is defaulted. |
| External links | Rendered only if `http(s)` without credentials (`safeExternalUrl`); official links `rel="noopener noreferrer"`, sponsored `rel="sponsored noopener noreferrer nofollow"` | A bad stored URL can never become a `javascript:` link. |
| Affiliate links | Set only by the `affiliate:set` CLI: https only, disclosure label must say sponsored/affiliate/partner, one active link per platform (older rows deactivated, not deleted), audited | Real partner URLs must come from the owner; nothing is invented. |
| Security headers | CSP (same-origin only, `frame-ancestors 'none'`, `object-src 'none'`; `'unsafe-inline'` scripts because Next.js inlines bootstrap scripts), COOP, Permissions-Policy; HSTS and `upgrade-insecure-requests` only when `APP_URL` is https at build time | Tightens what the browser will load without breaking http localhost and e2e runs. Nonce-based CSP is a later step. |
| Route params | Handlers built with `defineRoute` receive only the request, so `{slug}`/`{id}` are read from the URL and validated (slug regex, UUID); invalid → 404 | Keeps the single `defineRoute` entry point that the policy test enforces. |
