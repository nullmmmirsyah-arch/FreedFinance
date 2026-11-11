# FreedFinance Design System — Design Doc

- **Tanggal:** 2026-11-11
- **Status:** menunggu persetujuan
- **Sumber kebenaran visual:** `docs/design/ui-guidelines.md` (salinan guideline di dalam repo) + dua mockup (light & calming dark mode). Mockup tidak bisa disimpan sebagai file; komposisinya diterjemahkan ke §14.

---

## 1. Intent & Why

FreedFinance harus terasa **tenang, aman, dan tidak menghakimi**. Tujuan desainnya menurunkan *financial anxiety*: tidak ada merah agresif, tidak ada hitam pekat, angka uang selalu rata dan mudah dibaca siang maupun malam.

Masalahnya bukan sekadar "belum ada warna". Belum ada **satu tempat** yang menentukan warna, ukuran, dan bentuk. Tanpa itu, setiap developer/agent akan menulis nilai sendiri, dan tampilan menyimpang seiring waktu. Design system ini dibangun sebagai: satu sumber token + satu lapisan komponen + satu penjaga otomatis.

## 2. Goals

1. Token warna light & calming dark mode resmi, dipakai lewat kelas semantik.
2. Hierarki tipografi (Nunito) + aturan tabular figures untuk semua nominal uang.
3. Lapisan komponen dasar `src/components/ui/` sebagai satu-satunya cara membangun UI.
4. Jaminan konsistensi lintas developer/agent: dokumen aturan (`DESIGN.md`), aturan keras di `AGENTS.md`, dan penjaga otomatis (`npm run check:design`).
5. Satu layar referensi nyata (bukan mockup HTML) untuk verifikasi visual light + dark.

## 3. Non-goals

- Tidak membangun fitur/bisnis (Convex, kalkulasi Uang Bebas Pakai, navigasi antar layar). Layar referensi memakai data statis.
- Tidak membuat sistem tema baru (mis. toggle manual in-app). Dark mode mengikuti preferensi sistem.
- Tidak menambah library varian (`tailwind-variants`/`cva`) atau state manager.
- Tidak mengubah `app.json` selain yang sudah ada (`userInterfaceStyle` sudah `automatic`).

## 4. Anti-goals

- Hidup dengan hex/token duplikat antar komponen (drift).
- Merah agresif untuk peringatan, atau hitam pekat `#000000` sebagai background.
- Komponen yang menerima prop warna bebas (`color="red"`), sehingga tema bisa di-bypass.
- Design system yang hanya ada di dokumen tapi tidak ditegakkan — itulah kegagalan utama yang disebut user ("konsisten walaupun berganti developer/agent").

## 5. Constraints (nyata di repo)

| Fakta | Konsekuensi |
|---|---|
| NativeWind **v5 RC / Tailwind 4 CSS-first** | Token via `@theme` di `global.css`. **Tidak ada** `tailwind.config.js`. Snippet §5 guideline tidak bisa dipakai apa adanya. |
| `dark:` di v5 = `@media (prefers-color-scheme: dark)` | Strategi `darkMode: 'class'` **tidak didukung** (qualified selector ditolak compiler native). Dark mode = preferensi sistem. `app.json` sudah `automatic` + `expo-system-ui` terpasang. |
| Belum ada folder `components/`, `hooks/`, `constants/` | Semua dibuat baru. |
| Belum ada font di `assets/` | Tambah `@expo-google-fonts/nunito` (disetujui user). |
| Belum ada ESLint config / Jest | Penjaga = script Node tanpa dependency (`scripts/check-design.mjs`), bukan plugin baru. |
| Hanya ada `src/app/index.tsx` (placeholder) | Boleh diganti layar referensi tanpa merusak fitur lain. |
| Guideline tidak punya token untuk beberapa komponen (success, border container dark, dll.) | Dilengkapi; semua tambahan ditandai **[EKSTENSI]** di §7 dan butuh persetujuan. |

## 6. Keputusan yang sudah diambil (bersama user)

| # | Topik | Keputusan |
|---|---|---|
| 1 | Scope | Opsi 1: token + layer komponen + guardrail otomatis |
| 2 | Font | **Nunito** (`@expo-google-fonts/nunito`) |
| 3 | Border light | **`#E2E8F0`** (dokumen) |
| 4 | Accent container dark | **`#332815`** (dokumen) |
| 5 | Tombol primary dark | **Mint `#6EE7B7` + teks `#0F172A`** (mockup; kontras 11.7:1) |
| 6 | Konflik lain | Tidak ada; dokumen & mockup sepakat |

## 7. Token resmi

### 7.1 Warna

Pasangan `light` (DEFAULT) dan `dark`. Nilai dark dari mockup calming; nilai light dari mockup light.

| Token CSS | Kelas | Light | Dark | Pakai untuk |
|---|---|---|---|---|
| `--color-background` / `-dark` | `bg-background dark:bg-background-dark` | `#FFFFFF` | `#0F172A` | Kanvas layar |
| `--color-surface` / `-dark` | `bg-surface dark:bg-surface-dark` | `#F4F6F5` | `#1E293B` | Kartu, panel, nav bar |
| `--color-surface-elevated` / `-dark` | `bg-surface-elevated dark:bg-surface-elevated-dark` | `#FFFFFF` | `#283548` | Modal, sheet, dropdown |
| `--color-border` / `-dark` | `border-border dark:border-border-dark` | `#E2E8F0` | `#334155` | Garis pemisah, outline kartu |
| `--color-foreground` / `-dark` | `text-foreground dark:text-foreground-dark` | `#1E293B` | `#F8FAFC` | Teks utama |
| `--color-muted` / `-dark` | `text-muted dark:text-muted-dark` | `#5B6B82` | `#94A3B8` | Tanggal, catatan, label sekunder |
| `--color-primary` / `-dark` | `bg-primary dark:bg-primary-dark` | `#48714F` | `#6EE7B7` | Isi tombol primary, aksen utama |
| `--color-primary-foreground` / `-dark` | `text-primary-foreground dark:text-primary-foreground-dark` | `#FFFFFF` | `#0F172A` | Teks di atas primary |
| `--color-primary-sage` **[EKSTENSI]** | `border-primary-sage text-primary-sage bg-primary-sage` | `#48714F`¹ | `#529E72` | Sage penopang di dark (border highlight, ikon, progress) di mana mint terlalu terang |
| `--color-primary-container` / `-dark` | `bg-primary-container dark:bg-primary-container-dark` | `#EBF4EE` | `#193325` | Badge "Aman", highlight kartu, chip aktif |
| `--color-accent` / `-dark` | `bg-accent dark:bg-accent-dark` | `#FFF6E0` | `#FDE68A` | Aksen hangat, badge keluarga |
| `--color-accent-container` / `-dark` | `bg-accent-container dark:bg-accent-container-dark` | `#FFFBF0` | `#332815` | Lingkaran ikon kategori (dark), tag |
| `--color-accent-foreground` / `-dark` **[EKSTENSI]** | `text-accent-foreground dark:text-accent-foreground-dark` | `#8A6D3B` | `#FDE68A` | Teks di atas accent/accent-container |
| `--color-success` / `-dark` | `text-success dark:text-success-dark` | `#48714F` | `#86EFAC` | Status anggaran aman |
| `--color-success-container` / `-dark` | `bg-success-container dark:bg-success-container-dark` | `#EBF4EE` | `#193325` | Latar banner sukses |
| `--color-warning` / `-dark` | `bg-warning dark:bg-warning-dark text-warning dark:text-warning-dark` | `#AD5238` | `#FB923C` | Perhatian lembut, indikator, teks peringatan |
| `--color-warning-container` / `-dark` | `bg-warning-container dark:bg-warning-container-dark` | `#FFF6E0` | `#3A2312` | Latar banner peringatan |
| `--color-danger` / `-dark` **[EKSTENSI]** | `bg-danger dark:bg-danger-dark text-danger dark:text-danger-dark` | `#AD5238` | `#FB923C` | Aksi destruktif, indikator jarang. Nilai = warning; dipisah agar maksud beda tetap eksplisit |

¹ `primary-sage` di light bernilai sama dengan `primary`; komponen tetap memakai `bg-primary dark:bg-primary-sage` agar maksud "sage penopang" eksplisit.

**Nilai light yang digelapkan (keputusan user, alasan kontras):** `muted` `#64748B→#5B6B82`, `primary`/`success` `#4E7C59→#48714F`, `warning`/`danger` `#E88D72→#AD5238`. Coral lembut tetap hidup di `warning-container` `#FFF6E0`, jadi banner besar tidak kehilangan kesan tenang; hanya teks/ikon/fill yang memakai nilai gelap. Catatan: `#C96A4E` yang sempat diusulkan hanya mencapai 3.42:1, jadi tidak dipakai.

**[EKSTENSI]** = token yang tidak ada di guideline/mockup dan saya tambahkan. Butuh persetujuan.

**Aturan kontras (diverifikasi, bukan diasumsikan):**

| Kombinasi | Rasio | Verdict |
|---|---|---|
| light: `#48714F` + teks putih | 5.60:1 | ✅ AA |
| light: `#5B6B82` di surface `#F4F6F5` | 5.00:1 | ✅ AA |
| light: `#AD5238` di surface `#F4F6F5` | 4.79:1 | ✅ AA |
| light: `#AD5238` di `warning-container` `#FFF6E0` | 4.83:1 | ✅ AA |
| dark: `#6EE7B7` + teks `#0F172A` | 11.7:1 | ✅ AAA |
| dark: `#529E72` + teks putih | 2.93:1 | ❌ dilarang untuk teks; hanya aksen/non-teks |
| dark: `#94A3B8` di `#0F172A` | 6.84:1 | ✅ AA |

Aturan: teks ≥ 4.5:1, elemen UI (ikon/border) ≥ 3:1. `primary-sage` tidak boleh jadi latar teks.

### 7.2 Tipografi

Nunito, 5 wajah (static faces dari `@expo-google-fonts/nunito`):

| Token CSS | Kelas | Font |
|---|---|---|
| `--font-nunito` | `font-nunito` | `Nunito_400Regular` |
| `--font-nunito-medium` | `font-nunito-medium` | `Nunito_500Medium` |
| `--font-nunito-semibold` | `font-nunito-semibold` | `Nunito_600SemiBold` |
| `--font-nunito-bold` | `font-nunito-bold` | `Nunito_700Bold` |
| `--font-nunito-extrabold` | `font-nunito-extrabold` | `Nunito_800ExtraBold` |

**Kenapa bukan `font-sans`:** `nativewind/theme` mendefinisikan `:root { @media ios { --font-sans: System } @media android { --font-sans: SystemAndroid } }` di luar layer, sehingga menimpa `--font-sans` kita di native. Token `--font-nunito*` tidak tersentuh override itu. Ditemukan saat Task 2 (lihat ledger).

**Penting (native):** `font-bold` (utility weight) tidak memilih wajah static dengan andal di React Native. Karena itu font wajah dipilih lewat `font-nunito-bold`, dst. Guard tidak mencegah `font-bold`, tapi dokumen + komponen yang menegakkan.

Skala text (`AppText variant`):

| Variant | Size / Leading | Weight | Dipakai |
|---|---|---|---|
| `display` | 32 / 40 | bold | Judul besar, nominal hero non-kartu |
| `heading` | 24 / 32 | semibold | Judul seksi, nominal kartu |
| `title` **[EKSTENSI]** | 18 / 24 | bold | Judul kartu, nama transaksi |
| `body` | 16 / 24 | regular | Teks isi |
| `label` **[EKSTENSI]** | 14 / 20 | semibold | Tombol, label input, item nav |
| `caption` | 13 / 18 | medium | Tanggal, catatan, helper |

**Aturan tabular:** setiap teks nominal uang wajib `tabular-nums`. `AppText` punya prop `tabular` yang menyalakannya; komponen nominal (`FreeSpendingCard`, `TransactionItem`) selalu memakainya.

### 7.3 Bentuk & spasi

- Radius: tombol `rounded-xl` (12), kartu `rounded-2xl` (16), chip/badge/ikon bulat `rounded-full`.
- Spasi: skala Tailwind standar (`gap-2/3/4`, `p-4/5/6`). Tidak ada token spasi baru.
- Elevation dark: **tanpa** `shadow-*`. Pakai border. Kartu sorotan: `border-primary-sage/30` (emerald lembut). Kartu biasa: `border-border-dark`.
- Elevation light: shadow halus (`shadow-sm`) hanya untuk `surface-elevated`.

### 7.4 Ikonografi

- Library: `lucide-react-native` (resmi). **Belum terpasang** → dependency baru, butuh persetujuan.
- Stroke: 2.0 untuk ukuran ≥ 20, 2.2–2.5 untuk ukuran kecil (16–18) agar tetap terbaca.
- Warna ikon diambil dari `useThemeColors()` (bagian §8.3), bukan hex literal.
- Ikon kategori: selalu di dalam lingkaran `bg-accent-container dark:bg-accent-container-dark` (warm) atau `bg-primary-container dark:bg-primary-container-dark` (sage).

## 8. Arsitektur

### 8.1 Struktur file

```
global.css                          ← token @theme (satu sumber CSS)
src/
  app/
    _layout.tsx                     ← load font, StatusBar, gate render
    index.tsx                       ← living style guide: semua komponen, data statis
  components/ui/                    ← SATU-SATUNYA tempat UI dibangun
    AppText.tsx  Screen.tsx  Button.tsx  IconButton.tsx  Card.tsx
    Input.tsx  Chip.tsx  Badge.tsx  StatusBanner.tsx  ProgressBar.tsx
    SegmentedControl.tsx  Stepper.tsx  TransactionItem.tsx
    FreeSpendingCard.tsx  SettingsRow.tsx  BottomNavBar.tsx  index.ts
  constants/theme.ts                ← cermin token untuk kebutuhan JS (warna ikon, dsb.)
  hooks/useThemeColors.ts           ← useColorScheme → warna token untuk lucide
scripts/check-design.mjs            ← penjaga konsistensi
DESIGN.md                           ← aturan hidup (diturunkan dari guideline)
```

### 8.2 Kenapa `constants/theme.ts` tetap ada

Lucide menerima prop `color` (bukan `className`), jadi sebagian nilai perlu tersedia di JS. Risiko: duplikasi → drift. Mitigasi: `theme.ts` **bukan** sumber kebenaran; ia hanya cermin. `check-design.mjs` memastikan **setiap hex di `theme.ts` ada di `global.css`**, dan sebaliknya token wajib ada di dua tempat. Ini menghapus ruang untuk nilai liar.

### 8.3 API komponen (ringkas)

Semua komponen: hanya menerima prop **semantik** (`tone`, `variant`, `size`), tidak pernah warna mentah.

```ts
// AppText
prop: variant?: 'display'|'heading'|'title'|'body'|'label'|'caption'
      tone?: 'default'|'muted'|'primary'|'success'|'warning'|'onPrimary'|'accent'
      tabular?: boolean
// Button
      variant?: 'primary'|'secondary'|'ghost'|'danger'
      size?: 'md'|'sm'; loading?; disabled?; iconLeft?; iconRight?; fullWidth?
// IconButton
      tone?: 'sage'|'accent'|'neutral'; size?: 'md'|'sm'
// Card
      variant?: 'default'|'elevated'|'highlight'   // highlight = border sage glow
// Input
      label?; hint?; error?; leadingIcon?; variant?: 'text'|'amount'; value; onChangeText
// Chip
      selected?; disabled?
// Badge
      tone?: 'safe'|'accent'|'neutral'|'danger'|'outline'
// StatusBanner
      tone?: 'success'|'warning'
// ProgressBar
      value: number /* 0..100 */; tone?: 'safe'|'warning'
// SegmentedControl
      options: {value,label}[]; value; onChange
// Stepper
      value: number; step; min; max; onChange
// TransactionItem
      title; date; amount: number /* cents */; tone?: 'expense'|'income'; icon
// FreeSpendingCard
      amount: number /* cents */; status?: 'safe'|'warning'; statusLabel?: string
// SettingsRow
      title; subtitle?; leadingIcon?; trailing?: 'chevron'|ReactNode; onPress?
// BottomNavBar
      items: {key,label,icon}[]; activeKey; onChange
```

### 8.4 Aturan & kontrak uang

Seluruh nominal adalah **integer sen** — tidak ada float di jalur uang, sesuai `AGENTS.md`.

- Komponen presentasional (`FreeSpendingCard`, `TransactionItem`) menerima `amount: number` dalam **sen**.
- `Input variant="amount"` adalah input teks bermasker: menampilkan `Rp 1.250.000`, menyimpan digit mentah, dan memanggil `onValueChange(cents: number)` — konversi string→sen dilakukan di dalam komponen lewat `src/utils/currency.ts` (`parseIDRToCents`), bukan oleh pemanggil.
- `Stepper` memakai **sen** untuk `value`, `step`, `min`, `max` (mis. `step = 50_000` artinya Rp 500).
- `ProgressBar.value` adalah persen `0..100` (bukan uang).
- `src/utils/currency.ts` mengekspor `formatIDR(cents)`, `parseIDRToCents(text)`, `formatIDRInput(cents)` — semuanya integer-only, tanpa `parseFloat` pada uang.

## 9. Guardrail konsistensi (inti permintaan user)

Tiga lapis, dari lunak ke keras:

1. **`DESIGN.md`** — aturan hidup: token, skala, anatomi komponen, daftar "jangan", prosedur menambah token (harus ubah `global.css` + `theme.ts` + `DESIGN.md` sekaligus), dan catatan kontras. Diturunkan dari guideline, sudah dikoreksi untuk NativeWind v5.
2. **`AGENTS.md`** — bagian baru "Design System (WAJIB)": baca `DESIGN.md` sebelum kerja UI; dilarang hex/arbitrary color; dilarang `StyleSheet` untuk warna; UI baru harus lewat `src/components/ui`; jalankan `npm run check:design` sebelum selesai.
3. **`scripts/check-design.mjs`** + `npm run check:design` — deterministic, tanpa dependency. Aturan:
   - **R1** Semua hex di `src/constants/theme.ts` harus ada di `@theme` `global.css` (anti-drift).
   - **R2** Semua token warna wajib ada di `global.css` (anti-token-hilang).
   - **R3** Dilarang hex literal `#rrggbb` di `src/app/**` dan `src/components/**`.
   - **R4** Dilarang arbitrary color class: `bg-[#…]`, `text-[#…]`, `border-[#…]`, `fill-[#…]`, `stroke-[#…]`.
   - **R5** Dilarang `StyleSheet.create` dengan properti warna (`color`, `backgroundColor`, `borderColor`, `shadowColor`, `tintColor`) di `src/app/**` & `src/components/**`.
   - Exception: `global.css`, `src/constants/theme.ts`.
   - Output: daftar `file:line` + pesan; exit code 1 bila ada pelanggaran.

Pelanggaran = build gagal, jadi agent/developer berikutnya **tidak bisa lupa**.

**Perubahan `package.json`** (butuh persetujuan, lihat §15): tambah script `"check:design": "node scripts/check-design.mjs"`, `"test": "node --test __tests__/currency.test.ts __tests__/check-design.test.mjs"`, dan `"verify": "npm run check:design && npm test && npx tsc --noEmit"`. Script `lint` dibiarkan apa adanya (ESLint belum terpasang).

## 10. Approaches (dipertimbangkan, sebelum dipilih)

| Opsi | Isi | Trade-off | Hasil |
|---|---|---|---|
| **1. Token CSS-first + layer komponen + guardrail** | `@theme` di `global.css`, komponen `ui/`, doc + script | Semua UI wajib lewat komponen; tambah varian = sentuh satu tempat | **Dipilih** |
| 2. Dokumentasi + token saja | Tanpa komponen | Tidak memaksa konsistensi; setiap layar menulis kelas sendiri → menyimpang | Ditolak (bertentangan dengan tujuan) |
| 3. Library varian (`cva`/`tailwind-variants`) | Varian bertipe | Dependency + abstraksi berlebih untuk app sekecil ini | Ditolak (simplicity-first) |
| 4. Ikuti `tailwind.config.js` + `darkMode:'class'` dari guideline | Sesuai teks dokumen | Mustahil tanpa downgrade NativeWind ke v4 | Ditolak |

## 11. Bagian yang jadi keputusan saya (bukan kesepakatan)

Perlu dicek saat membaca:

1. **`primary-sage`** — token baru untuk dark; guideline menulis `#529E72` tanpa peran jelas.
2. **`accent-foreground`** — guideline tidak menentukan teks di atas accent; saya pakai `#8A6D3B` (light) / `#FDE68A` (dark).
3. **`danger`** sebagai alias `warning`; guideline mencampur "alert"/"danger-subtle".
4. **`success-container` / `warning-container`** — nilai light meminjam `#EBF4EE` / `#FFF6E0` karena mockup banner memakainya; dark `#193325` / `#3A2312`.
5. **Variant `title` (18/bold)** dan **`label` (14/semibold)** — perluasan skala karena komponen butuh, tidak ada di guideline.
6. **Stroke ikon 2.2–2.5 untuk ikon kecil** — "konsisten 2.0–2.5" di guideline terlalu longgar; saya kunci per ukuran.
7. **Dark mode tanpa toggle in-app** — mengikuti preferensi sistem (keterbatasan NativeWind v5).
8. **`src/app/index.tsx` menjadi living style guide** — satu layar berisi seluruh komponen dengan data statis, mengikuti urutan sheet mockup (01–15). Ini pengganti sementara layar home; saat fitur nyata dibangun, layar ini dipindah/dihapus. Tidak ada route gallery terpisah.
9. **Tanpa Jest** — verifikasi look & feel lewat halaman sementara (living style guide) di `src/app/index.tsx` yang dijalankan di browser + `tsc`/`check:design`/`expo export`. Tidak menambah tooling test. (disetujui user)
10. **Verifikasi light mode** — memakai emulasi media di browser (CDP) bila tersedia; jika tool browser tidak mengeksposnya, light mode diverifikasi dari CSS hasil `expo export` + halaman HTML peninjau di folder temp (tidak di-commit).

## 12. Rencana verifikasi

| Check | Cara | Target |
|---|---|---|
| Type | `npx tsc --noEmit` | bersih |
| Guardrail | `npm run check:design` | 0 pelanggaran; uji-negatif: sisipkan `#ff0000` → harus gagal |
| Look & feel | halaman sementara `src/app/index.tsx` di dev server + screenshot browser (dark), halaman peninjau/CSS (light) | semua komponen tampil sesuai mockup |
| Token terkompilasi | `npx expo export --platform web` | CSS memuat `--color-*` & `--font-nunito*` |
| Visual dark | dev server + browser tool screenshot | sesuai mockup |
| Visual light | halaman HTML peninjau (cermin token) + inspeksi CSS; emulasi media browser bila tool mendukung | sesuai mockup |
| Anti-asumsi | bandingkan layar referensi dengan dua mockup | tidak ada warna/bentuk di luar token |
| Guard diuji | jalankan `check-design.mjs` pada pelanggaran buatan | exit code 1 |

## 13. Yang didelegasikan ke builder

Struktur internal tiap komponen, nama class persisnya, cara memasang font di `_layout.tsx`, detail parsing `check-design.mjs`, dan isi teks layar referensi (memakai label dari mockup: "Uang Bebas Pakai", "Belanja Bulanan", dst.).

## 14. Komposisi living style guide (`src/app/index.tsx`)

Mengikuti urutan sheet mockup light, agar hasilnya bisa dibandingkan langsung:

1. **Brand** — wordmark "FreedFinance" + tagline "Uang Tenang, Keluarga Senang. Kurangi kecemasan finansial dengan Uang Bebas Pakai."
2. **Color swatches** — semua token light & dark berlabel nama + hex.
3. **Typography** — display / heading / title / body / label / caption + contoh nominal tabular.
4. **Buttons** — primary, secondary, ghost, danger, icon buttons.
5. **Input fields** — search, amount (`Rp 0` / `Rp 150.000`), text ("Belanja Bulanan"), select ("Pilih Kategori").
6. **Filter chips** — Semua (aktif), Minggu Ini, Bulan Ini, Keluarga, Uang Bebas Pakai (aktif), disabled.
7. **Core feature cards** — `FreeSpendingCard` ("Uang Bebas Pakai", `Rp 4.350.000`, badge "Aman untuk dipakai") + 3 `TransactionItem` (Belanja Bulanan, Uang Saku, Listrik).
8. **Budget progress** — `ProgressBar` 68% + banner "Pola belanja Anda minggu ini sangat stabil!".
9. **Settings rows** — "Akun Keluarga (Budi & Sarah)", "Sinkronisasi Rekening Bank".
10. **Bottom navigation** — Home, Transaksi, Dompet, Budget, Profil.
11. **Iconography** — set ikon Lucide, stroke sesuai §7.4.
12. **Segmented control** — Pemasukan | Pengeluaran | Alokasi Bebas.
13. **Stepper & toggle** — `Rp 50.000` dengan − / +.
14. **Status banners** — sukses "Alokasi Uang Bebas Pakai berhasil diperbarui", warning "Perlu penyesuaian anggaran belanja".
15. **Badges & tags** — Aman, Keluarga, Rutin Bulanan, Darurat, Tabungan Masa Depan.

Layar ini memakai data statis, tanpa Convex, tanpa navigasi sungguhan (BottomNavBar hanya mengubah state aktif).

## 15. Dependency & perubahan config (disetujui user)

| Item | Alasan | Catatan |
|---|---|---|
| `@expo-google-fonts/nunito` | Font resmi pilihan user | via `npx expo install` |
| `lucide-react-native` | Library ikon resmi di guideline | **membawa peer dependency `react-native-svg`** → ikut terpasang; keduanya native, butuh rebuild dev client |
| `eslint` + `eslint-config-expo` | `npx expo lint` ada di rencana verifikasi tapi belum terpasang; perintah akan menawarkan install + membuat `eslint.config.js` | **tidak dipakai** — verifikasi cukup `tsc` + `check:design` |
| `package.json` scripts | `check:design`, `test`, dan `verify` (`check:design` + `test` + `tsc`) | disetujui |
| `tsconfig.json` | `allowImportingTsExtensions: true` agar test `node --test` bisa mengimpor `.ts` | disetujui |
| `AGENTS.md` (root) | Menambah aturan wajib design system + memperbaiki path `app/**` → `src/app/**` | disetujui |
| `DESIGN.md`, `scripts/check-design.mjs`, `src/constants/theme.ts`, `src/utils/currency.ts` | Di luar daftar WRITE di AGENTS.md saat ini | disetujui |

## 16. Keputusan akhir (hasil builder check)

| # | Pertanyaan | Keputusan |
|---|---|---|
| 1 | Test-first vs tanpa Jest | **Tanpa Jest.** Look & feel diuji lewat halaman sementara (living style guide) di browser. |
| 2 | Kontras light mode | **Gelapkan 3 nilai light** (`muted`, `primary`/`success`, `warning`/`danger`) — lihat §7.1. |
| 3 | Izin menulis di luar boundary | **Boleh semua**, termasuk `AGENTS.md` dan `scripts/`. |
| 4 | Enam ekstensi token/varian | **Disetujui semua.** |
