# FreedFinance — Project Memory

Living notes on status, decisions, and pending work. Plans in `prompts/` are history; this file reflects the app as it is now.

## Status

- Expo SDK 58 app (RN 0.88.1, React 19.3.0) using Expo Router with the `src/app` root.
- Styling: NativeWind v5 (CSS-first). Design tokens live in `@theme` in `global.css`; UI is built only from `src/components/ui`. Auth is Clerk (`useAuthUser`); all data now comes from Convex (`src/hooks/use*`), and `src/app/index.tsx` is the single session/onboarding gate. `src/mocks/**` has been removed. Living style guide ada di `src/app/styleguide.tsx`.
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

## 2026-11-12 — Mock auth + onboarding (MDD)

**Goal:** alur login + onboarding 6 langkah yang bisa diklik end-to-end sebelum Clerk/Convex terpasang, tanpa mencampur state mock ke logika produksi.

**File baru:**
- `src/mocks/types.ts` — `Cents`, `Obligation`, `OnboardingDraft`, `Account`, `MockState` (semua nominal integer sen).
- `src/mocks/onboardingMath.ts` — `calculateFreeSpending` = pemasukan − Σkewajiban − tabungan; melempar `RangeError` untuk float.
- `src/mocks/onboardingPresets.ts` — 8 preset kewajiban bulanan (Rp 150.000–1.500.000).
- `src/mocks/MockConvexStore.ts` — store React-free dengan `subscribe`/`getSnapshot` + aksi; `completeOnboarding` idempoten dan menolak Uang Bebas negatif.
- `src/mocks/MockConvexProvider.tsx` — binding `useSyncExternalStore`; `useMockState` / `useMockActions`.
- `src/mocks/MockAuthProvider.tsx` + `mockAuth.ts` — kredensial `test@freedfinance.com` / `password123`, email case-insensitive; `signOut` hanya sesi, `resetAuth` sesi + onboarding.
- `src/mocks/README.md` — peta swap ke Clerk/Convex.
- `__tests__/onboarding-math.test.ts`, `__tests__/mock-auth.test.ts`, `__tests__/mock-store.test.ts`.

**Route:**
- `src/app/index.tsx` — gate: belum login → `/login`; belum punya Account → `/onboarding`; selain itu `/home`.
- `src/app/login.tsx` — form email/password + Reset Auth (dev).
- `src/app/onboarding.tsx` — 6 langkah, Uang Bebas real-time di header, preset chips, Stepper tabungan, tombol Kembali, selebrasi + Reset Onboarding.
- `src/app/home.tsx` — placeholder Account + kewajiban + Keluar / Reset Onboarding / Reset Auth.
- `src/app/styleguide.tsx` — isi living style guide lama, dipindah apa adanya; tidak ditautkan dari navigasi produk.

**Keputusan:** kewajiban & tabungan bulanan; Uang Bebas negatif memblokir langkah berikutnya (bukan di-clamp); nama akun kosong → "Akun Utama"; `package.json` `scripts.test` diperluas eksplisit (tanpa dependency baru).

**Edit kewajiban inline (2026-11-12, lanjutan):** setelah chip dipilih, nama dan nominal kewajiban bisa diubah langsung di langkah 3 lewat `renameObligation` / `setObligationAmount` (nominal integer ≥ 0, float/negatif ditolak). Nama kosong disimpan apa adanya dan ditampilkan sebagai "Kewajiban". Menghapus lalu memilih ulang chip mengembalikan nilai default preset.

**Verifikasi (2026-11-12):** `npm run verify` → guard bersih, 47/47 test PASS, `tsc --noEmit` bersih. `expo export --platform web` sukses (semua route ter-bundle, import `.ts` resolve). Uji klik manual belum dilakukan lewat browser tool (tidak tersedia di sesi ini); jalankan `npx expo start` untuk menelusuri login → onboarding → home.

## 2026-11-12 - Onboarding visual refresh (design doc alignment)

**Goal:** menyamakan susunan & komponen login, langkah 1-6, dan home dengan dokumen desain acuan, tanpa mengubah perilaku mock atau aturan uang.

**Spec/plan:** `docs/superpowers/specs/2026-11-12-onboarding-visual-refresh-design.md`, `docs/superpowers/plans/2026-11-12-onboarding-visual-refresh.md`.

**Utilitas baru:** `formatIDRCompact(cents)` di `src/utils/currency.ts` - `Rp 0`, `< 1.000` apa adanya, `< 1 jt` -> `rb` dengan satu desimal (`Rp 150rb`, `Rp 12,3rb`), sisanya `jt` (`Rp 1,5jt`, `Rp 1.250jt`). Desimal pakai koma, `,0` dibuang, float ditolak `RangeError`. 8 test baru (total 18 test currency).

**Primitif baru (`src/components/ui`):**
- `AppHeader` - back opsional, tile brand `Leaf`, judul, avatar `UserRound`.
- `StepProgress` - "Langkah X dari N" + persentase bulat + `ProgressBar`, `step` di-clamp 1..total.
- `IconTile` - `tone` `sage`/`accent`/`neutral`, `size` `sm`/`md`/`lg`.
- `presetIcons.ts` - `PRESET_ICONS` + `presetIcon(id)` (fallback `ReceiptText`), dipakai onboarding & home.

**Perluasan:** `Chip` (`icon`, `meta` tabular, `showCheck`), `Input` (`size` md/lg untuk nominal besar, `trailingIcon` + `onTrailingPress` + `trailingLabel` untuk toggle password), `StatusBanner` (`tone="info"`, `title`), `FreeSpendingCard` (`label`, `caption`, `icon`, `footer`, `status="neutral"`), `Card` (`variant="accent"`). Semua terdaftar di `index.ts`, tampil di `styleguide.tsx` seksi 16-17, dan masuk tabel komponen `DESIGN.md`.

**Layar:**
- `login.tsx` - brand block (tile + badge + display), banner info kredensial mock, tombol "Gunakan" yang benar-benar mengisi email/password, toggle lihat sandi, Masuk + Reset Auth, footer `ShieldCheck`. "Ingat saya"/"Lupa password?" sengaja tidak dipasang (dead end di mock).
- `onboarding.tsx` - langkah 1 hero + 3 pilar berikon; langkah 2/4 input `size="lg"` + chip cepat nominal; langkah 3 chip preset berikon + nominal ringkas + kartu edit inline (nama/nominal/hapus) + ringkasan total; langkah 5 ringkasan anggaran berdot + highlight Uang Bebas + identitas akun; langkah 6 selebrasi accent. Uang Bebas negatif tetap memblokir langkah.
- `home.tsx` - sapaan + email + avatar, `FreeSpendingCard`, kartu akun, kartu kewajiban berikon, tombol dev.

**Keputusan:** tidak ada token warna/spasi/font baru, tidak ada library ikon baru, tidak ada aset raster. Nilai dari dokumen dipetakan ke skala Tailwind dan token yang sudah ada.

**Verifikasi (2026-11-12):** `npm run verify` bersih (guard design PASS, 61/61 test PASS, `tsc --noEmit` bersih). `expo export --platform web` sukses (route login/onboarding/home/styleguide ter-bundle). Uji klik manual end-to-end belum dijalankan di sesi ini.

## 2026-11-14 - Keyboard avoidance + editor kewajiban bertingkat

**Masalah:** di langkah 3 semua pos kewajiban terpilih selalu menampilkan dua input (nama + nominal), jadi daftar jadi sangat panjang dan kolom paling bawah tertutup keyboard HP.

**Perbaikan di `Screen` (satu tempat, semua layar ikut):**
- `KeyboardAvoidingView behavior="padding"` khusus Android (Expo berjalan edge-to-edge, jadi jendela tidak lagi mengecil sendiri; di iOS padding + inset bawaan akan dobel).
- `ScrollView`: `automaticallyAdjustKeyboardInsets` (iOS, inset + scroll ke input aktif), `keyboardShouldPersistTaps="handled"` (tombol tetap kena tap pertama saat keyboard terbuka), `keyboardDismissMode="on-drag"` (geser = tutup keyboard).
- Kontrak ini dicatat di `DESIGN.md` §7: layar tidak boleh menambah `KeyboardAvoidingView` sendiri.

**Perbaikan di langkah 3 (`src/app/onboarding.tsx`):**
- Daftar pos jadi baris ringkas: ikon preset, nama, nominal tabular `/ bln`, chevron, tombol hapus. Tidak ada input sampai baris dibuka.
- Ketuk baris -> hanya baris itu yang membuka editor inline (nama + nominal + tombol `Selesai`); baris lain tetap ringkas. Chevron-up + border sage menandai baris aktif.
- `Selesai` memanggil `Keyboard.dismiss()` lalu menutup editor; `returnKeyType="done"` pada input nama juga menutup keyboard.
- Navigasi antar langkah lewat helper `goToStep()` yang selalu `Keyboard.dismiss()` + menutup editor, jadi keyboard tidak "nyangkut" saat pindah langkah.
- Menghapus pos yang sedang diedit otomatis menutup editor.
- Edit inline, validasi integer sen, dan `renameObligation`/`setObligationAmount` tidak berubah.

**Verifikasi (2026-11-14):** `npm run verify` bersih (guard design PASS, 61/61 test PASS, `tsc` bersih). `expo export --platform web` sukses. Perilaku keyboard belum diuji di perangkat/simulator (tidak ada sesi device di sini).

## 2026-11-15 - Kewajiban multi-instance + pos "Lainnya"

**Masalah:** `Obligation.id` dulu **adalah** id preset, jadi dua "Cicilan" (motor + rumah) mustahil disimpan. Chip hanya bisa menandai satu baris per preset.

**Model (`src/mocks/types.ts`):** `Obligation` sekarang `{ id, presetId, label, amountCents }` — `id` instance unik (`obl_N`, dari `sequence`), `presetId` id preset atau `null` untuk pos kustom. `ObligationPreset` tidak lagi alias `Obligation`, jadi tidak ada lagi objek preset yang bocor ke state sebagai baris.

**Aksi store baru (`src/mocks/MockConvexStore.ts` + `MockActions`):**
- `toggleObligation(preset)` — semantik tumpuk: preset belum punya baris → tambah baris pertama; N baris → hapus **baris terakhir** grup preset itu (bukan semua). Dua tap berturut-turut netral (tambah lalu hapus).
- `duplicateObligation(id): string | null` — salin `label` + `amountCents` apa adanya (tanpa penomoran), id baru, disisipkan tepat setelah sumber; `null` tanpa `setState` kalau id tidak ada.
- `addCustomObligation(): string` — baris `presetId: null`, `label: ""`, nominal 0.
- `removeObligation(id)` — hapus satu baris per id; no-op tanpa `setState` kalau tidak ada. Tombol ✕ memakai ini (dulu mengirim objek baris ke `toggleObligation`).
- `renameObligation` / `setObligationAmount` tidak berubah, sekarang selalu mengenai satu instance.
- **Fix (bug spasi):** `renameObligation` menyimpan label **apa adanya** (tidak lagi `label.trim()`). Input nama itu controlled, jadi trim di store membuat tiap spasi yang diketik langsung hilang (kursor balik) — spasi di tengah hanya "berhasil" lewat paste. Pemangkasan spasi sekarang hanya di lapisan tampilan (`label.trim() || "Kewajiban"`), sama seperti pola `completeOnboarding` yang men-trim saat nilai dipakai, bukan saat diketik.

**UI:**
- `Chip` dapat prop `count?: number` → `×N` tabular hanya saat N > 1 (tidak ada token baru).
- Langkah 3: chip menghitung baris per `presetId` (`selected={count > 0}`, `count`), plus chip `+ Lainnya` (ikon `Plus`, `presetId: null`, editor langsung terbuka).
- Editor baris kini punya dua tombol: **Duplikat** (menyalin baris, editor pindah ke baris baru) dan **Selesai**. Hint berubah jadi "Buka pos untuk mengubah, menduplikat, atau menghapus."
- `presetIcon(id: string | null)` — `null` jatuh ke `ReceiptText`; onboarding & home membaca `obligation.presetId`, bukan `obligation.id`.
- Baris kustom kosong tetap tampil "Kewajiban" (fallback lama).

**Risiko yang diterima:** dua baris bisa tampil identik sampai dinamai (aman karena `id` unik), dan label aksesibilitas bisa kembar ("Hapus Cicilan"). Mitigasi: editor baris hasil duplikat langsung terbuka + hint.

**Spec/plan:** `docs/superpowers/specs/2026-11-15-obligation-instances-design.md`, `docs/superpowers/plans/2026-11-15-obligation-instances.md`.

**Verifikasi (2026-11-15):** `npm run verify` bersih (guard design PASS, 70/70 test PASS termasuk dua test regresi spasi nama kewajiban, `tsc --noEmit` bersih); `expo export --platform web` sukses. Uji klik manual belum dijalankan (tidak ada browser/device di sesi ini).

## 2026-11-15 - Clerk auth sungguhan (login, daftar, Google)

**Goal:** mengganti mock login dengan Clerk. Mock auth dihapus; sesi Clerk jadi satu-satunya identitas yang dikenal aplikasi.

**Dependency baru:** `expo-secure-store@~58.0.3` + `expo-auth-session@~58.0.18` (peer `@clerk/expo`, dipasang lewat `npx expo install`). `app.json` **tidak** berubah: `npx expo install` sempat menambahkan plugin `expo-secure-store` otomatis dan baris itu dicabut lagi, karena `scheme: "freedfinance"` sudah ada dan native Google SDK tidak dipakai.

**File baru:**
- `src/hooks/useAuthUser.ts` — satu-satunya jembatan ke Clerk: `isLoaded`, `isSignedIn`, `email`, `displayName`, `signOut`. `index`, `home`, `onboarding` tidak lagi memanggil `useAuth`/`useUser` langsung.
- `src/hooks/useGoogleSignIn.ts` — `useSSO()` dari `@clerk/expo/experimental` (Core 3). Hook itu sudah `finalize()`/`setActive()` sendiri, jadi hook ini **tidak** memanggil `setActive`. `redirectUrl` tidak dikirim: default library `makeRedirectUri({ path: "sso-callback" })` menghasilkan `freedfinance://sso-callback` di build standalone, origin saat ini di web, dan `exp://…` di Expo Go. Banner error hanya muncul kalau browser kembali sukses tapi tidak ada sesi (mis. sign-up Google kurang field); browser yang ditutup user tidak menampilkan error. Browser dihangatkan di Android (`warmUpAsync`/`coolDownAsync`).
- `src/app/sso-callback.tsx` — rute kosong tujuan redirect OAuth, supaya popup web dan deep link native tidak jatuh ke halaman unmatched.
- `src/utils/authErrors.ts` — `getClerkErrorCode` + `describeAuthError`: 9 kode Clerk → pesan Indonesia, fallback "Terjadi kesalahan. Coba lagi." Tanpa import Clerk, jadi bisa diuji `node --test`.
- `src/components/ui/Divider.tsx`, `src/components/ui/GoogleMark.tsx` (glyph "G" monokrom via `react-native-svg`, warna dari token `foreground`).
- `src/app/sign-up.tsx` — Nama/Email/Password → kode email → `finalize()`.
- `__tests__/auth-errors.test.ts` — 12 test.

**Layar:**
- `src/app/login.tsx` — tombol Google (`Button variant="surface" leading={<GoogleMark />}`) → `Divider label="atau"` → email + password → Masuk → link Daftar. `signIn.password()`; `status === "complete"` → `finalize()`; `needs_client_trust` (Device Trust aktif) atau `needs_second_factor` yang mendukung `email_code` → langkah kode email (`mfa.sendEmailCode` → `mfa.verifyEmailCode`) dengan Kirim ulang / Mulai ulang (`signIn.reset()`); faktor kedua selain email code ditolak dengan pesan jelas. Banner kredensial mock, tombol "Gunakan", dan "Reset Auth (dev)" hilang.
- `src/app/home.tsx` — email dari `useAuthUser()`; `signOut` async lalu `/login`; tombol Reset Auth dihapus, Reset Onboarding tetap.
- `src/app/_layout.tsx` — `MockAuthProvider` dicabut, sisa `ClerkProvider` → `MockConvexProvider` → `Stack`.
- `src/app/index.tsx` — gate: `!isLoaded` → `null`, `!isSignedIn` → `/login`, lalu cek `account`.
- `src/app/onboarding.tsx` — `ownerEmail` dari `useAuthUser().email`.

**Dihapus:** `src/mocks/MockAuthProvider.tsx`, `src/mocks/mockAuth.ts`, `__tests__/mock-auth.test.ts`; `scripts.test` tidak lagi memuatnya. `src/mocks/README.md` kini hanya peta swap Convex.

**Konfigurasi Clerk (instance development `ins_3M8Hc5Gn6ZNWXQPBipQFfdfWtp9`, via MCP):**
- `user_model.first_name`: `enabled` + `required` = true (sebelumnya mati, jadi input Nama tidak akan tersimpan).
- `auth_password.min_length`: 15 → 8.
- Redirect URL `freedfinance://sso-callback` di-allowlist (sebelumnya kosong).
- Tidak ada perubahan Google connection (sudah aktif) dan tidak ada perubahan `auth_email.sign_in_strategies`.

**Keputusan yang mengikat:**
- `redirectUrl` OAuth memakai default `useSSO` (`makeRedirectUri({ path: "sso-callback" })`), bukan scheme hardcoded, supaya web, build standalone, dan Expo Go memakai URL yang benar untuk platformnya. Konsekuensi: di Expo Go, URL `exp://<host>/--/sso-callback` harus di-allowlist sendiri di dashboard Clerk, kalau tidak Google hanya bisa diuji di web/standalone.
- `GoogleMark` hanya punya prop `size`; `className` tidak diekspos karena `react-native-svg` tidak memproses className NativeWind.
- Status sign-in yang tidak dikenali menampilkan "Masuk belum selesai. Coba lagi.", bukan pesan kredensial salah.
- `finalize()` dicek error-nya sebelum `router.replace("/")` (kalau gagal, gate akan memantulkan user balik ke `/login` tanpa penjelasan).
- Sebelum submit password, sign-in yang masih menggantung (mis. Google dibatalkan) di-`reset()` dulu.

**Risiko yang belum tertutup:** `/v1/environment` versi publik masih melaporkan `password.first_factors: []`. Kalau `signIn.password()` ditolak `strategy_not_allowed` saat uji nyata, nyalakan password sebagai first factor di dashboard Clerk — jangan diganti alur kode email.

**Verifikasi (2026-11-16, setelah review):** `npm run verify` bersih (guard design PASS, 79/79 test PASS termasuk 14 test `auth-errors`, `tsc --noEmit` bersih); `expo export --platform web` (memuat rute `sso-callback`) dan `--platform ios` sukses. **Belum diuji manual:** daftar + kode email, login password di sesi baru, login Google, reload tetap login, Keluar kembali ke `/login`.

**Spec/plan:** `docs/superpowers/specs/2026-11-15-clerk-auth-design.md`, `docs/superpowers/plans/2026-11-15-clerk-auth.md`.

## 2026-11-16 - Google login for a brand-new account (transfer to sign-up)

**Gejala:** login Google macet setelah memilih akun (browser tidak kembali ke app); log Clerk untuk percobaan itu berisi `{"flow":"sign_in","reason":"external_account_not_found","oauth_provider":"oauth_google","message":"The External Account was not found."}`.

**Akar masalah:** Clerk mendokumentasikan `external_account_not_found` (404) sebagai jawaban **normal** untuk transfer flow ("the external account exists but no user has been created for it yet"), dan `transferable` default `true` di `signIn.create`. Jadi ini sinyal "user baru", bukan kegagalan. `useSSO()` dari `@clerk/expo/experimental` melakukan `(await client.signIn.reload({ rotatingTokenNonce })).__internal_future`; untuk akun Google baru tidak ada resource yang bisa dibaca, jadi alur berhenti sebelum `signUp.create({ transfer: true })` yang ada di bawahnya. Versi stabil `useSSO` memeriksa `firstFactorVerification.status === "transferable"` dan melanjutkan transfer, itulah bedanya.

**Perbaikan (kode):**
- `src/utils/authErrors.ts` - tambah `isNewExternalAccount(error)` (menerima bentuk `{ reason: "external_account_not_found" }` maupun `{ errors: [{ code }] }`). Tanpa import Clerk, tetap bisa diuji `node --test`.
- `src/hooks/useGoogleSignIn.ts` - `useSignUp()` (Core 3) dipakai untuk `createAccountFromGoogle()`: `signUp.create({ transfer: true })` → `signUp.status === "complete"` → `signUp.finalize()` → sukses. Dipanggil dari dua tempat: catch bila error `external_account_not_found`, dan bila browser kembali `success` tapi tanpa sesi. Log `__DEV__` bertanda `[google-sign-in]` mencetak `authSessionResult`, `signIn.status`, `firstFactorVerification.status`, `signUp.status`, `signUp.missingFields` supaya penyebab bisa dibaca saat macet.
- `__tests__/auth-errors.test.ts` - 2 test baru (81 total). Ditulis RED dulu.

**Konfigurasi Clerk:** allowlist redirect sekarang berisi `freedfinance://sso-callback` dan `exp://192.168.1.5:8081/--/sso-callback` (Expo Go). Entri `exp://` mengandung IP LAN dev server, jadi **basi begitu IP berubah**, dan MCP tidak punya tool hapus (hapus manual di Dashboard → Native applications → Allowlist for mobile SSO redirect). Dev build memakai `freedfinance://sso-callback` yang permanen.

**Koreksi data lama:** `user_model.first_name.required` saat ini **false** (catatan 2026-11-15 menulis true); `last_name` mati. `auth_password.required = true` **tidak** memblokir pendaftaran Google (konfigurasi default Clerk memang begitu).

**Verifikasi:** `npm run verify` exit 0 (guard design PASS, 81/81 test, `tsc --noEmit` bersih).

**Hasil uji nyata (2026-11-16):**
- **Web: berhasil.** Login Google membuat user baru (lalu dihapus manual dari Clerk). Artinya kode, konfigurasi Clerk, dan jalur transfer `transfer: true` benar.
- **Expo Go: tidak bisa.** Callback berakhir `external_account_not_found`, lalu klaim klien ditolak `{"code":"authorization_invalid"}` (401 Unauthorized). Dokumentasi Clerk: nonce `rotating_token_nonce` hanya ditempel ke redirect URL yang di-allowlist, dan nonce itulah yang memberi klien native izin mengklaim percobaan OAuth-nya. Entri `exp://192.168.1.5:8081/--/sso-callback` **diterima** API allowlist tetapi tidak menghasilkan nonce, jadi klaim selalu 401. Alamat pulang Expo Go juga mengandung IP dev server, sehingga berubah tiap ganti jaringan.
- `src/app/sso-callback.tsx` diperbaiki: sebelumnya `return null` sehingga deep link berakhir di layar putih tanpa arah. Sekarang mencatat URL yang diterima (`[sso-callback] url`, hanya `__DEV__`) lalu `router.replace("/")`, membiarkan gate sesi memilih `/` atau `/login`.

**Keputusan (2026-11-16):** native memakai **email+password**; **Google hanya di web** sampai dev build dibuat. Build ditunda, tetapi bentuknya sudah disetujui: `expo-dev-client` + `eas.json` profil `development` (`developmentClient: true`, `distribution: internal`, APK) + `android.package`, lalu `eas build`. Dev build memakai `freedfinance://sso-callback` yang sudah allowlisted dan permanen.


## 2026-11-16 - Ritme pembayaran kewajiban (pekan/bulan/tahun)

**Masalah:** semua kewajiban dipaksa bulanan, padahal pajak tahunan, iuran per 3 bulan, atau ART per 2 pekan tetap memotong uang bebas tiap bulan.

**Keputusan:** nominal yang diketik = **nominal per pembayaran**; uang bebas memakai **ekuivalen bulanan rata-rata** (bukan "hanya di bulan jatuh tempo", supaya angka beranda stabil). Ritme = `intervalUnit` (`week`/`month`/`year`) + `intervalCount` 1–12.

**Kode:**
- `src/mocks/types.ts` - `Obligation` dapat `intervalUnit` + `intervalCount` (default `month`/1).
- `src/mocks/onboardingMath.ts` - `monthlyEquivalentCents` = `ceil(amount × pembayaranPerTahun / (12 × intervalCount))` dengan konvensi **52 pekan / 12 bulan / 1 tahun**; `sumObligations` menjumlah ekuivalen **per pos** (jadi angka tiap baris = total), `formatIntervalShort`, `parseIntervalCount` (hanya 1–12; kosong/0/13/desimal → `null`, tanpa clamp), `assertInterval`.
- `src/mocks/MockConvexStore.ts` + `MockConvexProvider.tsx` - aksi `setObligationInterval(id, unit, count)`; preset/kustom lahir bulanan, duplikat menyalin ritme.
- `src/components/ui/PaymentIntervalField.tsx` - input angka + chip Pekan/Bulan/Tahun + baris `≈ Rp X / bulan`; diekspor dari `@/components/ui`, terdaftar di `DESIGN.md` §7 dan styleguide §19.
- Langkah 3: judul "Pilih kewajiban rutin", chip preset ber-`meta "/bln"`, baris menampilkan `Rp X / 2 pekan` + `≈ Rp Y / bln`, kartu total berlabel **Cadangan bulanan**. Langkah 5 + beranda juga berlabel cadangan bulanan.

**Non-goal:** satuan harian, tanggal jatuh tempo/pengingat, kalender arus kas per bulan, frekuensi pemasukan/tabungan, konversi nominal saat satuan diganti.

**Verifikasi:** `npm run verify` bersih (guard design PASS, 103/103 test — naik dari 81, jadi 22 test ritme baru, `tsc --noEmit` bersih); `expo export --platform web` sukses. **Belum diuji manual** di device/browser (tidak ada kontrol device di sesi ini).

**Spec/plan:** `docs/superpowers/specs/2026-11-16-obligation-payment-interval-design.md`, `docs/superpowers/plans/2026-11-16-obligation-payment-interval.md`.

## 2026-11-16 - `master` menyatukan auth Clerk + ritme pembayaran

**Keadaan branch:** `feat/obligation-payment-interval` sudah tidak ada; isinya masuk ke `feat/clerk-auth` lewat fast-forward. Lalu `master` di-fast-forward ke `feat/clerk-auth` (`--ff-only`), karena `master` adalah ancestor langsung dan tidak punya commit unik. Hasil: `master` = `c6c3988`, **25 commit** di atas `2c7b57b` (14 auth + 8 ritme + 3 docs/`.gitignore`/skill). Tidak ada merge commit.

**Yang sekarang ada di `master`:** Clerk (login, daftar + kode email, Google SSO), mock auth **hilang**, `PaymentIntervalField` + matematika ritme pembayaran. `backup/pre-branch-fix` sudah dihapus; tidak ada remote, jadi semuanya masih lokal.

**`.gitignore`:** `.superpowers/` dan `skills-lock.json` diabaikan. `.agents/skills/**` **tidak** diabaikan (sudah ada 22 file skill Expo terlacak, jadi 8 skill `clerk-*` ikut di-commit agar konsisten).

**Verifikasi:** `npm run verify` bersih di `master` (guard design PASS, **103/103** test, `tsc --noEmit` bersih).

**Masih terbuka:** dev build native untuk Google (ditunda), instance production + `clerk deploy` (belum), plugin `@clerk/expo` dan `expo-secure-store` belum ada di `app.json`, `android.package`/`ios.bundleIdentifier` belum diisi, dan uji manual daftar + kode email, Device Trust, sesi setelah reload, serta tombol Keluar.

## 2026-11-19 — Backend Convex + rumah tangga bersama

**Goal:** mengganti `src/mocks/**` dengan backend Convex sungguhan (gratis, tanpa kartu kredit) yang menyimpan satu anggaran rumah tangga untuk beberapa akun Clerk.

**Skema (`convex/schema.ts`):** `households` (`name`, `inviteCode` unik, `createdByClerkId`, `createdAt`), `memberships` (`householdId`, `clerkUserId` unik, `email?`, `displayName`, `role` owner/member, `joinedAt`), `budgets` (satu per rumah tangga: `incomeCents`, `savingsCents`, `completedAt`, `updatedAt`), `obligations` (`householdId`, `presetId?`, `label`, `amountCents`, `intervalUnit`, `intervalCount`, `sortKey`). Semua uang integer sen; tidak ada angka turunan yang disimpan — Uang Bebas dihitung saat query.

**Fungsi publik (18):**
- `households.current|create|join|rename|rotateInviteCode|leave`. `householdId` selalu dari membership pemanggil, tidak pernah dari argumen. Owner tidak bisa keluar; tidak ada transfer kepemilikan atau hapus rumah tangga di v1.
- `budget.current` (query, `null` bila belum ada keanggotaan).
- `onboarding.setIncome|setSavings|toggleObligation|addCustomObligation|duplicateObligation|removeObligation|renameObligation|setObligationAmount|setObligationInterval|complete|reset`.

**Aturan yang mengikat:** undangan 8 karakter alfabet tanpa I/O/0/1, maksimal 10 anggota; nama rumah tangga 1–40 karakter; `complete()` menolak Uang Bebas negatif dan idempoten; `reset` owner-only; semua mutation memverifikasi identitas + keanggotaan.

**Client:** `src/providers/ConvexClientProvider.tsx` (`ConvexProviderWithClerk`), `src/hooks/useHousehold|useBudget|useBudgetActions|useBudgetDraft`, `src/utils/budgetDraft.ts`, `src/utils/intervalInput.ts`. Draft mengetik lokal lalu mengirim dengan debounce 400 ms (satu timer per field), `flush()` saat pindah langkah/blur/unmount, optimistic update untuk toggle/hapus, error logis dipetakan ke copy Indonesia. Nilai di luar `MAX_CENTS` ditolak sebelum masuk state supaya render tidak melempar.

**Layar:** `onboarding.tsx` menulis ke Convex (tanpa input "Nama akun"; reset pindah ke `/household`), `home.tsx` membaca Convex + ikon `Users` ke `/household` (tombol reset dev dihapus), `household.tsx` baru (buat/gabung, ubah nama owner, kode undangan + ganti kode owner, daftar anggota, reset onboarding owner dua ketukan, keluar untuk member), `index.tsx` gate tunggal berbasis `useConvexAuth` + data Convex.

**Deployment dev:** `dev:first-fennec-46` (Convex cloud), `CLERK_FRONTEND_API_URL` disetel di dashboard. `.env.local` dibuat otomatis oleh Convex CLI dan gitignored. **Backup pertama:** snapshot `npx convex export` disimpan di `C:\Users\Muhammad Mirsyah\AppData\Local\Temp\opencode\convex-backup-2026-11-19.zip` (di luar repo).

**Verifikasi:** `npm run verify` exit 0 (guard design PASS, 99/99 test, `tsc --noEmit` bersih); `expo export --platform web` exit 0 dan memuat rute `household`; skema + 18 fungsi terverifikasi live. **Belum diuji manual:** alur dua akun Clerk nyata (buat → onboarding → beranda → gabung → edit real-time), reset onboarding, rotate kode, keluar member.

**Masih terbuka:** uji dua akun nyata, instance production + `clerk deploy`, ekspor backup terjadwal. Temuan review layar (gate `budget === null`, baris optimistis read-only, `maxLength` label, aturan `shouldClearError` + banner yang bisa ditutup, gate `completedAt` di beranda dengan jalan keluar ke `/household` dari onboarding, back guard/konfirmasi keluar di `/household`, normalisasi kode undangan) sudah diperbaiki; sisa minor: spinner saat query memuat, kemungkinan kilasan form setelah create/join (perlu uji manual), dan mutation "buat anggaran" untuk keadaan invariant tanpa dokumen anggaran.

## 2026-12-09 - Gerbang kualitas (ESLint, Prettier, test discovery, CI)

**Goal:** `npm run verify` jadi satu-satunya definisi "selesai", tidak bergantung pada kebiasaan masing-masing developer.

**Ditambah:**
- `eslint.config.js` (flat config, `eslint-config-expo` SDK 58) + `eslint`, `eslint-config-expo`, `prettier`, `@types/node` di devDependencies (lewat `npx expo install --dev`).
- Aturan tambahan: `@typescript-eslint/consistent-type-imports` (error) dan `no-console` (error; dua log `__DEV__` diberi disable eksplisit).
- `.prettierrc.json` (printWidth 80, double quote, trailing comma all, `endOfLine: "auto"`) + `.prettierignore`.
- `tsconfig.test.json` + script `typecheck:test`; `__tests__` tetap dikecualikan dari tsconfig app.
- `types/css.d.ts` supaya `tsc` jalan di CI tanpa `expo-env.d.ts` (generated + gitignored).
- `.nvmrc` (24) + `engines.node >= 22.18.0` (syarat type stripping `node --test`).
- `.github/workflows/verify.yml` → `npm ci && npm run verify` pada push/PR.
- `.env.example` (nama variabel saja) dan README nyata (setup, env, commands, layout, QA manual).

**Diubah:**
- `scripts.test` sekarang glob `__tests__/**/*.test.{ts,mjs}` — test baru otomatis ikut tanpa mengedit package.json.
- `verify` = `check:design` + `lint` + `format:check` + `test` + `typecheck` + `typecheck:test`.
- Script `reset-project` dihapus (file target tidak ada).
- `PaymentIntervalField` tidak lagi `setState` di effect; sinkronisasi prop `count` dilakukan saat render lewat `syncedCount`.
- `convex/onboarding.ts` impor duplikat digabung; `useAuthUser` memakai `T[]`.
- 30 file dinormalisasi Prettier (formatting saja, tanpa perubahan perilaku).

**Bug ikut tertangkap:** `tsc` pada test menemukan 3 fixture `Rhythm` membawa `id` yang tidak ada di tipe.

**Verifikasi:** `npm run verify` exit 0 (design PASS, lint bersih, format bersih, 104/104 test, tsc app + test bersih). Simulasi CI tanpa `.expo/` dan `expo-env.d.ts` juga `tsc` exit 0.

## 2026-12-09 - Repo publik: konfigurasi tool agent dikeluarkan

**Konteks:** repo dipindah dari private ke public. Audit menemukan 60 file `.agents/skills/**` dan `.claude/settings.json` ikut ter-commit — itu payload tool, bukan kode produk.

**Keputusan:**
- `.agents/` dan `.claude/` sekarang di-ignore dan di-untrack (`git rm -r --cached`); file lokal tetap ada.
- `skills-lock.json` justru **di-commit** sebagai manifest skill Clerk (source + hash), supaya set skill bisa dipulihkan tanpa membawa payload-nya.
- `.vscode/` tetap tracked (konsistensi editor), `convex/_generated/**` tetap tracked (dibutuhkan `tsc` di CI), `docs/superpowers/**` tetap tracked (riwayat keputusan).
- Audit: `git ls-files | git check-ignore --no-index --stdin` kosong; `.env.local`, `.env`, `.expo/`, `dist/`, `expo-env.d.ts` tidak pernah masuk history.

## Next up

- **Fase 2:** satukan domain bersama (`shared/` untuk money/presets/rules), satu peta error → copy, semua akses Convex lewat `src/hooks`, pecah `onboarding.tsx` per langkah, tambah `LoadingScreen` + `ErrorBoundary`.
- **Fase 3:** perluas guard ke R6 (`font-bold/semibold/sans`) + R7 (prop warna mentah), `convex-test` untuk mutation, test hook, indeks status di `docs/`.
- **Fase 4:** approve/tolak spec monthly-closing sebelum mengubah `convex/schema.ts`.
- Manual check alur dua akun (buat/gabung rumah tangga, edit real-time, rotate kode, keluar member) di web + HP.
- Manual check ritme kewajiban (tiap 2 pekan, tahunan) di HP.
- Siapkan instance Convex production + backup terjadwal sebelum dipakai keluarga.
- Rapikan AGENTS.md yang masih menyebut `src/mocks/**` dan `prompts/`.
- Optional: VS Code `tailwindCSS.classAttributes` for custom `*ClassName` props.
