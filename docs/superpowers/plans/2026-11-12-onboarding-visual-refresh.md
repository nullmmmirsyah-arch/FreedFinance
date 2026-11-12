# Onboarding Visual Refresh — Implementation Plan

> **For agentic workers:** Execute task-by-task. Steps use checkbox syntax.
> Spec: `docs/superpowers/specs/2026-11-12-onboarding-visual-refresh-design.md`

**Goal:** Menyamakan login, langkah onboarding 1–6, dan home dengan susunan &
komponen visual dokumen acuan tanpa mengubah perilaku mock.

**Architecture:** Layar hanya merangkai primitif `src/components/ui`; nilai uang
tetap integer sen dan diformat lewat `src/utils/currency.ts`. Tidak ada token
atau library baru.

**Tech Stack:** Expo SDK 58, expo-router, NativeWind v5, React 19, TS strict,
`node --test`, `lucide-react-native`.

## Global Constraints

- Nominal integer sen; tampilan lewat `formatIDR`/`formatIDRCompact`; semua teks
  nominal `tabular`.
- Tanpa hex literal, arbitrary color, `StyleSheet.create`, `font-bold`/
  `font-semibold`/`font-sans`.
- Komponen visual dipakai >1 layar wajib di `src/components/ui` + diekspor dari
  `index.ts` + masuk `styleguide.tsx` + tabel `DESIGN.md`.
- `npm run verify` hijau; `expo export --platform web` sukses.

## Review Focus

1. Persentase progress tidak pernah >100 atau NaN saat `step` 1–6.
2. `formatIDRCompact` tidak kehilangan presisi dan menolak float.
3. Kartu edit kewajiban tetap memakai satu sumber data store (tanpa state lokal).
4. Uang Bebas negatif tetap memblokir langkah dan memunculkan banner warning.
5. Layout tidak memakai foto/aset eksternal; semua ikon dari Lucide.

---

### Task 1: Compact Rupiah formatter

**Files:** `src/utils/currency.ts`, `__tests__/currency.test.ts`

- [ ] Tulis test gagal: `0 → "Rp 0"`, `30_000_000 → "Rp 300rb"`,
      `1_200 → "Rp 12rb"`? (pakai kasus nyata: `1_500_000` sen = Rp 15.000 →
      `"Rp 15rb"`), `150_000_000 → "Rp 1,5jt"`, `1_000_000_000 → "Rp 10jt"`,
      `1_250_000_000_00` → `"Rp 1.250jt"`, float → `RangeError`.
- [ ] Jalankan `node --test __tests__/currency.test.ts` → FAIL.
- [ ] Implementasi `formatIDRCompact`:
      rupiah = `Math.trunc(cents / 100)`; `< 1_000_000` → bagi 1.000 dengan
      maksimal satu desimal (`rb`); selain itu bagi 1_000_000 (`jt`); desimal
      memakai koma, buang `,0`; ribuan pada bagian bulat memakai titik.
- [ ] Test PASS + `npm test`.

### Task 2: Primitives

**Files:** `src/components/ui/IconTile.tsx`, `AppHeader.tsx`, `StepProgress.tsx`,
`Chip.tsx`, `Input.tsx`, `StatusBanner.tsx`, `FreeSpendingCard.tsx`, `index.ts`,
`src/app/styleguide.tsx`, `DESIGN.md`

- [ ] `IconTile`: `tone` sage/accent/neutral, `size` sm/md/lg, ikon Lucide warna
      token; `rounded-xl`/`rounded-2xl` sesuai ukuran.
- [ ] `AppHeader`: back opsional (`ArrowLeft`), tile brand `Leaf`, judul,
      avatar `UserRound`.
- [ ] `StepProgress`: "Langkah X dari N", persentase bulat, `ProgressBar`.
- [ ] `Chip`: tambah `icon?`, `meta?`, `showCheck?`; render ikon + teks +
      meta tabular + `Check` saat selected; default tampilan lama tidak berubah.
- [ ] `Input`: `size` md/lg (teks amount 32px bold), `trailingIcon` +
      `onTrailingPress` + `trailingLabel`.
- [ ] `StatusBanner`: `tone="info"` (ikon `Info`, `bg-primary-container`,
      teks primary) + `title?`.
- [ ] `FreeSpendingCard`: `label`, `caption`, `footer`, `icon`; default sama.
- [ ] Daftarkan di `index.ts`; tampilkan varian baru di `styleguide.tsx`; update
      tabel komponen `DESIGN.md`.
- [ ] `npx tsc --noEmit`, `npm run check:design`, `npm test`.

### Task 3: Login

**Files:** `src/app/login.tsx`

- [ ] Susunan: brand block (tile `Leaf` + badge "Tenang & Terukur" + display
      "FreedFinance" + caption), `Card` elevasi berisi banner info kredensial,
      input email (ikon `Mail` + tombol "Gunakan"), input password (ikon `Lock`
      + toggle `Eye`/`EyeOff` + tombol "Gunakan"), error banner, tombol Masuk
      (`ArrowRight`) + Reset Auth (`RotateCcw`), footer `ShieldCheck`.
- [ ] Pertahankan `signIn`/`resetAuth` dan validasi yang ada.
- [ ] `tsc` + `check:design`.

### Task 4: Onboarding langkah 1–3

**Files:** `src/app/onboarding.tsx`

- [ ] Langkah 1: `StepProgress`, hero card (tile `Leaf`, badge prinsip, judul
      dua warna, body), 3 pilar berikon, catatan accent, CTA "Mulai Sekarang".
- [ ] Langkah 2: `AppHeader`, `StepProgress`, `FreeSpendingCard` label
      "Uang Bebas Sementara", kartu input amount `size="lg"`, chip cepat
      5/10/15/20 jt, catatan accent, footer Kembali/Lanjut.
- [ ] Langkah 3: `AppHeader`, `StepProgress`, hero dengan footer persamaan
      (`Gaji − Kewajiban`), chip preset berikon + `formatIDRCompact` +
      `showCheck`, kartu edit inline (tile ikon per preset, nama, nominal,
      hapus), ringkasan + counter + total, banner status, footer.
- [ ] Peta ikon preset: listrik `Zap`, air `Droplets`, internet `Wifi`,
      sewa `House`, transport `TrainFront`, cicilan `CreditCard`,
      dapur `ShoppingBasket`, pendidikan `GraduationCap`.
- [ ] `tsc` + `check:design` + `npm test`.

### Task 5: Onboarding langkah 4–6

**Files:** `src/app/onboarding.tsx`

- [ ] Langkah 4: pola langkah 2 (header, progress, hero, input `lg`, Stepper,
      chip cepat 500rb/1jt/2jt/3jt, catatan accent, footer).
- [ ] Langkah 5: hero pill free spending + badge "Aman", judul, kartu ringkasan
      anggaran (dot `bg-primary`/`bg-warning`/`bg-muted`, nominal minus),
      highlight Uang Bebas, kartu identitas akun (input nama + pill email),
      footer Kembali/Buat Akun.
- [ ] Langkah 6: `StepProgress` 100%, `FreeSpendingCard` label "Uang Bebas
      Anda" + caption + footer, kartu selebrasi accent (nama akun, jumlah
      kewajiban, tabungan), tombol "Selesai & Buka Beranda" + Reset, footer.
- [ ] `tsc` + `check:design` + `npm test`.

### Task 6: Home, docs, verifikasi akhir

**Files:** `src/app/home.tsx`, `MEMORY.md`, `DESIGN.md`

- [ ] Home: header sapaan + email + avatar, `FreeSpendingCard`, kartu akun,
      kartu kewajiban berikon, tombol dev.
- [ ] `MEMORY.md`: catat refresh visual + `formatIDRCompact` + primitif baru.
- [ ] `npm run verify` dan `npx expo export --platform web`.
- [ ] Commit per task dengan pesan `feat(ui): ...` / `feat(onboarding): ...`.
