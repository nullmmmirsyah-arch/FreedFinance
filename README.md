# FreedFinance

Personal and family finance app built with Expo. It calculates **guilt-free
spending money** — income minus obligations minus savings — so users can spend
without worrying about bills.

## Stack

- Expo SDK 58 (React Native 0.88, React 19) with Expo Router (`src/app`)
- NativeWind v5 / Tailwind 4, design tokens in `global.css` + `src/constants/theme.ts`
- Clerk for authentication
- Convex for backend, database, and realtime queries
- Money is stored and calculated as **integer cents** (never floats)

## Requirements

- Node `>=22.18` (see `.nvmrc`; the test runner executes TypeScript directly)
- A Clerk application and a Convex deployment

## Setup

```bash
npm ci
cp .env.example .env.local   # then fill in the values
npx convex dev               # in one terminal: syncs schema + functions
npx expo start               # in another: dev server (press i / a / w)
```

`.env.local` is gitignored. Secret keys (`CLERK_SECRET_KEY`,
`CONVEX_DEPLOYMENT`) stay on the Convex deployment and must never be prefixed
with `EXPO_PUBLIC_`.

## Commands

```bash
npx expo start            # dev server
npm run lint              # ESLint (eslint-config-expo)
npm run format            # Prettier write
npm run check:design      # design-token guard (R1–R5)
npm test                  # node --test, discovers __tests__/**/*.test.*
npm run typecheck         # app types
npm run typecheck:test    # test types
npm run verify            # everything above, in order
```

`npm run verify` is the only definition of "done". CI runs it on every push and
pull request.

## Project layout

```
src/app/           routes (Expo Router); index.tsx is the session/onboarding gate
src/components/ui/ the only place UI primitives live
src/hooks/         Clerk + Convex bridges used by screens
src/utils/         pure helpers (currency, draft rules, error copy)
convex/            schema, queries/mutations, pure domain rules in convex/lib
__tests__/         node:test suites
scripts/           design-token guard
```

## Ground rules

- Read `AGENTS.md` (engineering contract) and `DESIGN.md` (UI contract) before
  changing code.
- Current status, decisions, and pending work live in `MEMORY.md`.
- Design plans/specs are history under `docs/superpowers/`.
- Every UI change goes through `src/components/ui`; new tokens require updating
  three places (see `DESIGN.md` §9).

## Manual QA (not automated yet)

Two real Clerk accounts: create household → onboarding → home → join from the
second account → edit in realtime → rotate invite code → leave as member.
