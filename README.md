# AI Recruitment Assessment Platform

An AI-assisted first-round recruitment platform: candidates register, complete their
profile, upload a resume (parsed automatically), and take a randomized aptitude +
technical assessment. HR reviews scored, AI-summarized results and moves candidates
through a hiring pipeline. Admins manage roles, the question bank, and assessments.
Multi-tenant by design — multiple companies (e.g. Oditech Global, CareerVedas) run on
one deployment with isolated data.

## Scope of this build

This repository implements a working **core foundation**, not the entire universe of
modules described in the original product spec. What's real and tested end-to-end:

- Candidate registration, email OTP verification, JWT session auth, RBAC route
  protection (Candidate / HR / Interviewer / Admin / Super Admin)
- Multi-step candidate profile + resume/photo/gov-ID upload
- PDF resume parsing → skills, education, experience, ATS score, AI executive summary
  (AI-assisted via Anthropic when `ANTHROPIC_API_KEY` is set, deterministic heuristic
  fallback otherwise — never a hard dependency on an API key)
- A config-driven assessment engine: MCQ question bank across Aptitude, Logical
  Reasoning, Verbal Ability, and Technical categories; per-assessment sections with
  weight/question-count/difficulty-mix; **randomized per-candidate question selection**
  so no two candidates get the same test; timed attempts with autosave and
  auto-submit-on-expiry
- A weighted scoring engine + AI-generated candidate report (recommendation,
  risk level, strengths/weaknesses, executive summary)
- HR dashboard: candidate list/filter, hiring funnel, CSV export, candidate detail
  with resume analysis and full assessment history
- Admin console: manage roles, question bank, and assessments
- Prisma/PostgreSQL schema modelling the full domain (companies, users, candidates,
  roles, questions, assessments/sections, attempts, answers, scores, AI reports,
  resume data, audit logs, notifications, OTP, sessions)

### Explicitly out of scope for this pass

The original spec is enormous — AI proctoring (webcam/face/tab-switch monitoring),
live code-execution/coding challenges, AI voice/video interviews, behaviour/loyalty/
integrity/EQ/personality test content, embeddable widget SDK + SSO, WhatsApp
notifications, and full multi-language support are **not implemented**. The schema and
`QuestionCategory` enum already model the categories these would need (`CODING`,
`BEHAVIOUR`, `LOYALTY`, `INTEGRITY`, `EMOTIONAL_INTELLIGENCE`, `PERSONALITY`,
`CULTURAL_FIT`, `COMMUNICATION`), so wiring up a new module is mostly "seed questions
in that category + build the section UI," not a schema rewrite. Treat these as
follow-up work, not silently-broken features.

Known simplifications worth knowing about before relying on this in production:
- Rate limiting is in-memory (single Node process only) — swap for a Redis-backed
  limiter before running more than one instance.
- File storage is local disk under `/uploads`, served through an authenticated route.
  `src/lib/storage.ts` documents the seam for adding an S3 driver.
- RBAC is role-based only (5 fixed roles), not per-permission ACLs.
- Resume parsing only extracts text from PDFs; DOC/DOCX files are stored but not
  parsed.

## Tech stack

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS v4 ·
PostgreSQL · Prisma 7 (driver adapters) · JWT (`jose`) + email OTP auth · Zod ·
Anthropic SDK (optional) · Recharts · Vitest · Docker

## Local setup

Prerequisites: Node.js 22+, PostgreSQL 16+ (or Docker).

```bash
npm install
cp .env.example .env      # fill in DATABASE_URL and JWT secrets at minimum
npx prisma migrate dev    # creates the schema
npm run db:seed           # demo companies, roles, question bank, assessments
npm run dev                # http://localhost:3000
```

Generate strong JWT secrets with `openssl rand -base64 48`.

### Demo accounts (after seeding)

All seeded users share the password `Password123`.

| Company | Admin | HR | Candidate |
|---|---|---|---|
| Oditech Global | `admin@oditech.example` | `hr@oditech.example` | `candidate@oditech.example` |
| CareerVedas | `admin@careervedas.example` | `hr@careervedas.example` | `candidate@careervedas.example` |

New candidates can also self-register at `/register` with organization code
`oditech` or `careervedas` (this maps to `Company.slug`).

### Without an Anthropic API key

The app works fully without one — resume analysis and report summaries fall back to
deterministic heuristics. Set `ANTHROPIC_API_KEY` (and optionally `ANTHROPIC_MODEL`,
default `claude-haiku-4-5`) to enable AI-assisted parsing and summaries.

### Without SMTP configured

Email OTPs are logged to the server console instead of sent, so the auth flow is
fully testable without real email credentials. Set `SMTP_HOST`/`SMTP_PORT`/
`SMTP_USER`/`SMTP_PASSWORD` to send real emails.

## Testing

```bash
npm test          # Vitest — scoring thresholds, resume heuristics, auth primitives
npx tsc --noEmit   # type check
```

Unit tests cover pure logic (scoring thresholds, resume parsing heuristics, password
hashing, OTP generation). API routes and UI flows were verified manually end-to-end
(register → verify → profile → resume upload → take assessment → score → HR review →
admin question/assessment management) via Playwright during development; there is no
automated e2e suite checked in yet.

## Docker

```bash
export JWT_ACCESS_SECRET=$(openssl rand -base64 48)
export JWT_REFRESH_SECRET=$(openssl rand -base64 48)
docker compose up --build
```

This starts PostgreSQL and the app. Run migrations + seed once against the running
containers:

```bash
docker compose exec app npx prisma migrate deploy
docker compose exec app npx prisma db seed
```

## Deployment

- **Vercel**: works for the Next.js app itself, but you need a separately-hosted
  PostgreSQL instance (Vercel Postgres, Neon, RDS, etc.) and persistent file storage
  (Vercel's filesystem is ephemeral — implement the S3 driver in `src/lib/storage.ts`
  before deploying there; local-disk storage will not survive redeploys).
- **AWS / DigitalOcean / any VM**: build the Docker image, run behind an NGINX/Caddy
  reverse proxy with TLS, and mount a persistent volume for `/app/uploads` (already
  wired up in `docker-compose.yml`).
- Run `npx prisma migrate deploy` (not `migrate dev`) against production databases.

## Project structure

```
prisma/schema.prisma        Full data model (companies, users, candidates, roles,
                             questions, assessments/sections, attempts, scores,
                             AI reports, resume data, audit logs, notifications, ...)
prisma/seed.ts               Idempotent demo data (2 companies, roles, ~90 questions,
                             5 assessments, admin/HR/candidate accounts)
src/lib/auth/                JWT + refresh-token sessions, password hashing, OTP,
                             RBAC helpers
src/lib/resume/              PDF text extraction + heuristic resume parser
src/lib/ai/                  Optional Anthropic-backed resume analysis / report
                             summaries, with deterministic fallbacks
src/lib/assessment/          Randomized question selection, attempt expiry handling
src/lib/scoring/             Weighted scoring engine + AI report generation
src/app/api/                 REST API routes (auth, candidate, admin, HR)
src/app/(candidate|hr|admin) Role-scoped UI, gated by src/proxy.ts (RBAC middleware)
```

## Security notes

- Passwords hashed with bcrypt (cost 12); JWT access tokens are short-lived (15m)
  with rotating refresh tokens tracked server-side (revocable, reuse-detected).
- OTP codes are hashed at rest, rate-limited, and expire after 10 minutes.
- File access (resumes, photos, government IDs) requires authentication and
  ownership/company-membership checks — nothing is served as a static public file.
- All mutating API routes validate input with Zod and enforce RBAC via
  `requireRole()`.
- This has not had a professional security audit — review `src/lib/rate-limit.ts`
  (in-memory, single-instance only) and the local file storage driver before any
  production use with real candidate PII.
