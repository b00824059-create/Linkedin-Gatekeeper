@AGENTS.md

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — start Next.js dev server
- `npm run build` — production build
- `npm run start` — run production build
- `npm run lint` — ESLint (flat config in `eslint.config.mjs`, extending `eslint-config-next/core-web-vitals` + `/typescript`)
- `npx prisma migrate dev --name <name>` — create + apply a migration locally
- `npx prisma generate` — regenerate the client into `src/generated/prisma` (gitignored — must run after a fresh clone or schema change)
- `npx prisma studio` — inspect the local SQLite DB

There is no test runner configured.

## Architecture

LinkedIn Gatekeeper is a Next.js 16 (App Router) app where each authenticated owner has a `UserProfile` with their own customisable submission form, public profile page, and priority-rules. Auth is **Clerk** (`@clerk/nextjs` v7), wired through `src/proxy.ts` (Next.js 16's `proxy` convention, the renamed `middleware`). The Clerk user → `UserProfile` mapping is on `UserProfile.clerkUserId` and is created lazily by `ensureUserProfile()` (see below) on first visit to a protected page.

### Routes

- `/` — marketing landing. Uses Clerk's `<Show when="signed-in">` / `"signed-out"` to swap nav CTAs.
- `/sign-in/[[...sign-in]]` and `/sign-up/[[...sign-up]]` — Clerk-hosted forms wrapped in a minimal page chrome. The catch-all segment is required by Clerk to handle multi-step flows (verification, MFA, etc.).
- `/u/[slug]` (server) — public profile page. Looks up `UserProfile` by `profileSlug`, parses its `formStructure` JSON, and renders `<DynamicSubmissionForm>` (`src/components/dynamic-submission-form.tsx`). This is the canonical public form (was `/bio/[slug]` pre-auth).
- `/form/[userId]` (server) — legacy hardcoded form variant rendering `<SubmissionForm>` (`src/components/submission-form.tsx`) with branchy stage/affaires/networking/autre fields. Still wired up but superseded by `/u/[slug]`.
- `/api/submissions` — `POST` accepts both form variants (`{ nom, email, objet, userId, details }`), looks up the profile's priority rules, runs scoring, persists the `Submission`. `GET` returns all submissions (no auth scope yet — TODO if exposed publicly).
- `/dashboard` (server, **protected**) — inbox UI. Calls `ensureUserProfile()` then queries submissions scoped to that profile. Driven by `?folder=`, `?type=`, `?id=` search params. Calls `await connection()` to opt out of static prerender.
- `/dashboard/settings/form` (**protected**) — schema editor for `UserProfile.formStructure`. Server action revalidates `/dashboard/settings/form` and `/u/[slug]`.
- `/dashboard/settings/priorities` (**protected**) — editor for `UserProfile.scoringRules`. Server action revalidates `/dashboard/settings/priorities` and `/dashboard`.

### Auth

- `src/proxy.ts` exports `clerkMiddleware()` and protects `/dashboard(.*)` via `auth.protect()`. Note: this is `proxy.ts`, not `middleware.ts` — Next.js 16 renamed the convention and `proxy` cannot use the `edge` runtime (Node only). `clerkMiddleware`'s signature happens to match `NextMiddleware`, so it can be exported as `proxy` directly.
- `src/lib/auth.ts: ensureUserProfile()` is the single entry point used by every protected page. It (1) reads `auth().userId`, redirecting to `/sign-in` when absent, (2) looks up `UserProfile` by `clerkUserId`, (3) lazily creates one with a unique slug derived from the Clerk user's name (via `src/lib/slugify.ts: uniqueProfileSlug`) on first visit. Lazy creation avoids needing a Clerk webhook in dev — every protected route goes through this helper.
- `src/lib/slugify.ts` strips diacritics, lowercases, replaces non-alphanum with `-`, and appends `-2`, `-3`… on collision. Reserve names like `nom`/`email` are not relevant here (those are form-field names, not slugs).
- The migration `20260504162259_add_clerk_user_id` backfills any pre-auth rows with a `__pre_auth_<id>` sentinel; `ensureUserProfile()` will create a fresh row for the real Clerk user (the orphaned pre-auth row stays put, accessible only via direct slug).

### Submission lifecycle

1. Public form (`DynamicSubmissionForm` or legacy `SubmissionForm`) collects values; the dynamic variant validates client-side via a Zod schema built on the fly from `FormFieldSchema[]` (see `src/lib/form-validation.ts: buildZodSchema`).
2. POST to `/api/submissions` with `{ nom, email, objet, userId, details }`. `userId` is the `UserProfile.id` (the bio page resolves slug → id before passing it down).
3. The API splits `details` into known columns (`ecole`, `raisonDemande`, `experience`) and serialises everything else into `metadata` JSON.
4. Scoring runs **twice** and the higher score wins:
   - `computeScore()` in `src/lib/scoring.ts` — static heuristic using weights/keywords/Top-Tier school list from `src/lib/scoring-rules.ts`.
   - `applyPriorityRules()` in `src/lib/priority-rules.ts` — owner-configured rules stored as JSON in `UserProfile.scoringRules`. Each matched rule pushes the score to a floor (`high`=85, `medium`=55, `low`=20).
5. `classify()` in `src/lib/submissions.ts` maps a stored `Submission` to a folder (`prioritaires` / `a_revoir` / `archives`) using `scorePertinence` thresholds (≥70 / ≥30) plus `objet` + `metadata.urgence` overrides. It is the single source of truth for folder assignment — keep it consistent with `PRIORITY_FLOOR` in `priority-rules.ts`.

### Dynamic form schemas (UserProfile.formStructure)

`formStructure` is a JSON-serialised `FormFieldSchema[]` (see `src/lib/form-schema.ts`). Two important properties:

- The default value is duplicated in **two places** — the `@default(...)` on `form_structure` in `prisma/schema.prisma` and `DEFAULT_FORM_CONFIG` in `src/lib/defaultFormConfig.ts`. Update both together.
- `parseFormSchema()` is both the runtime parser and the input sanitiser — server actions call `parseFormSchema(JSON.stringify(input))` to validate before persisting. Same pattern for `parsePriorityRules()`. Don't bypass them.
- `uniqueFieldNames()` derives DOM/form-data keys from labels and reserves `nom`/`email`/`objet`/`userId` so a custom field can never collide with the API contract.

### Prisma client setup (non-default)

This project uses the **Prisma 7 / libsql** stack:

- `prisma.config.ts` (TypeScript config, replaces the old `prisma` block in `package.json`) loads `.env` via `dotenv/config`.
- The generator is `provider = "prisma-client"` (NOT `prisma-client-js`). Generated output is `src/generated/prisma`. Import as `@/generated/prisma/client`.
- `src/lib/prisma.ts` instantiates the client through `@prisma/adapter-libsql` (`PrismaLibSql`) using `DATABASE_URL` (`file:./prisma/dev.db`). Always import `prisma` from `@/lib/prisma`. The dev-mode singleton has a staleness check that re-creates the client if expected models are missing — handy after `prisma generate`, but it means a missing model will silently rebuild rather than throw.
- `Submission.userId` is a real FK to `UserProfile.id` with `onDelete: Cascade`. `UserProfile.clerkUserId` is unique and is the join key to Clerk's user records. Prisma fields are camelCase; columns are snake_case via `@map(...)` (e.g. `raisonDemande` → `raison_demande`, `clerkUserId` → `clerk_user_id`).

## Conventions

- Path alias `@/*` → `src/*` (`tsconfig.json`).
- shadcn aliases (`components.json`): style `base-nova`, base color `neutral`, icons `lucide`. Components are React Server Components by default — only add `"use client"` when needed.
- UI primitives sit on `@base-ui/react` plus `class-variance-authority` for variants and `cn()` from `@/lib/utils`. Animations use `motion/react`.
- Tailwind v4 with `@tailwindcss/postcss`; theme lives in `src/app/globals.css` via CSS variables (no `tailwind.config`).
- All user-facing copy is in **French** — labels, statuses, error messages, folder names, badges. Match this locale when adding strings.
- Settings pages mutate state through `"use server"` actions in colocated `actions.ts` files; remember to `revalidatePath()` everything that consumes the changed data.

## Next.js 16 specifics

This is Next.js 16.2.4 with React 19.2. Breaking changes from earlier versions are common — when in doubt consult `node_modules/next/dist/docs/` (per `AGENTS.md`). Concretely in this repo:

- Dynamic route params and `searchParams` are async: declare as `Promise<...>` and `await` them (see `src/app/bio/[slug]/page.tsx`, `src/app/dashboard/page.tsx`).
- Server components reading mutable DB state must call `await connection()` from `next/server` to opt out of static prerender (see dashboard and form-settings pages).
