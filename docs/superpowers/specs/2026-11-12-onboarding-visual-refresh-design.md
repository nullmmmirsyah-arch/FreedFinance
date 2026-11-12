# Onboarding Visual Refresh — Design

Tanggal: 2026-11-12
Status: disetujui (user memilih "default", sasaran utama susunan & komponen)
Scope: `src/app/login.tsx`, `src/app/onboarding.tsx`, `src/app/home.tsx`,
`src/components/ui/**`, `src/app/styleguide.tsx`, `src/utils/currency.ts`,
`__tests__/currency.test.ts`, `DESIGN.md`, `MEMORY.md`

Sumber visual: `design on-boarding.txt` (login, langkah 1–3, 5, 6).

## Intent

Menyamakan alur auth + onboarding dengan bahasa visual dokumen acuan: sage/krem
yang tenang, kartu elevasi, header langkah, progress berpersentase, chip preset
berikon + nominal ringkas, ringkasan anggaran, dan selebrasi. Yang diubah adalah
**susunan dan tampilan**; perilaku mock, aturan uang integer sen, dan edit
inline kewajiban tetap utuh.

## Non-goals

- Tidak menambah token warna, token spasi, library ikon, atau font baru.
- Tidak mengubah `convex/`, `app.json`, `.env`, atau schema.
- Tidak mengubah perilaku store/auth kecuali yang sudah ada.
- Tidak menambah foto/ilustrasi raster; tidak memakai aset eksternal.
- Tidak memakai ulang `src/app/styleguide.tsx` sebagai layar produk.

## Anti-goals

- Nominal tampil tanpa `tabular` atau tanpa `formatIDR`/`formatIDRCompact`.
- Hex literal, arbitrary color class, `StyleSheet.create`, `font-bold`/
  `font-semibold` untuk teks.
- Komponen visual baru ditulis inline di layar padahal dipakai di >1 layar.
- Uang Bebas negatif lolos ke langkah berikutnya.

## Pemetaan dokumen → sistem kita

| Dokumen | Kita |
|---|---|
| `space-lg` / `margin` / `space-xs` | skala Tailwind `gap-6` / `p-5` / `gap-2` |
| `display-mobile`, `body-medium` | `AppText variant="display"`, `body`/`label` |
| Material Symbols | `lucide-react-native`, warna dari `useThemeColors()` |
| `primary-sage` #48714F, `accent-container`, `success-container` | token identik, tanpa token baru |
| Foto emblem/lifestyle | `IconTile` (sage/accent) + ikon Lucide |
| `Ingat saya`, `Lupa password?` | tidak ditampilkan (dead end di mock) |
| Toast, loading palsu | tidak ditampilkan; status nyata lewat `StatusBanner` |

## Keputusan (default builder)

- **Login:** tombol "Gunakan" untuk mengisi email/password (nyata), toggle
  lihat password (nyata), banner kredensial mock, tombol Masuk + Reset Auth.
- **Langkah 2 & 4:** chip pilihan cepat nominal (nyata lewat `setIncome` /
  `setSavings`). Langkah 4 mengikuti pola langkah 2 walau tidak ada di dokumen.
- **Langkah 3:** chip berikon + nominal ringkas + tanda centang; kartu edit
  inline (nama, nominal, hapus) dipertahankan; ringkasan + total di bawahnya.
- **Langkah 6 & home:** memakai bahasa visual yang sama.
- **Header:** tombol kembali memanggil `setStep(step - 1)`; ikon brand memakai
  `Leaf` di dalam tile `primary-container`; avatar memakai `UserRound`.

## Komponen baru / perluasan (semua di `src/components/ui`)

Baru:

- `AppHeader` — `title`, `onBack?`. Baris: back `IconButton`, tile brand,
  judul, avatar tile.
- `StepProgress` — `step`, `total`, `label?`. Menampilkan "Langkah X dari N",
  persentase, dan `ProgressBar`.
- `IconTile` — `icon`, `tone: sage|accent|neutral`, `size: sm|md|lg`.
  Kotak rounded dengan ikon berwarna token.

Perluasan:

- `Chip` — `icon?`, `meta?` (nominal ringkas, tabular), `showCheck?`.
- `Input` — `size?: "md" | "lg"` (amount besar di langkah 2/4),
  `trailingIcon?` + `onTrailingPress?` + `trailingLabel?` (mata password).
- `StatusBanner` — `tone: "info"` dan `title?`.
- `FreeSpendingCard` — `label?`, `caption?`, `footer?: ReactNode`,
  `icon?`. Default tetap seperti sekarang.

## Utilitas

`formatIDRCompact(cents): string` di `src/utils/currency.ts`:

- `0` → `Rp 0`
- < 1 juta rupiah → `Rp 300rb`, `Rp 150rb`, `Rp 1,2rb` (satu desimal, buang
  `,0`)
- ≥ 1 juta rupiah → `Rp 1,5jt`, `Rp 10jt`, `Rp 1.500jt`
- Ditolak `RangeError` bila `cents` bukan integer.

## Verifikasi

- `npm test` (tambah test compact) + `npm run check:design` + `tsc --noEmit`.
- `npx expo export --platform web`.
- Manual: `npx expo start` untuk login → 6 langkah → home.
