@AGENTS.md

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — start Next.js dev server
- `npm run build` — production build
- `npm run start` — run production build
- `npm run lint` — ESLint (uses flat config in `eslint.config.mjs`, extending `eslint-config-next/core-web-vitals` + `/typescript`)
- `npx prisma migrate dev --name <name>` — create + apply a migration locally
- `npx prisma generate` — regenerate the client (output goes to `src/generated/prisma`, which is gitignored)
- `npx prisma studio` — inspect the local SQLite DB

There is no test runner configured in `package.json`.

## Architecture

LinkedIn Gatekeeper is a Next.js 16 (App Router) application that exposes a public submission form at `/form/[userId]` and an owner-facing dashboard at `/dashboard`. Submissions are stored in a single `Submission` table; there is no auth layer yet — `userId` is just a path segment captured by the form.

Data flow:
- `src/app/form/[userId]/page.tsx` (server) renders `submission-form.tsx` (client). The client form POSTs JSON to `src/app/api/submissions/route.ts`.
- `src/app/api/submissions/route.ts` validates required fields and writes via `prisma.submission.create`.
- `src/app/dashboard/page.tsx` is a server component that calls `connection()` from `next/server` to opt out of prerendering, then reads all submissions ordered by `createdAt` desc.

The DB schema (`prisma/schema.prisma`) maps camelCase Prisma fields to snake_case columns (e.g. `raisonDemande` → `raison_demande`). `statut` is a free-form string with conventional values `en_attente` / `accepte` / `refuse`, and `scorePertinence` is an int defaulting to 0 — both are placeholders for the gating logic that hasn't been implemented yet.

### Prisma client setup (non-default)

This project uses the **Prisma 7 / libsql** stack, not the classic Prisma engine:
- `prisma.config.ts` (TypeScript config, replaces the old `prisma` block in `package.json`) loads `.env` via `dotenv/config` and points to `prisma/schema.prisma`.
- The generated client output is `src/generated/prisma` (configured in `schema.prisma`'s `generator client` block, `provider = "prisma-client"` — note: NOT `prisma-client-js`). Import it as `@/generated/prisma/client`.
- `src/lib/prisma.ts` instantiates the client through `@prisma/adapter-libsql` (`PrismaLibSql`) using `DATABASE_URL`. Always import `prisma` from `@/lib/prisma` rather than constructing a new client.
- `DATABASE_URL` in `.env` is `file:./prisma/dev.db` (libsql file URL, works with the libsql adapter).

When changing the schema, also re-run `npx prisma generate` so the regenerated `src/generated/prisma` matches — this directory is gitignored, so a freshly cloned/CI environment must run generate before typechecking.

## Conventions

- Path alias `@/*` → `src/*` (`tsconfig.json`).
- shadcn aliases (`components.json`): `@/components`, `@/components/ui`, `@/lib`, `@/lib/utils`, `@/hooks`. Style: `base-nova`, base color `neutral`, icon library `lucide`. Components are React Server Components by default (`rsc: true`); add `"use client"` only when needed.
- Tailwind v4 with `@tailwindcss/postcss`; theme is in `src/app/globals.css` via CSS variables (no `tailwind.config`).
- UI primitives are built on `@base-ui/react` (Base UI) plus `class-variance-authority` for variants and `cn()` from `@/lib/utils` (clsx + tailwind-merge) for class composition.
- The product UI is in **French** (labels, statuses, messages). Match that locale when adding user-facing copy.

## Next.js 16 specifics

This is Next.js 16.2.4 with React 19.2. Breaking changes from earlier versions are common — when in doubt consult `node_modules/next/dist/docs/` (per `AGENTS.md`). Concretely in this repo:
- Dynamic route params are async: `params: Promise<{ userId: string }>` and must be `await`ed (see `src/app/form/[userId]/page.tsx`).
- Server components that read mutable DB state should call `await connection()` from `next/server` to opt out of static prerender (see dashboard).
