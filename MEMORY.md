# FreedFinance — Project Memory

Living notes on status, decisions, and pending work. Plans in `prompts/` are history; this file reflects the app as it is now.

## Status

- Expo SDK 58 app (RN 0.88.1, React 19.3.0) using Expo Router with the `src/app` root.
- Styling: NativeWind v5 (RC) wired up. `src/app/index.tsx` is the first screen on `className`; nothing else is migrated yet and there are no design tokens in `global.css`.

## 2026-11-11 — NativeWind v5 setup (wiring only)

**Goal:** Tailwind 4 class-based styling available across native and web, no theme/design tokens yet.

**Installed (exact versions, per NativeWind RC docs):**
- `nativewind@5.0.0-rc.0`, `react-native-css@3.1.0-rc.0` (dependencies)
- `tailwindcss@4.1.12`, `@tailwindcss/postcss@4.1.12`, `postcss@8.5.32`, `lightningcss@1.30.1` (dev)
- `package.json` → `overrides.lightningcss: "1.30.1"` (docs require the pin; without it `global.css` throws lightningcss deserialization errors)

**Files added:**
- `global.css` — split Tailwind imports (`theme`, `preflight`, unlayered `utilities`) + `@import "nativewind/theme"`. Utilities stay unlayered so RN Web defaults don't win the cascade.
- `postcss.config.mjs` — registers `@tailwindcss/postcss`. Must not be `.cjs` (Expo doesn't discover it).
- `metro.config.js` — wraps Expo default config with `withNativewind`.
- `nativewind-env.d.ts` — `/// <reference types="react-native-css/types" />`, also added to `tsconfig.json` `include` by NativeWind's first run.

**Files changed:**
- `src/app/_layout.tsx` — imports `../../global.css` once, above the `Stack` render.
- `tsconfig.json` — `nativewind-env.d.ts` added to `include`.

**Deliberately not done:** no `tailwind.config.js` (v5 is CSS-first), no `nativewind/babel` preset, no `jsxImportSource`, no `app.json` change (`userInterfaceStyle` was already `"automatic"`).

**Known risk:** the RC0 docs are verified against Expo 57.0.22 / RN 0.86.3 / Reanimated 4.5.1. This project is on Expo 58 / RN 0.88.1 / Reanimated 4.7.1. Engine minimums are met and web + iOS bundles export cleanly, but no device/simulator visual check has been done. A future Expo SDK bump is a separate migration from the styling layer.

**Verification:** `npx tsc --noEmit` clean; `expo export --platform web` emits a 6.5 KB compiled stylesheet containing `nativewind/theme` output; `expo export --platform ios` bundles; PostCSS compiles `bg-red-500`/`text-xl`/`font-bold` from files under `src/`.

**Screen conversion:** `src/app/index.tsx` now uses `className` and shows "Freed Finance" / "App that help you free from headache of finance". Warm palette: `bg-amber-50` cream canvas with `text-amber-900` title (`text-2xl font-bold`) and `text-stone-600` subtitle (`text-center text-base`); dark mode uses `dark:bg-[#33261c]` coffee brown with `dark:text-amber-100` / `dark:text-stone-300`, plus `gap-2 px-6`. Verified live in the browser: dark canvas renders `rgb(51,38,28)` (was `stone-900`/`#1c1917`, which read as plain black — too dark), title `24px/700` warm cream, 8px gap, 24px horizontal padding. The dev machine is in dark mode, so light mode is only verified through the compiled CSS rules, not visually.

## Next up

- Convert screens from `StyleSheet.create` to `className` as they get built.
- Define FreedFinance tokens in `@theme` inside `global.css` when the design system lands.
- Optional: VS Code `tailwindCSS.classAttributes` for custom `*ClassName` props.
