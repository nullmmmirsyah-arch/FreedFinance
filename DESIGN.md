# FreedFinance Design System

Aturan hidup untuk semua UI di aplikasi ini. Dokumen ini diturunkan dari
`docs/design/ui-guidelines.md`, sudah dikoreksi untuk NativeWind v5, dan
diverifikasi lewat `scripts/check-design.mjs`. Kalau kode dan dokumen ini
bertentangan, **dokumen ini yang benar** — perbaiki kodenya.

## 1. Prinsip & vibe

- **Tenang, bukan ramai.** Sage/emerald sebagai warna utama, krem hangat sebagai
  aksen. Tidak ada gradient mencolok, tidak ada warna neon.
- **Uang adalah bintang.** Nominal selalu paling menonjol di kartunya, memakai
  angka tabular agar tidak "menari" saat nilainya berubah.
- **Aman > cantik.** Kontras teks minimal 4.5:1, elemen UI minimal 3:1. Warna
  yang gagal kontras tidak dipakai, seindah apa pun.
- **Satu bahasa.** Semua layar memakai komponen dari `src/components/ui`. Tidak
  ada komponen UI baru di luar folder itu.

## 2. Token warna

Sumber kebenaran: `@theme` di `global.css`. Cermin untuk kebutuhan JS (mis. warna
ikon Lucide): `src/constants/theme.ts`. Keduanya dijaga tetap sinkron oleh
`npm run check:design`.

| Token | Kelas | Light | Dark | Dipakai untuk |
|---|---|---|---|---|
| `background` | `bg-background dark:bg-background-dark` | `#FFFFFF` | `#0F172A` | Kanvas layar |
| `surface` | `bg-surface dark:bg-surface-dark` | `#F4F6F5` | `#1E293B` | Kartu, panel, nav bar |
| `surface-elevated` | `bg-surface-elevated dark:bg-surface-elevated-dark` | `#FFFFFF` | `#283548` | Input, modal, sheet, dropdown |
| `border` | `border-border dark:border-border-dark` | `#E2E8F0` | `#334155` | Garis pemisah, outline kartu |
| `foreground` | `text-foreground dark:text-foreground-dark` | `#1E293B` | `#F8FAFC` | Teks utama |
| `muted` | `text-muted dark:text-muted-dark` | `#5B6B82` | `#94A3B8` | Tanggal, catatan, label sekunder |
| `primary` | `bg-primary dark:bg-primary-dark` | `#48714F` | `#6EE7B7` | Tombol primary, aksen utama |
| `primary-foreground` | `text-primary-foreground dark:text-primary-foreground-dark` | `#FFFFFF` | `#0F172A` | Teks di atas primary |
| `primary-sage` | `border-primary-sage text-primary-sage bg-primary-sage` | `#48714F` | `#529E72` | Aksen sage di dark (border highlight) |
| `primary-container` | `bg-primary-container dark:bg-primary-container-dark` | `#EBF4EE` | `#193325` | Chip aktif, badge aman, highlight |
| `accent` | `bg-accent dark:bg-accent-dark` | `#FFF6E0` | `#FDE68A` | Aksen hangat, badge keluarga |
| `accent-container` | `bg-accent-container dark:bg-accent-container-dark` | `#FFFBF0` | `#332815` | Lingkaran ikon kategori, tag |
| `accent-foreground` | `text-accent-foreground dark:text-accent-foreground-dark` | `#8A6D3B` | `#FDE68A` | Teks/ikon di atas accent |
| `success` | `text-success dark:text-success-dark` | `#48714F` | `#86EFAC` | Status anggaran aman |
| `success-container` | `bg-success-container dark:bg-success-container-dark` | `#EBF4EE` | `#193325` | Latar banner sukses |
| `warning` | `text-warning dark:text-warning-dark` | `#AD5238` | `#FB923C` | Peringatan lembut, indikator |
| `warning-container` | `bg-warning-container dark:bg-warning-container-dark` | `#FFF6E0` | `#3A2312` | Latar banner peringatan |
| `danger` | `bg-danger dark:bg-danger-dark` | `#AD5238` | `#FB923C` | Aksi destruktif (nilai = warning, maksud beda) |

Catatan penting:

- Di light, `primary-sage` sama dengan `primary`. Tetap tulis
  `bg-primary dark:bg-primary-sage` agar maksudnya eksplisit.
- Nilai light `muted`, `primary`/`success`, dan `warning`/`danger` **sengaja
  digelapkan** dari guideline awal demi kontras AA. Jangan dikembalikan.
- `warning-container` tetap krem hangat — itu yang menjaga banner peringatan
  terasa tenang, bukan merah menyala.

## 3. Tipografi

Font: **Nunito**, 5 wajah statis yang dimuat di `src/app/_layout.tsx`.

| Token | Kelas | Font |
|---|---|---|
| `--font-nunito` | `font-nunito` | `Nunito_400Regular` |
| `--font-nunito-medium` | `font-nunito-medium` | `Nunito_500Medium` |
| `--font-nunito-semibold` | `font-nunito-semibold` | `Nunito_600SemiBold` |
| `--font-nunito-bold` | `font-nunito-bold` | `Nunito_700Bold` |
| `--font-nunito-extrabold` | `font-nunito-extrabold` | `Nunito_800ExtraBold` |

**Jangan pakai `font-sans`.** `nativewind/theme` menimpa `--font-sans` dengan
font sistem di iOS/Android, jadi teks akan jatuh ke font sistem. **Jangan pakai
`font-bold`/`font-semibold`** untuk teks Nunito: utility weight tidak memilih
wajah statis dengan andal di React Native. Pilih wajahnya lewat token
`font-nunito-bold`, dst.

Skala teks lewat `AppText variant`:

| Variant | Size / Leading | Weight | Dipakai |
|---|---|---|---|
| `display` | 32 / 40 | bold | Judul besar layar |
| `heading` | 24 / 32 | semibold | Judul seksi, nominal kartu |
| `title` | 18 / 24 | bold | Judul kartu, nama transaksi |
| `body` | 16 / 24 | regular | Teks isi |
| `label` | 14 / 20 | semibold | Tombol, label input, item nav |
| `caption` | 13 / 18 | medium | Tanggal, catatan, helper |

**Aturan tabular figures:** setiap teks nominal uang wajib `tabular-nums`.
Pakai prop `tabular` di `AppText` (atau kelas `tabular-nums` di `Text`).
Komponen nominal (`FreeSpendingCard`, `TransactionItem`, `Input variant="amount"`,
`Stepper`) sudah selalu memakainya.

## 4. Bentuk & elevation

- Radius: tombol & input `rounded-xl`, kartu `rounded-2xl`, chip/badge/lingkaran
  ikon `rounded-full`.
- Spasi: skala Tailwind standar (`gap-2/3/4`, `p-4/5/6`). Tidak ada token spasi
  baru.
- Light: `shadow-sm` hanya untuk permukaan `surface-elevated`.
- Dark: **tanpa** `shadow-*`. Kedalaman dibangun dari border
  (`border-border-dark`) dan highlight `border-primary-sage/30
  dark:border-primary-sage-dark/30`.
- Border glow `/30` (kartu highlight, banner status) bersifat **dekoratif**:
  bukan satu-satunya penanda komponen, jadi dikecualikan dari aturan 3:1.
  Border yang membawa informasi (pemisah, outline input) wajib memakai token
  `border-border` dan memenuhi 3:1.

## 5. Ikonografi

- Library: `lucide-react-native`. Ikon selalu diteruskan sebagai tipe
  `LucideIcon` ke komponen; komponen yang menentukan warnanya.
- Stroke: `2` untuk ukuran ≥ 20, `2.2–2.4` untuk ukuran 16–18.
- Warna ikon diambil dari `useThemeColors()` — tidak pernah hex literal.
- Ikon kategori selalu di dalam lingkaran: `bg-accent-container` (hangat) atau
  `bg-primary-container` (sage), masing-masing dengan varian `-dark`.

## 6. Aturan kontras (sudah diukur, bukan diasumsikan)

| Kombinasi | Rasio | Verdict |
|---|---|---|
| light: `#48714F` + teks putih | 5.60:1 | AA |
| light: `#5B6B82` di surface `#F4F6F5` | 5.00:1 | AA |
| light: `#AD5238` di surface `#F4F6F5` | 4.79:1 | AA |
| light: `#AD5238` di `#FFF6E0` | 4.83:1 | AA |
| dark: `#6EE7B7` + teks `#0F172A` | 11.7:1 | AAA |
| dark: `#529E72` + teks putih | 2.93:1 | **dilarang untuk teks** |
| dark: `#94A3B8` di `#0F172A` | 6.84:1 | AA |

Aturan: teks ≥ 4.5:1, elemen UI (ikon/border) ≥ 3:1. `primary-sage` tidak boleh
menjadi latar teks — hanya aksen/non-teks. Pengecualian: border glow `/30`
(card highlight, banner status) dekoratif — lihat §4.

## 7. Komponen

Semua diekspor dari `@/components/ui` dan hanya menerima prop **semantik**
(`variant`, `tone`, `size`). Tidak ada prop warna mentah.

| Komponen | Prop inti | Contoh |
|---|---|---|
| `Screen` | `scroll?`, `className?` (menangani keyboard + dismiss-on-drag) | `<Screen>…</Screen>` |
| `AppHeader` | `title`, `onBack?`, `backLabel?` | `<AppHeader title="Kewajiban" onBack={prev} />` |
| `StepProgress` | `step`, `total`, `tone?` | `<StepProgress step={3} total={6} />` |
| `AppText` | `variant`, `tone`, `tabular` | `<AppText variant="heading" tabular>` |
| `Button` | `variant`: `primary`/`secondary`/`ghost`/`danger`/`surface`, `size`, `loading`, `disabled`, `iconLeft`, `iconRight`, `leading?` (node non-Lucide), `fullWidth` | `<Button iconLeft={Plus}>Tambah</Button>` |
| `IconButton` | `icon`, `tone`, `size`, `disabled`, `accessibilityLabel` | `<IconButton icon={Search} accessibilityLabel="Cari" />` |
| `IconTile` | `icon`, `tone`: `sage`/`accent`/`neutral`, `size`: `sm`/`md`/`lg` | `<IconTile icon={Wallet} tone="sage" />` |
| `Card` | `variant`: `default`/`elevated`/`highlight` | `<Card variant="highlight">…</Card>` |
| `Badge` | `tone`: `safe`/`accent`/`neutral`/`danger`/`outline` | `<Badge tone="neutral">Rutin</Badge>` |
| `Chip` | `selected`, `tone`: `solid`/`subtle`, `disabled`, `icon?`, `meta?`, `count?`, `showCheck?` | `<Chip selected icon={Zap} meta="Rp 300rb" count={3}>Listrik</Chip>` |
| `Input` | `variant`: `text`/`amount`, `label`, `hint`, `error`, `leadingIcon`, `trailingIcon`, `size`, `onTrailingPress` | `<Input variant="amount" value={cents} onValueChange={setCents} />` |
| `PaymentIntervalField` | `unit`, `count`, `monthlyEquivalentCents`, `onChange` | `<PaymentIntervalField unit="month" count={1} monthlyEquivalentCents={30_000_000} onChange={setRhythm} />` |
| `SegmentedControl` | `options`, `value`, `onChange` | `<SegmentedControl options={…} value={v} onChange={setV} />` |
| `Stepper` | `value` (sen), `step`, `min`, `max`, `onChange` | `<Stepper value={v} step={500_000} min={0} max={100_000_000} onChange={setV} />` |
| `ProgressBar` | `value` (0–100), `tone`: `safe`/`warning` | `<ProgressBar value={68} />` |
| `StatusBanner` | `tone`: `success`/`warning`/`info`, `title?`, `onDismiss?` | `<StatusBanner tone="warning" onDismiss={clear}>…</StatusBanner>` |
| `SettingsRow` | `title`, `subtitle`, `leadingIcon`, `trailing`, `onPress` | `<SettingsRow title="Akun Keluarga" leadingIcon={Users} />` |
| `TransactionItem` | `title`, `date`, `amount` (sen), `tone`: `expense`/`income`, `icon` | `<TransactionItem title="Listrik" date="12 Okt 2023" amount={15_000_000} icon={Receipt} />` |
| `FreeSpendingCard` | `amount` (sen), `status`, `label?`, `statusLabel?`, `caption?`, `icon?`, `footer?` | `<FreeSpendingCard amount={435_000_000} />` |
| `BottomNavBar` | `items`, `activeKey`, `onChange` | `<BottomNavBar items={items} activeKey={k} onChange={setK} />` |
| `Divider` | `label?`, `className?` | `<Divider label="atau" />` |
| `GoogleMark` | `size?` (default 18), warna dari `foreground` | `<GoogleMark />` |

**Kontrak uang:** semua nominal adalah **integer sen** (mis. `Rp 4.350.000` =
`435_000_000`). Format hanya di layer UI lewat `src/utils/currency.ts`
(`formatIDR`, `formatIDRCompact`, `parseIDRToCents`, `formatIDRInput`).
`ProgressBar.value` adalah persen, bukan uang.

**Kontrak money rhythm:** `Obligation.amountCents` adalah nominal **per
pembayaran**, bukan per bulan. Ritme disimpan di `intervalUnit`
(`week`/`month`/`year`) + `intervalCount` (1–12). Ekuivalen bulanan memakai
konvensi **52 pekan / 12 bulan / 1 tahun** dan dibulatkan **ke atas per pos**
lewat `monthlyEquivalentCents` sebelum dijumlah, sehingga kewajiban tidak
pernah ditaksir terlalu rendah. UI wajib menampilkan nominal per pembayaran
dan `≈ … / bln` berdampingan; total yang dipotong dari uang bebas berlabel
"cadangan bulanan".

**Kontrak keyboard:** `Screen` adalah satu-satunya tempat keyboard ditangani.
Ia membungkus isi dengan `KeyboardAvoidingView` (`behavior="padding"` di Android
karena Expo berjalan edge-to-edge) dan memberi `ScrollView`
`automaticallyAdjustKeyboardInsets` (iOS), `keyboardShouldPersistTaps="handled"`
(tombol tetap bisa ditekan saat keyboard terbuka), dan
`keyboardDismissMode="on-drag"` (geser untuk menutup). Layar **tidak** boleh
menambah `KeyboardAvoidingView` sendiri; kalau sebuah layar butuh perilaku lain,
perluas `Screen`, bukan menduplikasinya.

**Pola edit inline (form panjang):** satu baris ringkas per entitas (ikon, nama,
nominal tabular) yang membuka editor hanya untuk baris aktif, dengan tombol
"Selesai" yang menutup editor sekaligus `Keyboard.dismiss()`. Alasannya: form
yang selalu terbuka penuh membuat kolom di bawah tertutup keyboard dan
memaksa pengguna menggulir jauh. Navigasi antar langkah selalu memanggil
`Keyboard.dismiss()`.

## 8. Lima larangan

1. **Hex literal** (`#rrggbb`) di `src/app/**` dan `src/components/**` → R3.
2. **Arbitrary color class** (`bg-[#…]`, `text-[#…]`, `border-[#…]`, `fill-[#…]`,
   `stroke-[#…]`) → R4.
3. **`StyleSheet.create`** untuk styling komponen → R5. Pakai `className`; inline
   `style` hanya untuk nilai non-warna yang dinamis (mis. `width` ProgressBar).
4. **Prop warna mentah** (`color="#…"`, `backgroundColor: …`) di API komponen.
   Komponen hanya menerima `tone`/`variant`/`size`.
5. **`font-bold` / `font-semibold` / `font-sans`** untuk teks Nunito. Pakai
   `font-nunito-bold`, `font-nunito-semibold`, `font-nunito`.

Kelima larangan ini juga ditegakkan otomatis untuk R3–R5 oleh
`npm run check:design`; nomor 4–5 ditegakkan oleh review dan dokumen ini.

## 9. Menambah atau mengubah token

Token bukan "tambahan lokal". Ubah **tiga tempat sekaligus**:

1. `global.css` di dalam blok `@theme` — `--color-<nama>` dan
   `--color-<nama>-dark`.
2. `src/constants/theme.ts` — kunci camelCase yang sama (`nama` →
   `--color-nama`). Urutan hex harus `light` lalu `dark`.
3. `DESIGN.md` tabel §2 — nilai dan alasan pemakaian.

Lalu jalankan `npm run check:design`. Guard akan gagal kalau nilai light/dark
sebuah token di `theme.ts` berbeda dari `@theme` (R1) — termasuk kalau light dan
dark tertukar — atau kalau token hanya ada di salah satu tempat (R2, dua arah).

Untuk font, tambahkan `--font-nunito-*` di `@theme` **dan** pastikan wajahnya
dimuat di `src/app/_layout.tsx`.

## 10. Verifikasi

```bash
npm run check:design   # R1–R5
npm test               # test currency + guard
npx tsc --noEmit       # tipe
npm run verify         # ketiganya sekaligus
```

Untuk look & feel: jalankan `npx expo start`, buka layar
`src/app/styleguide.tsx` — itu **living style guide** berisi semua komponen
dalam light dan dark (ganti tema sistem untuk memeriksa dark). Halaman ini
sengaja tidak ditautkan dari navigasi produk; `src/app/index.tsx` adalah gate
auth/onboarding.

## 11. Catatan teknis (NativeWind v5 / Tailwind 4)

- Token didefinisikan CSS-first di `@theme` dalam `global.css`. **Tidak ada
  `tailwind.config.js`** dan jangan dibuat — konfigurasi JS tidak lagi dibaca.
- `dark:` berarti `@media (prefers-color-scheme: dark)`. `darkMode: 'class'`
  tidak didukung. Dark mode **mengikuti preferensi sistem**; tidak ada toggle
  in-app.
- `tailwindcss/preflight.css` sengaja diimpor di layer `base`; jangan dihapus.
- `nativewind/theme` diimpor setelah layer Tailwind agar utility NativeWind
  (`elevation-*`, `ripple-*`, varian `ios:`/`android:`) tersedia.
