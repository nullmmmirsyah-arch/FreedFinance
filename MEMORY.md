# FreedFinance — Project Memory

Living notes on status, decisions, and pending work. Plans in `prompts/` are history; this file reflects the app as it is now.

## Status

- Expo SDK 58 app (RN 0.88.1, React 19.3.0) using Expo Router with the `src/app` root.
- Styling: NativeWind v5 (CSS-first). Design tokens live in `@theme` in `global.css`; UI is built only from `src/components/ui`. `src/app/index.tsx` is a living style guide, not a product screen yet.
- Guardrails: `DESIGN.md` (rules), `AGENTS.md` §Design System (contract), `npm run check:design` (R1–R5).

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

## 2026-11-11 — Design system (tokens, components, guardrails)

**Goal:** satu bahasa visual untuk light + calming dark mode, dan penjaga otomatis agar developer/agent berikutnya tidak menambah warna liar.

**Tokens (`@theme` di `global.css`, cermin di `src/constants/theme.ts`):** 18 pasang warna (`background`, `surface`, `surface-elevated`, `border`, `foreground`, `muted`, `primary`, `primary-foreground`, `primary-sage`, `primary-container`, `accent`, `accent-container`, `accent-foreground`, `success`, `success-container`, `warning`, `warning-container`, `danger`) + 5 token font `--font-nunito*`.

**Font:** Nunito via `@expo-google-fonts/nunito`, dimuat di `src/app/_layout.tsx` (5 wajah statis). Token font **bukan** `--font-sans`: `nativewind/theme` menimpa `--font-sans` dengan font sistem di iOS/Android.

**Komponen (`src/components/ui`, 16):** AppText, Screen, Button, IconButton, Card, Badge, Chip, Input, SegmentedControl, Stepper, ProgressBar, StatusBanner, SettingsRow, TransactionItem, FreeSpendingCard, BottomNavBar — semuanya diekspor dari `src/components/ui/index.ts`.

**Keputusan visual yang mengikat:**
- Tiga nilai light digelapkan demi kontras AA: `muted` `#5B6B82`, `primary`/`success` `#48714F`, `warning`/`danger` `#AD5238`. Coral lembut tetap ada di `warning-container` `#FFF6E0`.
- Dark mode: primary = mint `#6EE7B7` dengan teks gelap `#0F172A` (11.7:1). Sage `#529E72` hanya aksen/non-teks (2.93:1 dengan teks putih → dilarang).
- `border` light `#E2E8F0`, `accent-container` dark `#332815` (sesuai dokumen).
- Nominal uang = integer sen; `src/utils/currency.ts` menolak float.

**Guardrails:**
- `DESIGN.md` — token, skala, kontras, API komponen, 5 larangan, prosedur token baru.
- `AGENTS.md` §Design System (WAJIB) + path Permission Boundaries dikoreksi ke `src/**`.
- `scripts/check-design.mjs` — R1 nilai light/dark tiap token di `theme.ts` harus sama persis dengan `@theme` (deteksi drift + light/dark tertukar), R2 token wajib ada di dua tempat (dua arah), R3 hex literal, R4 arbitrary color class, R5 `StyleSheet.create`. Dijalankan lewat `npm run check:design`; R1/R2 punya fixture test lewat `checkProject`.
- `npm run verify` = guard + `node --test __tests__` + `tsc --noEmit`.

**Status halaman:** `src/app/index.tsx` adalah **living style guide sementara** (semua komponen, data statis, urut seksi 03–15). Ganti dengan layar produk saat fitur pertama dibangun; jangan hapus komponennya.

**Verifikasi akhir (2026-11-11):**
- `npm run verify` → guard bersih, 14/14 test PASS, `tsc --noEmit` bersih.
- `expo export --platform web` dan `--platform ios` sukses. CSS hasil export memuat **36 token warna** (18 pasang light/dark) + 5 token font.
- Dark mode dicek via computed style di dev server (mesin dalam dark mode): kanvas `rgb(15,23,42)` = `#0F172A`, kartu `rgb(30,41,59)` = `#1E293B`, input `rgb(40,53,72)` = `#283548`, tombol primary `rgb(110,231,183)` = `#6EE7B7` dengan teks `rgb(15,23,42)` = `#0F172A`, badge aman `rgb(25,51,37)` + teks `rgb(134,239,172)`, banner warning `rgb(58,35,18)` + teks `rgb(251,146,60)`.
- **Keterbatasan:** screenshot browser tool gagal karena jendela desktop tidak terlihat (`Screenshot needs a visible tab`); user memilih melewati screenshot. Light mode diverifikasi lewat token di CSS hasil export + pasangan kelas `dark:` di komponen, **belum** lewat mata. Kalau ingin cek visual: `npx expo start`, buka `src/app/index.tsx`, lalu ganti tema sistem ke light.

## Next up

- Convert screens from `StyleSheet.create` to `className` as they get built.
- Build product screens on top of `src/components/ui`; keep `src/app/index.tsx` as the style guide until then.
- Optional: VS Code `tailwindCSS.classAttributes` for custom `*ClassName` props.
