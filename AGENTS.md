# FreedFinance

Expo React Native personal and family finance app. The app focuses on calculating and highlighting "guilt-free spending money" so users can spend with peace of mind, knowing their obligations, essential needs, and savings goals are safely met.

This file is the project's static rulebook and constraints. Project status, pending tasks, and historical context are tracked in `MEMORY.md`. Plans in `prompts/` are history.

## Core Execution Principles

1. **Think Before Coding:** Make no assumptions. Understand the Convex schema and Expo router navigation before modifying files. Ask the user if there are hidden trade-offs.
2. **Simplicity First:** Avoid premature abstraction (overcomplication). Use simple, reusable UI components and straightforward Convex queries.
3. **Surgical Changes:** Make orthogonal code changes. Never touch files, styling, or functions that are irrelevant to the current feature.
4. **Goal-Driven Execution:** Work backward from the end goal. Ensure every change can be verified (via tests, UI, or Convex dashboard) before marking it done.

## Commands

```bash
npx expo install <package>  # ALWAYS use instead of npm install: resolves SDK-compatible versions
npx expo start              # dev server (press i for the iOS simulator)
npx expo lint               # lint
npx tsc --noEmit            # type check
npm run check:design        # design token guard (R1–R5)
npm test                    # node --test
npm run verify              # check:design + test + tsc
npx convex dev              # run the Convex development server and sync schema
npx eas-cli@latest <cmd>    # EAS builds, submits, and updates
```

## Who Owns What

Each tool has one job. Ask before moving a responsibility to a different tool.

- **Auth:** Clerk is the source of truth for identity. Pass the Clerk authentication token to Convex to secure backend queries.
- **Backend & Database:** Convex. All database schema (`convex/schema.ts`), queries, mutations, and backend logic live in the `convex/` folder. Do not use local SQLite or external databases.
- **App State:** Convex React hooks (`useQuery`, `useMutation`). UI should rely on Convex for real-time reactivity. Only use local state (`useState`) for ephemeral UI state.
- **Core Logic:** Calculation of "guilt-free spending" must be completely deterministic. Do these calculations in Convex mutations/queries or pure utility functions.
- **AI/LLM:** None. This application does not use AI for logic or generative text. All outputs must be strictly coded.

## Permission Boundaries

- **READ:** `src/app/**`, `src/components/**`, `src/mocks/**`, `src/constants/**`, `convex/**`, `src/hooks/**`, `src/utils/**`, `assets/**`, `__tests__/**`, `DESIGN.md`
- **WRITE:** `src/app/**`, `src/components/ui/**`, `src/mocks/**`, `convex/(queries/mutations)`, `src/hooks/**`, `src/utils/**`, `src/constants/theme.ts`, `global.css`, `DESIGN.md`, `__tests__/**`
- **NEVER TOUCH:** `.env`, `.env.example`, `app.json` (unless explicitly requested), Clerk/Convex credentials.
- **HUMAN CHECKPOINT:** Any modification to `convex/schema.ts` (database structure) or `package.json` (adding dependencies) REQUIRES explicit user approval before execution.

## Strict Rules

- **Fail Loudly and Stop:** If you encounter incompatible dependencies, a Convex schema error you don't understand, or ambiguity in financial math logic, STOP. Do not guess or improvise. Explain the issue to the user.
- **Money Math:** Never use standard floating-point numbers (`float`/`double`) for financial calculations or storing money. Always store and calculate monetary values as **integers** (e.g., in cents/smallest currency unit) to prevent precision loss. Format them only at the UI layer.
- **Secrets:** Secret keys never reach the app bundle. Never put them behind `EXPO_PUBLIC_`. Keep variable names without values in `.env.example`.
- **Security:** Convex queries and mutations must always verify the user's identity via the auth context before returning or modifying data.

## Design System (WAJIB)

Aturan UI hidup di [`DESIGN.md`](./DESIGN.md). Ini bukan saran — ini kontrak.

- **Baca `DESIGN.md` sebelum menyentuh UI.** Token, skala tipografi, kontras, dan API komponen sudah ditentukan di sana.
- **UI baru hanya lewat `src/components/ui`.** Kalau komponennya belum ada, tambahkan di sana (bukan inline di layar), lalu ekspor dari `src/components/ui/index.ts`.
- **Dilarang:** hex literal (`#rrggbb`), arbitrary color class (`bg-[#…]`, `text-[#…]`), `StyleSheet.create` untuk styling, prop warna mentah di API komponen, dan `font-bold`/`font-semibold`/`font-sans` untuk teks Nunito.
- **Token baru = ubah tiga tempat:** `@theme` di `global.css`, `src/constants/theme.ts`, dan tabel token di `DESIGN.md`.
- **Wajib `npm run verify` sebelum menyatakan selesai.** Guard `check:design` menegakkan R1–R5; `npm test` dan `tsc --noEmit` menutup sisanya.

## Agentic Development Workflow

For any feature or fix, strictly follow these constraints. If your underlying tool automates these phases (e.g., automated TDD loops), use these rules as the qualitative guardrails for each phase:

1. **Plan & Align:**
   - Do not write implementation code immediately.
   - Document the architecture plan, edge cases, and how data syncs with Convex.
   - Ensure user approval is obtained before proceeding to code generation.
2. **Test-First Execution (RED):**
   - Place all test files in the `__tests__/` directory.
   - When testing financial logic, assert that the system rejects floating-point inputs.
   - When testing UI, properly mock the Clerk auth provider.
3. **Minimal Implementation (GREEN & REFACTOR):**
   - Write only the code required to pass the tests.
   - Do not build custom UI components if existing design-system standards or standard Expo Router (`app/`) patterns can be used.
4. **Self-Review:**
   - Before considering a task done, verify against the **Permission Boundaries** (e.g., ensure no credentials were leaked to the client side).
   - Verify that Money Math rules were strictly followed.
5. **State Sync:**
   - Upon successful completion of a task, log a summary of architectural changes, new Convex APIs, and feature status into `MEMORY.md`.

## Building from Designs

- Icons, fonts, and brand images come from `assets/`.
- Map every color, font, spacing value, and radius to a design-system token.
- Never estimate from a screenshot if a definitive token exists.

## Reporting

End every significant code change with this report format:

- **Done:** One line on the outcome, files changed.
- **Audit Trail:** Briefly explain the "why" behind your technical decisions.
- **Verified:** Each check with ✅ or ❌. Never mark ✅ without running it.
- **You need to:** Actions only the user can take (Convex dashboard edits, keys, etc.).
