# HireFlow

A production-ready foundation for a job recruitment platform: employers publish
roles, candidates upload resumes and apply, and both sides track every
application through a single pipeline.

This repository contains the **foundation** — project architecture, database
schema, authentication, validation, error handling and the UI kit. Product
features (job CRUD, applications, resume uploads) are built on top of it in
small, reviewable steps; the schema and Server Action helpers they need are
already in place.

---

## Tech stack

| Concern        | Choice                                                  |
| -------------- | ------------------------------------------------------- |
| Framework      | Next.js 16 (App Router, React 19, Turbopack)            |
| Language       | TypeScript (strict)                                     |
| Styling        | Tailwind CSS v4 + shadcn/ui primitives (Radix UI)       |
| Database       | PostgreSQL 17                                           |
| ORM            | Drizzle ORM + Drizzle Kit (SQL migrations)              |
| Authentication | Auth.js v5 (`next-auth@beta`) with the Drizzle adapter  |
| File uploads   | Supabase Storage                                        |
| Forms          | React Hook Form + `@hookform/resolvers`                 |
| Validation     | Zod 4 (shared between client and server)                |
| Icons          | Lucide React                                            |
| Notifications  | Sonner                                                  |

---

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Create your environment file
cp .env.example .env.local        # Windows: copy .env.example .env.local

# 3. Generate an auth secret and paste it into AUTH_SECRET
npx auth secret                   # or: openssl rand -base64 32

# 4. Start PostgreSQL
docker compose up -d              # exposes localhost:5434 by default

# 5. Apply the schema and load development data
npm run db:migrate
npm run db:seed                   # optional but recommended

# 6. Run the app
npm run dev                       # http://localhost:3000
```

Seeded development accounts (`npm run db:seed`, password `Password123`):

| Role       | Email                     |
| ---------- | ------------------------- |
| Admin      | `admin@hireflow.dev`      |
| Employer   | `priya@northwindlabs.dev` |
| Employer   | `marcus@blueharbor.dev`   |
| Job seeker | `sam@hireflow.dev`        |
| Job seeker | `lena@hireflow.dev`       |
| Job seeker | `tomas@hireflow.dev`      |

The seed is idempotent: running it twice does not create duplicate users,
profiles, jobs, applications, saved jobs or reviews. It covers every table —
6 users, 2 employer profiles, 3 job seeker profiles, 10 skills, 4 jobs with
skill links, 4 applications, 3 saved jobs, notifications and 2 reviews.

> Seed data only bootstraps your local database. The application never reads
> fixtures or mocks — every screen queries PostgreSQL.

---

## Environment variables

Copy `.env.example` to `.env.local` and fill in the values.

| Variable                        | Scope  | Required | Description                                                         |
| ------------------------------- | ------ | -------- | ------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`           | public | yes      | Base URL of the app (`http://localhost:3000` in development).       |
| `DATABASE_URL`                  | server | yes      | PostgreSQL connection string (pooled if using Supabase/Neon).       |
| `AUTH_SECRET`                   | server | yes      | Auth.js signing secret, at least 32 chars. `npx auth secret` makes it. |
| `AUTH_TRUST_HOST`               | server | no       | Set `true` when running behind a proxy or in containers.             |
| `NEXT_PUBLIC_SUPABASE_URL`      | public | no\*     | Supabase project URL.                                               |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | no\*     | Supabase anon key (safe for the browser, RLS enforced).             |
| `SUPABASE_SERVICE_ROLE_KEY`     | server | no\*     | Service role key — **server only**, bypasses RLS.                   |
| `SUPABASE_STORAGE_BUCKET`       | server | no       | Bucket for resumes/logos (default `hireflow-uploads`).              |

\* Required only for file uploads. Empty values are treated as "not
configured"; the rest of the app runs without them.

Never commit `.env.local`. `.gitignore` ignores every `.env*` file except
`.env.example`.

---

## Database setup

### Option A — local PostgreSQL (Docker)

`docker-compose.yml` runs PostgreSQL 17 on host port **5434** (chosen to avoid
clashes with other local databases) and matches the `DATABASE_URL` shipped in
`.env.example`:

```
DATABASE_URL=postgresql://hireflow:hireflow@localhost:5434/hireflow
```

```bash
docker compose up -d       # start
docker compose ps          # health check should report "healthy"
docker compose down        # stop (data persists in the named volume)
```

### Option B — hosted PostgreSQL (Supabase / Neon / RDS)

1. Copy the **pooled** connection string into `DATABASE_URL` (append
   `?sslmode=require` if your provider asks for it).
2. Verify it before doing anything else:

   ```bash
   npm run db:check     # prints DNS + TCP + credential diagnostics
   ```

3. Apply the schema and seed: `npm run db:migrate && npm run db:seed`.

> **Supabase gotcha — use the pooler, not `db.<ref>.supabase.co`.**
> Supabase's *direct* host publishes **only an IPv6 (AAAA)** record. On an
> IPv4-only network (or where the resolver refuses AAAA queries) Node fails with
> `getaddrinfo ENOTFOUND`, which looks like a credentials problem but is not.
> The pooler hosts (`aws-0-<region>.pooler.supabase.com`) are dual-stack.
> `npm run db:check` tests the configured URL, walks every pooler region, and
> prints the exact working string:
>
> ```bash
> npm run db:check            # diagnose
> npm run db:check -- --write # also rewrite DATABASE_URL in .env.local
> ```
>
> The pooler username is `<db-user>.<project-ref>`, e.g.
> `postgres.wjutkljszorczilttrol`, and the port stays `5432`.

### Schema workflow

Drizzle is the source of truth (`lib/db/schema.ts`); migrations are committed SQL
files under `drizzle/`.

```bash
npm run db:generate   # generate SQL from schema changes
npm run db:migrate    # apply pending migrations
npm run db:check      # diagnose DATABASE_URL connectivity
npm run db:push       # push schema directly (prototyping only)
npm run db:studio     # browse data in Drizzle Studio
npm run db:seed       # insert development data (idempotent)
```

`db:migrate` runs **`scripts/migrate.mts`**, which uses Drizzle's programmatic
migrator rather than the `drizzle-kit migrate` CLI. Both apply the same SQL, but
the script is non-interactive, exits with a proper status code, and prints
actionable hints (missing Docker, IPv6-only host, bad password) when the
connection fails — see `scripts/connection-hint.ts`. `drizzle-kit generate` is
unchanged.

If a migration is only partially applied (for example the process was killed),
reset the database and re-apply — the schema is created from a single baseline
migration:

```bash
docker exec -e PGPASSWORD=hireflow hireflow-postgres \
  psql -U hireflow -d hireflow -c 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;'
npm run db:migrate && npm run db:seed
```

### Tables

Three roles: **admin**, **employer**, **job seeker** (`user_role` enum). Admin
accounts are provisioned by operators and have no profile row.

| Table                 | Purpose                                                                  |
| --------------------- | ------------------------------------------------------------------------ |
| `users`               | Identity + role. `password_hash` is a bcrypt digest, never plain text.    |
| `accounts`            | Auth.js OAuth accounts.                                                   |
| `sessions`            | Auth.js database sessions (JWT is the active strategy).                    |
| `verification_tokens` | Auth.js e-mail verification tokens.                                       |
| `employer_profiles`   | 1:1 with an employer user — company name, logo, industry, size, location. |
| `job_seeker_profiles` | 1:1 with a job seeker — title, bio, skills, experience, resume/LinkedIn.  |
| `jobs`                | Postings: requirements, responsibilities, salary range, deadline, status. |
| `applications`        | One row per (job, applicant); status pipeline from `pending` → `hired`.    |
| `saved_jobs`          | Bookmarks; unique per (user, job).                                        |
| `notifications`       | Per-user inbox with a `notification_type` and `is_read` flag.             |
| `skills`              | Skill catalogue (case-insensitive unique names).                          |
| `job_skills`          | M:N between `jobs` and `skills`.                                          |
| `candidate_skills`    | M:N between job seeker users and `skills`.                                |
| `employer_reviews`    | 1–5 star reviews; one per (employer, reviewer), no self-reviews.          |

### Enums

| Enum                  | Values                                                                              |
| --------------------- | ----------------------------------------------------------------------------------- |
| `user_role`           | `admin`, `employer`, `job_seeker`                                                   |
| `job_status`          | `draft`, `published`, `closed`, `expired`                                           |
| `employment_type`     | `full_time`, `part_time`, `contract`, `internship`, `temporary`                     |
| `experience_level`    | `intern`, `entry`, `mid`, `senior`, `lead`, `executive`                             |
| `application_status`  | `pending`, `reviewing`, `shortlisted`, `interviewing`, `offered`, `hired`, `rejected`, `withdrawn` |
| `notification_type`   | `application_received`, `application_status_changed`, `job_posted`, `review_received`, `system` |

TypeScript types are generated from the same enums
(`schema.UserRole`, `schema.JobStatus`, …), so the database and the app cannot
drift apart.

### Integrity rules enforced by the database

| Rule                                    | Mechanism                                          |
| --------------------------------------- | -------------------------------------------------- |
| One profile per user per role           | `UNIQUE (user_id)` on both profile tables          |
| No duplicate applications               | `UNIQUE (job_id, applicant_id)`                    |
| No duplicate saved jobs                 | `UNIQUE (user_id, job_id)`                         |
| One review per employer/reviewer        | `UNIQUE (employer_id, reviewer_id)`                |
| No self-reviews                         | `CHECK (employer_id <> reviewer_id)`               |
| Rating is 1–5                           | `CHECK (rating BETWEEN 1 AND 5)`                   |
| Salary range is coherent                | `CHECK (salary_min <= salary_max)`                 |
| Salary values are non-negative          | `CHECK (… >= 0)`                                   |
| Currency is a 3-letter ISO code         | `CHECK (salary_currency ~ '^[A-Z]{3}$')`           |
| Case-insensitive unique e-mails         | Unique index on `lower(email)`                     |
| Case-insensitive unique skill names     | Unique index on `lower(name)`                      |
| Deleting a user removes their data       | `ON DELETE CASCADE` on all user-owned tables       |
| Deleting a job removes its applications | `ON DELETE CASCADE` on `applications.job_id`       |

### Supabase Storage (uploads)

Your project URL, anon key, service-role key and private bucket
(`SUPABASE_STORAGE_BUCKET`) are what `lib/storage/supabase.ts` uses. Uploads run
in Server Actions with the service role — the key never reaches the browser.
Suggested object layout inside the bucket:

```
resumes/<userId>/<timestamp>-<filename>
logos/<userId>/<filename>
```

Verified working: upload → delete round-trip against the configured bucket.

---

## Project structure

```
.
├── app/
│   ├── (auth)/                 # Route group: sign-in / sign-up (no site chrome)
│   │   ├── layout.tsx          # Split-screen auth shell
│   │   ├── sign-in/page.tsx
│   │   └── sign-up/page.tsx
│   ├── (marketing)/            # Route group: public pages with header/footer
│   │   ├── layout.tsx
│   │   ├── error.tsx
│   │   └── page.tsx            # Landing page
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts   # Auth.js handlers
│   │   └── health/route.ts               # DB-backed readiness probe
│   ├── dashboard/page.tsx      # Authenticated area (proxy-protected)
│   ├── layout.tsx              # Root layout: fonts, metadata, toast provider
│   ├── error.tsx / not-found.tsx / globals.css
├── actions/                    # Server Actions ("use server")
│   ├── auth.ts                 # signUpAction
│   └── session.ts              # signInAction, signOutAction
├── components/
│   ├── ui/                     # shadcn/ui primitives
│   ├── auth/                   # Sign-in / sign-up forms
│   ├── forms/                  # Shared form primitive (FormField)
│   ├── layout/                 # Site header & footer
│   ├── logo.tsx
│   └── providers.tsx
├── hooks/
│   └── use-action-form.ts      # React Hook Form + Zod + Server Action glue
├── lib/
│   ├── db/
│   │   ├── index.ts            # Drizzle client (cached connection pool)
│   │   └── schema.ts           # Tables, enums, relations, inferred types
│   ├── auth/
│   │   ├── index.ts            # Auth.js configuration
│   │   ├── session.ts          # getSession / requireUser / requireRole
│   │   └── password.ts         # bcrypt hashing
│   ├── validations/            # Zod schemas (auth, job, profile, …)
│   ├── storage/supabase.ts     # Server-only Supabase client
│   ├── errors.ts               # AppError, ActionResult, withAction
│   ├── env.ts                  # Validated environment access
│   ├── logger.ts               # Structured logger
│   └── utils.ts                # cn()
├── types/
│   ├── index.ts                # Shared serializable view models
│   └── next-auth.d.ts          # Session/JWT augmentation (id, role)
├── drizzle/                    # Migrations + seed script
├── scripts/migrate.mts         # Programmatic migration runner
├── proxy.ts                    # Next.js 16 route protection (was middleware.ts)
├── drizzle.config.ts
└── components.json             # shadcn/ui configuration
```

### Architectural conventions

- **Separation of concerns** — pages render, `actions/` mutate, `lib/` holds
  infrastructure, `components/ui` holds style-only primitives.
- **Server-first** — components are Server Components unless they need
  interactivity; `"use client"` is opt-in and kept at the leaves.
- **Route groups** keep URLs clean: `(marketing)` and `(auth)` do not appear in
  paths.
- **One schema per form** in `lib/validations` is imported by both the form and
  the Server Action, so client and server validation can never drift.
- **Typed routes** (`typedRoutes: true`) make `<Link href>` values compile-time
  checked.

---

## Validation

All request payloads are Zod schemas in `lib/validations/`:

| Module           | Exports                                                     |
| ---------------- | ----------------------------------------------------------- |
| `common.ts`      | `uuidSchema` (re-export), `slugSchema`, `paginationSchema`  |
| `auth.ts`        | `SIGN_UP_ROLES`, `signInSchema`, `signUpSchema`, `passwordSchema` |
| `job.ts`         | `jobSchema`, `createJobSchema`, `updateJobSchema`, `jobSearchSchema` |
| `application.ts` | `applyToJobSchema`, `updateApplicationStatusSchema`         |
| `company.ts`     | `COMPANY_SIZES`, `employerProfileSchema`                    |
| `profile.ts`     | `jobSeekerProfileSchema`, `employerReviewSchema`            |
| `resume.ts`      | `resumeMetadataSchema`, upload limits (`MAX_RESUME_BYTES`)  |

---

## Database relationships

```
                       ┌───────────────┐
                       │     users     │  role: admin | employer | job_seeker
                       └───────┬───────┘
            1:1 (employer)     │     1:1 (job seeker)
        ┌──────────────────────┴───────────────────────┐
        ▼                                              ▼
┌────────────────────┐                       ┌──────────────────────┐
│ employer_profiles  │                       │ job_seeker_profiles  │
│ UNIQUE (user_id)   │                       │ UNIQUE (user_id)     │
└─────────┬──────────┘                       └──────────┬───────────┘
          │ 1:N (jobs.employer_id → users.id)           │ M:N
          ▼                                             ▼
     ┌─────────┐                              ┌──────────────────┐
     │  jobs   │◄─────────── job_skills ─────►│      skills      │
     └────┬────┘             (M:N)             └────────┬─────────┘
          │ 1:N                                         │ M:N
          ├────────────────► applications ◄──────────────┘
          │                  UNIQUE (job_id, applicant_id)
          ├────────────────► saved_jobs    UNIQUE (user_id, job_id)
          │
          └────────────────► notifications (1:N per user)
                           employer_reviews (employer + reviewer → users)
```

**One-to-one (1:1)**

- `employer_profiles.user_id → users.id` and
  `job_seeker_profiles.user_id → users.id`, both `UNIQUE` and `NOT NULL`.
  A user has *at most one* profile per role, and the database — not application
  code — prevents duplicate profile records. Admins have no profile row.
- In Drizzle these are declared as `users.employerProfile` /
  `users.jobSeekerProfile` (`relations(..., one(...))`).

**One-to-many (1:N)**

| Parent | Child | FK | On delete |
| ------ | ----- | -- | --------- |
| `users` | `jobs` | `jobs.employer_id` | CASCADE (delete employer → their postings) |
| `users` | `applications` | `applications.applicant_id` | CASCADE |
| `users` | `saved_jobs` | `saved_jobs.user_id` | CASCADE |
| `users` | `notifications` | `notifications.user_id` | CASCADE |
| `users` | `employer_reviews` | `employer_id`, `reviewer_id` | CASCADE |
| `jobs` | `applications` | `applications.job_id` | CASCADE (delete job → its applications) |
| `users` | `accounts` / `sessions` | `user_id` | CASCADE (Auth.js) |

`jobs.employer_id` references **`users.id`**, not the profile table: ownership is
a property of the account and survives profile edits. Company details are read
through `employer_profiles` (join on `user_id`).

**Many-to-many (M:N)**

- `job_skills (job_id, skill_id)` — composite primary key.
- `candidate_skills (candidate_id, skill_id)` — composite primary key; cascades
  from `users` and `skills`.
- Both link tables have a reverse index on `skill_id` so "all jobs needing
  TypeScript" is indexed in both directions.

**Duplicate prevention**

| Pair | Constraint |
| ---- | ---------- |
| One application per job per applicant | `UNIQUE (job_id, applicant_id)` |
| One save per user per job | `UNIQUE (user_id, job_id)` |
| One profile per user | `UNIQUE (user_id)` on both profile tables |
| One review per employer per reviewer | `UNIQUE (employer_id, reviewer_id)` |

Because these are real constraints, a Server Action can attempt the insert and
translate a unique violation (`23505`) into a `CONFLICT` `ActionResult` instead
of doing a racy read-then-write.

**Indexes**

Indexes exist for the queries the product actually runs: `jobs(status,
created_at)` for the job board, `jobs(employer_id)` for the employer dashboard,
`applications(applicant_id, applied_at)` for "my applications",
`applications(job_id, status)` for the applicant pipeline,
`notifications(user_id, is_read)` for the unread badge, plus role/category/
experience/skill lookup indexes.

---

## Error handling

`lib/errors.ts` is the single source of truth:

- **`AppError`** — a typed error (`code`, HTTP `status`, optional
  `fieldErrors`) that is safe to show to users. Helpers: `errors.validation`,
  `errors.unauthenticated`, `errors.forbidden`, `errors.notFound`,
  `errors.conflict`, `errors.storage`, `errors.database`, `errors.internal`.
- **`ActionResult<T>`** — the discriminated union every Server Action returns.
  No action throws into the React tree; the UI switches on `success`.
- **`withAction(handler)`** — wraps an action body and converts anything thrown
  (Zod errors, `AppError`, driver errors) into an `ActionResult`. Unexpected
  errors are logged and replaced with a generic message.

```ts
export const createJob = withAction<JobInput, { id: string }>(
  async (input) => {
    const user = await requireRole("employer");
    const data = jobSchema.parse(input);
    // ...persist with Drizzle
    return { id };
  },
  { action: "createJob" },
);
```

UI side: `useActionForm` maps `fieldErrors` back onto React Hook Form fields
and surfaces everything else as a toast. `app/error.tsx`,
`app/(marketing)/error.tsx` and `app/not-found.tsx` handle render-time
failures.

---

## Authentication & authorization

- **Auth.js v5** with a **JWT session strategy** (required for credentials
  sign-in) and the **Drizzle adapter** wired up, so OAuth providers and email
  verification can be added without a migration.
- Passwords are hashed with **bcrypt** (cost 12) in `lib/auth/password.ts`;
  `users.password_hash` stores only the digest.
- Public sign-up offers **employer** and **job seeker** roles only
  (`SIGN_UP_ROLES`); `admin` accounts are provisioned by operators.
- `proxy.ts` (Next.js 16's replacement for `middleware.ts`) redirects
  unauthenticated requests to `/sign-in?next=…` for `/dashboard` and
  `/employer`, and sends signed-in users away from the auth pages.
- `lib/auth/session.ts` exposes `getSession()`, `requireSession()` (redirects),
  and `requireUser()` / `requireRole("employer", "admin")` (throw `AppError` for
  Server Actions).
- The session is typed in `types/next-auth.d.ts`: `session.user.id` and
  `session.user.role` are always available.

---

## Scripts

| Command               | Description                                  |
| --------------------- | -------------------------------------------- |
| `npm run dev`         | Start the dev server (Turbopack)             |
| `npm run build`       | Production build                             |
| `npm run start`       | Serve the production build                   |
| `npm run lint`        | ESLint                                       |
| `npm run typecheck`   | `tsc --noEmit`                               |
| `npm run db:generate` | Generate SQL migrations from the schema      |
| `npm run db:migrate`  | Apply pending migrations                     |
| `npm run db:push`     | Push schema without migrations (prototyping) |
| `npm run db:studio`   | Drizzle Studio                               |
| `npm run db:seed`     | Load development bootstrap data              |

---

## Verifying the setup

```bash
npm run typecheck      # no type errors
npm run lint           # no lint errors
curl http://localhost:3000/api/health
# {"status":"ok","checks":{"database":"up"},...}
```

Then sign in at `/sign-in` with a seeded account and confirm you land on
`/dashboard`.

---

## Design system

A modern SaaS look built on shadcn/ui's CSS-variable theme:

- **Tokens** (`app/globals.css`): `--background`, `--card`, `--primary`,
  `--muted`, `--destructive`, `--success`, chart colors and a `--radius` scale.
  Light and dark palettes are both defined.
- **Primitives** (`components/ui`): Button, Input, Textarea, Label, Card, Badge,
  Alert, Avatar, Select, Separator and Skeleton — all keyboard accessible with
  visible focus rings.
- **Layout**: a `container-page` utility for consistent gutters, a sticky header
  with backdrop blur, and responsive grids from `sm` → `lg`.
- **Accessibility**: labelled controls, `aria-invalid` / `aria-describedby`
  wiring in `FormField`, `role="alert"` on errors, semantic landmarks and
  reduced-motion-safe transitions.

### Adding components

```bash
npx shadcn@latest add <component>
```

`components.json` points at `app/globals.css`, `@/components`, `@/lib/utils` and
`@/hooks`, so generated files land in the existing structure.

---

## Remaining configuration (next steps)

These are intentionally **not** built yet — the foundation must stay verifiable
in small increments:

1. **Employer onboarding** — Server Action upserting `employer_profiles` with
   `employerProfileSchema` (safe: `user_id` is unique).
2. **Job seeker onboarding** — upsert `job_seeker_profiles` and sync
   `candidate_skills` from `jobSeekerProfileSchema.skills`.
3. **Job CRUD** — `jobSchema` → `jobs` + `job_skills`; the public board reads
   `status = 'published'` and ignores past `deadline`.
4. **Applications** — `applyToJobSchema`; map Postgres `23505` on
   `applications_job_applicant_unique` to a `CONFLICT` result, then employer
   status transitions via `updateApplicationStatusSchema`.
5. **Resume uploads** — Server Action combining `resumeMetadataSchema`,
   `getSupabaseAdmin()` and the private bucket; store the object path in
   `job_seeker_profiles.resume_url`.
6. **Saved jobs & notifications** — toggle inserts into `saved_jobs`, and write
   `notifications` rows inside the same transaction as status changes.
7. **Reviews** — `employerReviewSchema` → `employer_reviews` (unique pair and
   rating/self-review checks already protect the data).
8. **OAuth providers** — add GitHub/Google to `lib/auth/index.ts` (the adapter is
   already configured).
9. **Observability** — swap the `logger` transport for Sentry/Axiom and add rate
   limiting on auth actions.
10. **Testing** — Vitest for validation/action units, Playwright for auth flows.
11. **Deployment** — set production env vars, run `db:migrate` in CI, then serve
    with `npm run build && npm run start`.

---

## Security notes

- No secrets are committed: `.env.local` is git-ignored and `.env.example`
  contains placeholders only.
- `SUPABASE_SERVICE_ROLE_KEY` is only read inside `lib/storage/supabase.ts`,
  which imports `server-only`, so it can never reach the client bundle.
- Server Actions re-validate every payload with Zod and re-check authorization
  with `requireUser()` / `requireRole()` — the proxy is a convenience layer, not
  the security boundary.
- Sign-in errors are deliberately generic ("Incorrect email or password") to
  avoid account enumeration; registration does report a duplicate email, which is
  surfaced on the field so the user can act on it.
