# FreedFinance Design System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membangun design system FreedFinance (token light + calming dark, komponen UI, guardrail otomatis) yang bisa dipakai dan dijaga konsistensinya oleh developer/agent mana pun.

**Architecture:** Token warna & font didefinisikan sekali di `@theme` dalam `global.css` (NativeWind v5 CSS-first). Di atasnya ada `src/components/ui/` yang hanya memakai kelas semantik, cermin token untuk JS di `src/constants/theme.ts`, dan `scripts/check-design.mjs` yang menggagalkan build bila ada hex/arbitrary color/`StyleSheet`. Halaman `src/app/index.tsx` menjadi living style guide untuk verifikasi look & feel.

**Tech Stack:** Expo SDK 58, React Native 0.88, React 19, Expo Router, NativeWind 5.0.0-rc.0 (Tailwind 4), Nunito via `@expo-google-fonts/nunito`, `lucide-react-native`.

**Spec:** `docs/superpowers/specs/2026-11-11-design-system-design.md`

## Global Constraints

- Semua nominal uang adalah **integer sen**. Dilarang float di jalur uang. Fungsi uang melempar error untuk nilai non-integer.
- Dilarang hex literal, `bg-[#…]`, `text-[#…]`, `border-[#…]`, `fill-[#…]`, `stroke-[#…]` di `src/app/**` dan `src/components/**`. Satu-satunya pengecualian: `global.css` dan `src/constants/theme.ts`.
- Dilarang `StyleSheet.create` di `src/app/**` dan `src/components/**`. Styling lewat `className`; inline `style` hanya untuk nilai dinamis non-warna (mis. `width: '68%'`).
- Dark mode mengikuti system color scheme (`dark:` = `prefers-color-scheme`). Tidak ada `darkMode: 'class'`, tidak ada `tailwind.config.js`.
- Font diakses lewat `font-nunito`, `font-nunito-medium`, `font-nunito-semibold`, `font-nunito-bold`, `font-nunito-extrabold`. Jangan pakai `font-bold`/`font-semibold` untuk teks Nunito, dan jangan pakai `font-sans` (di-override nativewind/theme di native).
- Warna, ukuran, dan radius hanya dari nilai yang tercantum di plan/spec. Tidak ada nilai baru tanpa memperbarui `global.css` + `theme.ts` + `DESIGN.md`.
- Teks ≥ 4.5:1, elemen UI ≥ 3:1. `primary-sage` (`#529E72`) tidak boleh menjadi latar teks.
- Komponen menerima prop semantik (`tone`, `variant`, `size`), tidak pernah warna mentah.
- Setiap task selesai dengan: `npx tsc --noEmit` bersih, `npm run check:design` bersih, lalu commit file yang disebut di task.
- Bahasa UI mengikuti mockup: "Uang Bebas Pakai", "Aman untuk dipakai", "Tambah Transaksi", "Belanja Bulanan", "Uang Saku", "Listrik", "Pemasukan", "Pengeluaran", "Alokasi Bebas".

## Review Focus

1. **Nominal non-integer** (mis. `formatIDR(10.5)`) — harus melempar error, bukan dibulatkan diam-diam. Uji di Task 4.
2. **Nominal negatif** (`-Rp 450.000`) — tanda minus di depan `Rp`, bukan di dalam. Uji di Task 4.
3. **Nominal besar** (miliaran) — pengelompokan ribuan tetap benar. Uji di Task 4.
4. **Komponen lupa pasangan `dark:`** — warna light bocor di dark mode. Dicek visual di Task 6–10 dan Task 12.
5. **Label panjang** di chip/badge/settings row meluber — `flexShrink` + `numberOfLines={1}`. Dicek visual di Task 6–10.

---

### Task 1: Dependency, Font Nunito, Root Layout

**Files:**
- Modify: `package.json` (dependencies)
- Modify: `src/app/_layout.tsx`

**Interfaces:**
- Produces: aplikasi merender setelah 5 wajah Nunito terdaftar: `Nunito_400Regular`, `Nunito_500Medium`, `Nunito_600SemiBold`, `Nunito_700Bold`, `Nunito_800ExtraBold`.

- [ ] **Step 1: Install dependencies**

Run:
```bash
npx expo install @expo-google-fonts/nunito lucide-react-native react-native-svg
```
Expected: keempat paket masuk `package.json`; `react-native-svg` versi SDK-compatible.

- [ ] **Step 2: Ganti `src/app/_layout.tsx`**

Isi: impor `../../global.css` paling atas, `SplashScreen.preventAutoHideAsync()` di module scope, `useFonts({ Nunito_400Regular, Nunito_500Medium, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold })`, `SplashScreen.hideAsync()` saat `loaded || error`, `return null` saat belum siap, lalu `<StatusBar style="auto" />` + `<Stack screenOptions={{ headerShown: false }} />`.

- [ ] **Step 3: Verify typecheck**

Run: `npx tsc --noEmit`
Expected: tidak ada error.

- [ ] **Step 4: Verify bundle**

Run: `npx expo export --platform web`
Expected: selesai tanpa error; folder `dist/` terbentuk.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json src/app/_layout.tsx
git commit -m "feat(ui): add Nunito font loading and icon dependencies"
```

---

### Task 2: Token `@theme`, Cermin TS, Hook Warna

**Files:**
- Modify: `global.css`
- Create: `src/constants/theme.ts`
- Create: `src/hooks/useThemeColors.ts`

**Interfaces:**
- Produces: `colors` (objek `{ [token]: { light: string; dark: string } }`), `type ColorToken`, `type ThemePalette`, `useThemeColors(): ThemePalette`.

- [ ] **Step 1: Tambahkan blok `@theme` di `global.css`** (setelah `@import "nativewind/theme";`)

Nilai wajib persis:

```css
@theme {
  --color-background: #FFFFFF;            --color-background-dark: #0F172A;
  --color-surface: #F4F6F5;               --color-surface-dark: #1E293B;
  --color-surface-elevated: #FFFFFF;      --color-surface-elevated-dark: #283548;
  --color-border: #E2E8F0;                --color-border-dark: #334155;
  --color-foreground: #1E293B;            --color-foreground-dark: #F8FAFC;
  --color-muted: #5B6B82;                 --color-muted-dark: #94A3B8;
  --color-primary: #48714F;               --color-primary-dark: #6EE7B7;
  --color-primary-sage: #48714F;          --color-primary-sage-dark: #529E72;
  --color-primary-foreground: #FFFFFF;    --color-primary-foreground-dark: #0F172A;
  --color-primary-container: #EBF4EE;     --color-primary-container-dark: #193325;
  --color-accent: #FFF6E0;                --color-accent-dark: #FDE68A;
  --color-accent-container: #FFFBF0;      --color-accent-container-dark: #332815;
  --color-accent-foreground: #8A6D3B;     --color-accent-foreground-dark: #FDE68A;
  --color-success: #48714F;               --color-success-dark: #86EFAC;
  --color-success-container: #EBF4EE;     --color-success-container-dark: #193325;
  --color-warning: #AD5238;               --color-warning-dark: #FB923C;
  --color-warning-container: #FFF6E0;     --color-warning-container-dark: #3A2312;
  --color-danger: #AD5238;                --color-danger-dark: #FB923C;

  --font-nunito: "Nunito_400Regular";
  --font-nunito-medium: "Nunito_500Medium";
  --font-nunito-semibold: "Nunito_600SemiBold";
  --font-nunito-bold: "Nunito_700Bold";
  --font-nunito-extrabold: "Nunito_800ExtraBold";
}
```

- [ ] **Step 2: Buat `src/constants/theme.ts`**

`export const colors` dengan kunci **persis** nama token tanpa prefix `--color-`: `background, surface, surfaceElevated, border, foreground, muted, primary, primarySage, primaryForeground, primaryContainer, accent, accentContainer, accentForeground, success, successContainer, warning, warningContainer, danger`. Setiap kunci `{ light, dark }` dengan nilai identik CSS di atas. Catatan: kunci TS memakai camelCase, pemetaan ke CSS (`surfaceElevated` → `--color-surface-elevated`) adalah tanggung jawab guard. Tambahkan `export type ColorToken = keyof typeof colors; export type ThemePalette = Record<ColorToken, string>;`

- [ ] **Step 3: Buat `src/hooks/useThemeColors.ts`**

`useColorScheme()` dari `react-native`; `dark` bila `'dark'`, selain itu `light`; kembalikan objek datar `{ [token]: colors[token][mode] }` bertipe `ThemePalette`. Tidak ada hex di file ini.

- [ ] **Step 4: Verify token terkompilasi**

Run: `npx expo export --platform web`
Then: `Select-String -Path dist/**/*.css -Pattern "--color-primary-dark"` (PowerShell)
Expected: minimal satu baris cocok.

- [ ] **Step 5: Verify typecheck**

Run: `npx tsc --noEmit`
Expected: bersih.

- [ ] **Step 6: Commit**

```bash
git add global.css src/constants/theme.ts src/hooks/useThemeColors.ts
git commit -m "feat(ui): add semantic design tokens and theme color hook"
```

---

### Task 3: Guardrail `check-design`

**Files:**
- Create: `scripts/check-design.mjs`
- Create: `__tests__/check-design.test.mjs`
- Modify: `package.json` (scripts)

**Interfaces:**
- Produces: `findViolations(content: string): { rule: 'R3'|'R4'|'R5'; line: number; message: string }[]` dan `checkProject(root: string): { file: string; rule: string; line: number; message: string }[]`.
- Consumes: `global.css` (`--color-*`), `src/constants/theme.ts` (objek `colors`), `src/app/**`, `src/components/**`.

- [ ] **Step 1: Tulis test yang gagal `__tests__/check-design.test.mjs`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { findViolations } from '../scripts/check-design.mjs';

test('detects hex literal (R3)', () => {
  const v = findViolations(`const s = { color: '#ff0000' };`);
  assert.equal(v[0].rule, 'R3');
});
test('detects arbitrary color class (R4)', () => {
  const v = findViolations(`<View className="bg-[#fff000]" />`);
  assert.equal(v[0].rule, 'R4');
});
test('detects StyleSheet.create (R5)', () => {
  const v = findViolations(`const s = StyleSheet.create({ a: { flex: 1 } });`);
  assert.equal(v[0].rule, 'R5');
});
test('clean file has no violations', () => {
  assert.deepEqual(findViolations(`<View className="bg-surface dark:bg-surface-dark" />`), []);
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `node --test __tests__/check-design.test.mjs`
Expected: FAIL — `Cannot find module .../scripts/check-design.mjs`.

- [ ] **Step 3: Implementasi `scripts/check-design.mjs`**

Ekspor `findViolations(content)`:
- `R3`: `/['"`]#[0-9a-fA-F]{3,8}['"`]/`
- `R4`: `/(?:bg|text|border|fill|stroke)-\[#/`
- `R5`: `/StyleSheet\.create\s*\(/`
Kembalikan `line` = nomor baris (1-based) tiap match.

Ekspor `checkProject(root)`:
- Baca `global.css`, kumpulkan `new Set` semua `#RRGGBB` dalam blok `@theme` (lowercase).
- Parse `src/constants/theme.ts` dengan regex `/^\s{2}(\w+):\s*\{\s*light:\s*'(#[0-9A-Fa-f]{6})',\s*dark:\s*'(#[0-9A-Fa-f]{6})'\s*\}/gm`.
- **R1**: setiap hex di `theme.ts` harus ada di set CSS.
- **R2**: setiap kunci TS harus punya `--color-<kebab(kunci)>:` di CSS, dan `--color-<kebab(kunci)>-dark:` bila punya nilai `dark`. `kebab` mengubah camelCase → huruf kecil bertanda hubung.
- **R3–R5**: `findViolations` untuk setiap file `.ts`/`.tsx` di bawah `src/app` dan `src/components`.
- Pengecualian: `global.css`, `src/constants/theme.ts`.
- CLI: `--root <dir>` (default `process.cwd()`); cetak `file:line [RULE] message`; `process.exit(1)` bila ada pelanggaran. Jalankan CLI hanya bila `import.meta.url === pathToFileURL(process.argv[1]).href`.

- [ ] **Step 4: Jalankan test untuk memastikan lulus**

Run: `node --test __tests__/check-design.test.mjs`
Expected: PASS 4/4.

- [ ] **Step 5: Tambahkan script `check:design` ke `package.json`**

```json
"check:design": "node scripts/check-design.mjs"
```
Jangan ubah `lint`, dan jangan tambahkan `test`/`verify` dulu (file test uang baru ada di Task 4).

- [ ] **Step 6: Uji-negatif CLI**

Buat sementara `src/components/ui/__violation.tsx` berisi `export const bad = '#ff0000';`, jalankan `npm run check:design`, lalu hapus file.
Expected: exit code 1 dan pesan `[R3]` menunjuk file tsb; setelah dihapus, `npm run check:design` exit 0.

- [ ] **Step 7: Commit**

```bash
git add scripts/check-design.mjs __tests__/check-design.test.mjs package.json
git commit -m "feat(ui): add design token guardrail and its tests"
```

---

### Task 4: Util Uang (integer sen)

**Files:**
- Create: `src/utils/currency.ts`
- Create: `__tests__/currency.test.ts`
- Modify: `tsconfig.json` (`allowImportingTsExtensions: true`)
- Modify: `package.json` (scripts `test` dan `verify`)

**Interfaces:**
- Produces: `parseIDRToCents(input: string): number`, `formatIDR(cents: number): string`, `formatIDRInput(cents: number): string`.

- [ ] **Step 1: Tulis test yang gagal `__tests__/currency.test.ts`**

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { formatIDR, parseIDRToCents, formatIDRInput } from '../src/utils/currency.ts';

test('formats zero', () => assert.equal(formatIDR(0), 'Rp 0'));
test('formats 4.350.000', () => assert.equal(formatIDR(435_000_000), 'Rp 4.350.000'));
test('formats 150.000', () => assert.equal(formatIDR(15_000_000), 'Rp 150.000'));
test('formats negative', () => assert.equal(formatIDR(-45_000_000), '-Rp 450.000'));
test('groups billions', () => assert.equal(formatIDR(125_000_000_000), 'Rp 1.250.000.000'));
test('parses masked input', () => assert.equal(parseIDRToCents('Rp 1.250.000'), 125_000_000));
test('empty input is zero', () => assert.equal(parseIDRToCents(''), 0));
test('non-digits are ignored', () => assert.equal(parseIDRToCents('abc'), 0));
test('rejects float cents', () => assert.throws(() => formatIDR(10.5)));
test('rejects float in input mask', () => assert.throws(() => formatIDRInput(10.5)));
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `node --test __tests__/currency.test.ts`
Expected: FAIL — module tidak ditemukan.

- [ ] **Step 3: Implementasi `src/utils/currency.ts`**

Aturan: `assertCents` melempar `RangeError` bila `!Number.isInteger`. `formatIDR` memisahkan tanda minus, membagi 100 (`Math.trunc`), dan mengelompokkan ribuan manual dengan regex `/\B(?=(\d{3})+(?!\d))/g` + `'.'` (jangan bergantung `toLocaleString`). `parseIDRToCents` membuang non-digit, `''` → `0`, lalu `parseInt(digits,10) * 100`. `formatIDRInput(cents)` = `formatIDR(cents)`.

- [ ] **Step 4: Jalankan test untuk memastikan lulus**

Run: `node --test __tests__/currency.test.ts`
Expected: PASS 10/10.

- [ ] **Step 5: Aktifkan import `.ts` di tsconfig dan tambahkan scripts**

Di `tsconfig.json` `compilerOptions` tambahkan `"allowImportingTsExtensions": true` (aman karena `noEmit`). Lalu di `package.json`:
```json
"test": "node --test __tests__/currency.test.ts __tests__/check-design.test.mjs",
"verify": "npm run check:design && npm test && npx tsc --noEmit"
```

- [ ] **Step 6: Verify typecheck**

Run: `npx tsc --noEmit`
Expected: bersih (tanpa error soal ekstensi `.ts`).

- [ ] **Step 7: Commit**

```bash
git add src/utils/currency.ts __tests__/currency.test.ts tsconfig.json package.json
git commit -m "feat(ui): add integer-cent IDR formatting and parsing"
```

---

### Task 5: `Screen`, `AppText`, Kerangka Style Guide

**Files:**
- Create: `src/components/ui/AppText.tsx`
- Create: `src/components/ui/Screen.tsx`
- Modify: `src/app/index.tsx`

**Interfaces:**
- Produces: `AppText` (`variant`, `tone`, `tabular`, `className`, semua `TextProps`), `Screen` (`children`, `scroll?: boolean = true`, `className?`).
- Consumes: `useThemeColors` (Task 2), `formatIDR` (Task 4).

- [ ] **Step 1: Buat `AppText.tsx`**

```ts
variant: 'display'|'heading'|'title'|'body'|'label'|'caption' = 'body'
tone: 'default'|'muted'|'primary'|'success'|'warning'|'onPrimary'|'accent' = 'default'
tabular?: boolean
```
Peta kelas wajib:
```
display: 'font-nunito-bold text-[32px] leading-[40px]'
heading: 'font-nunito-semibold text-2xl leading-8'
title:   'font-nunito-bold text-lg leading-6'
body:    'font-nunito text-base leading-6'
label:   'font-nunito-semibold text-sm leading-5'
caption: 'font-nunito-medium text-[13px] leading-[18px]'
default:   'text-foreground dark:text-foreground-dark'
muted:     'text-muted dark:text-muted-dark'
primary:   'text-primary dark:text-primary-dark'
success:   'text-success dark:text-success-dark'
warning:   'text-warning dark:text-warning-dark'
onPrimary: 'text-primary-foreground dark:text-primary-foreground-dark'
accent:    'text-accent-foreground dark:text-accent-foreground-dark'
```
`tabular` menambahkan `tabular-nums`. Gabungkan kelas dengan `.filter(Boolean).join(' ')`.

- [ ] **Step 2: Buat `Screen.tsx`**

`SafeAreaView` dari `react-native-safe-area-context`, kelas `flex-1 bg-background dark:bg-background-dark`. Bila `scroll` (default `true`), bungkus anak dengan `ScrollView` (`contentContainerClassName="gap-6 p-5"`); selain itu render `View` `flex-1`.

- [ ] **Step 3: Buat kerangka `src/app/index.tsx`**

`<Screen>` dengan komponen lokal `Section({ title, children })` (judul `AppText variant="heading"`, isi `gap-3`). Isi awal: brand (`AppText variant="display"` "FreedFinance" + `body` tagline), lalu seksi "03 · Typography" berisi contoh display/heading/title/body/label/caption dan nominal `AppText variant="heading" tabular` dari `formatIDR(435_000_000)`.

- [ ] **Step 4: Verify**

Run: `npm run check:design && npx tsc --noEmit`
Expected: keduanya bersih.

- [ ] **Step 5: Commit**

```bash
git add src/components/ui/AppText.tsx src/components/ui/Screen.tsx src/app/index.tsx
git commit -m "feat(ui): add AppText, Screen, and style guide shell"
```

---

### Task 6: `Button`, `IconButton`

**Files:**
- Create: `src/components/ui/Button.tsx`
- Create: `src/components/ui/IconButton.tsx`
- Modify: `src/app/index.tsx` (tambah seksi "04 · Buttons" dan "11 · Iconography")

**Interfaces:**
- Produces: `Button({ variant='primary', size='md', loading, disabled, iconLeft, iconRight, fullWidth, children, onPress })`; `IconButton({ icon: LucideIcon, tone='sage', size='md', onPress, accessibilityLabel })`.
- Consumes: `AppText`, `useThemeColors`.

- [ ] **Step 1: Implementasi `Button.tsx`**

Peta kelas:
```
primary:   'bg-primary dark:bg-primary-dark'
secondary: 'bg-transparent border border-primary dark:border-primary-dark'
ghost:     'bg-transparent'
danger:    'bg-danger dark:bg-danger-dark'
md: 'px-5 py-3 rounded-xl'
sm: 'px-3 py-2 rounded-lg'
base: 'flex-row items-center justify-center gap-2'
disabled: 'opacity-50'
```
Warna teks: primary `tone="onPrimary"`; secondary `tone="primary"`; ghost `tone="default"`; danger `tone="onPrimary"` **khusus light**, sedangkan dark memakai teks `#0F172A` — gunakan `AppText tone="onPrimary"` karena `primary-foreground-dark` = `#0F172A` pada dark, dan pada light `primary-foreground` = putih. `fullWidth` → `w-full`. `loading` menampilkan `ActivityIndicator` berwarna `useThemeColors().primaryForeground` untuk primary/danger, `primary` untuk lainnya, dan mengganti teks.

- [ ] **Step 2: Implementasi `IconButton.tsx`**

```
sage:    container 'bg-primary-container dark:bg-primary-container-dark', icon colors.primary
accent:  container 'bg-accent-container dark:bg-accent-container-dark', icon colors.accentForeground
neutral: container 'bg-surface dark:bg-surface-dark', icon colors.foreground
md: 'h-11 w-11' icon 20 · sm: 'h-9 w-9' icon 16
base: 'rounded-full items-center justify-center border border-border dark:border-border-dark'
```

- [ ] **Step 3: Tambah seksi ke `src/app/index.tsx`**

Buttons: primary "Tambah Transaksi", secondary "Lihat Laporan", ghost "Batal", danger "Hapus". IconButton: 4 buah (`Search`, `Share2`, `Bookmark`, `Trash2`). Iconography: baris ikon `Wallet, Receipt, ShoppingCart, House, Users, Settings, Bell, SlidersHorizontal` ukuran 24 stroke 2.0.

- [ ] **Step 4: Verify**

Run: `npm run check:design && npx tsc --noEmit`
Expected: bersih.

- [ ] **Step 5: Commit**

```bash
git add src/components/ui/Button.tsx src/components/ui/IconButton.tsx src/app/index.tsx
git commit -m "feat(ui): add Button and IconButton"
```

---

### Task 7: `Card`, `Badge`, `Chip`

**Files:**
- Create: `src/components/ui/Card.tsx`
- Create: `src/components/ui/Badge.tsx`
- Create: `src/components/ui/Chip.tsx`
- Modify: `src/app/index.tsx` (seksi "06 · Filter chips", "15 · Badges", contoh Card)

**Interfaces:**
- Produces: `Card({ variant='default', className, children })`; `Badge({ tone='safe', children })`; `Chip({ selected=false, tone='solid', disabled, onPress, children })`.

- [ ] **Step 1: Implementasi `Card.tsx`**

```
default:   'bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-4'
elevated:  'bg-surface-elevated dark:bg-surface-elevated-dark border border-border dark:border-border-dark rounded-2xl p-4 shadow-sm dark:shadow-none'
highlight: 'bg-surface dark:bg-surface-dark border border-primary-sage/30 rounded-2xl p-4'
```

- [ ] **Step 2: Implementasi `Badge.tsx`**

```
safe:    'bg-success-container dark:bg-success-container-dark text-success dark:text-success-dark'
accent:  'bg-accent dark:bg-accent-container-dark text-accent-foreground dark:text-accent-foreground-dark'
neutral: 'bg-surface dark:bg-surface-elevated-dark text-muted dark:text-muted-dark border border-border dark:border-border-dark'
danger:  'bg-danger dark:bg-warning-container-dark text-white dark:text-warning-dark'
outline: 'bg-transparent border border-border dark:border-border-dark text-foreground dark:text-foreground-dark'
base: 'self-start rounded-full px-3 py-1 font-nunito-semibold text-xs'
```
Gunakan `Text` biasa (bukan `AppText`) agar ukuran 12px tetap; tidak ada warna literal.

- [ ] **Step 3: Implementasi `Chip.tsx`**

```
base: 'rounded-full px-4 py-2 border font-nunito-semibold text-sm'
solid + selected: 'bg-primary dark:bg-primary-dark border-primary dark:border-primary-dark text-primary-foreground dark:text-primary-foreground-dark'
solid + unselected: 'bg-transparent border-border dark:border-border-dark text-foreground dark:text-foreground-dark'
subtle + selected: 'bg-primary-container dark:bg-primary-container-dark border-transparent text-primary dark:text-primary-dark'
subtle + unselected: 'bg-surface dark:bg-surface-dark border-transparent text-muted dark:text-muted-dark'
disabled: 'opacity-50'
```

- [ ] **Step 4: Tambah seksi ke `src/app/index.tsx`**

Chips: Semua (selected), Minggu Ini, Bulan Ini, Keluarga, Uang Bebas Pakai (subtle selected), disabled. Badges: Aman, Keluarga, Rutin Bulanan, Darurat, Tabungan Masa Depan (outline). Card: satu `default` dan satu `highlight` berisi contoh teks.

- [ ] **Step 5: Verify**

Run: `npm run check:design && npx tsc --noEmit`
Expected: bersih.

- [ ] **Step 6: Commit**

```bash
git add src/components/ui/Card.tsx src/components/ui/Badge.tsx src/components/ui/Chip.tsx src/app/index.tsx
git commit -m "feat(ui): add Card, Badge, and Chip"
```

---

### Task 8: `Input`, `SegmentedControl`, `Stepper`

**Files:**
- Create: `src/components/ui/Input.tsx`
- Create: `src/components/ui/SegmentedControl.tsx`
- Create: `src/components/ui/Stepper.tsx`
- Modify: `src/app/index.tsx` (seksi "05 · Inputs", "12 · Segmented", "13 · Stepper")

**Interfaces:**
- Produces: `Input` dengan dua bentuk: teks `{ variant?: 'text', value: string, onChangeText, label?, hint?, error?, leadingIcon? }` dan amount `{ variant: 'amount', value: number /* cents */, onValueChange(cents), label?, hint?, error? }`; `SegmentedControl({ options: {value,label}[], value, onChange })`; `Stepper({ value: number /* cents */, step: number /* cents */, min: number, max: number, onChange(cents) })`.
- Consumes: `formatIDR`, `parseIDRToCents`, `formatIDRInput`, `AppText`, `IconButton`.

- [ ] **Step 1: Implementasi `Input.tsx`**

Kontainer: `bg-surface-elevated dark:bg-surface-elevated-dark border border-border dark:border-border-dark rounded-xl px-4 py-3`, error → `border-danger dark:border-danger-dark`. Label `AppText variant="label"`, hint/error `AppText variant="caption"` (`error` tone warning). `variant="amount"`: `keyboardType="number-pad"`, `value={formatIDRInput(value)}`, `onChangeText={(t) => onValueChange(parseIDRToCents(t))}`. Placeholder warna `text-muted dark:text-muted-dark` lewat `placeholderClassName` (NativeWind) atau prop `placeholderTextColor` dari `useThemeColors().muted` — pilih salah satu, jangan hex.

- [ ] **Step 2: Implementasi `SegmentedControl.tsx`**

Kontainer `flex-row bg-surface dark:bg-surface-dark rounded-full p-1`; item `rounded-full px-4 py-2`; terpilih `bg-primary dark:bg-primary-dark` + teks `onPrimary`; tidak terpilih teks `muted`.

- [ ] **Step 3: Implementasi `Stepper.tsx`**

`flex-row items-center gap-3`; `IconButton` `Minus` (disabled bila `value - step < min`) dan `Plus` (disabled bila `value + step > max`); nilai tengah `AppText variant="label" tabular` memakai `formatIDR(value)`.

- [ ] **Step 4: Tambah seksi ke `src/app/index.tsx`**

Input: search placeholder "Cari transaksi…", amount dengan state lokal `useState(15_000_000)`, text "Belanja Bulanan", select tiruan "Pilih Kategori" (teks + ChevronDown). Segmented: Pemasukan | Pengeluaran | Alokasi Bebas. Stepper: `value=15_000_000`, `step=5_000_000`, `min=0`, `max=100_000_000`.

- [ ] **Step 5: Verify**

Run: `npm run check:design && npx tsc --noEmit`
Expected: bersih.

- [ ] **Step 6: Commit**

```bash
git add src/components/ui/Input.tsx src/components/ui/SegmentedControl.tsx src/components/ui/Stepper.tsx src/app/index.tsx
git commit -m "feat(ui): add Input, SegmentedControl, and Stepper"
```

---

### Task 9: `ProgressBar`, `StatusBanner`, `SettingsRow`

**Files:**
- Create: `src/components/ui/ProgressBar.tsx`
- Create: `src/components/ui/StatusBanner.tsx`
- Create: `src/components/ui/SettingsRow.tsx`
- Modify: `src/app/index.tsx` (seksi "08 · Progress", "09 · Settings", "14 · Banners")

**Interfaces:**
- Produces: `ProgressBar({ value: number /* 0..100 */, tone='safe' })`; `StatusBanner({ tone: 'success'|'warning', children })`; `SettingsRow({ title, subtitle?, leadingIcon?: LucideIcon, trailing?: 'chevron'|ReactNode, onPress? })`.

- [ ] **Step 1: Implementasi `ProgressBar.tsx`**

Track `h-2.5 w-full overflow-hidden rounded-full bg-primary-container dark:bg-primary-container-dark`; fill `style={{ width: `${clamp(value,0,100)}%` }}` + `bg-primary dark:bg-primary-dark` (safe) atau `bg-warning dark:bg-warning-dark` (warning). Inline style hanya untuk `width`.

- [ ] **Step 2: Implementasi `StatusBanner.tsx`**

```
success: 'bg-success-container dark:bg-success-container-dark border border-primary-sage/30 text-foreground dark:text-success-dark'
warning: 'bg-warning-container dark:bg-warning-container-dark border border-warning/30 text-foreground dark:text-warning-dark'
base: 'flex-row items-start gap-2 rounded-xl px-4 py-3'
```
Ikon `CheckCircle2` / `AlertTriangle` ukuran 18, warna `colors.success` / `colors.warning`. Teks `AppText variant="caption"` dengan tone menyesuaikan (success → `default` di light, `success` di dark sulit; gunakan `AppText` dengan `className` warna dari peta agar aman: teks selalu `text-foreground dark:text-success-dark` / `dark:text-warning-dark`).

- [ ] **Step 3: Implementasi `SettingsRow.tsx`**

`Pressable flex-row items-center gap-3 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-xl px-4 py-3`; leading icon dalam lingkaran `h-9 w-9 rounded-full bg-primary-container dark:bg-primary-container-dark`; kiri `flex-1` (title `AppText variant="body"` + subtitle `caption tone="muted"`); trailing ChevronRight `colors.muted`. Title `numberOfLines={1}`.

- [ ] **Step 4: Tambah seksi ke `src/app/index.tsx`**

Progress: 68% + label "68% Aman". Banner: sukses "Alokasi Uang Bebas Pakai berhasil diperbarui", warning "Perlu penyesuaian anggaran belanja". Settings: "Akun Keluarga (Budi & Sarah)" + ikon `Users`; "Sinkronisasi Rekening Bank" + ikon `Landmark`. Tambahkan seksi "10 · Bottom navigation" placeholder teks "lihat Task 10" — dihapus di Task 10.

- [ ] **Step 5: Verify**

Run: `npm run check:design && npx tsc --noEmit`
Expected: bersih.

- [ ] **Step 6: Commit**

```bash
git add src/components/ui/ProgressBar.tsx src/components/ui/StatusBanner.tsx src/components/ui/SettingsRow.tsx src/app/index.tsx
git commit -m "feat(ui): add ProgressBar, StatusBanner, and SettingsRow"
```

---

### Task 10: `TransactionItem`, `FreeSpendingCard`, `BottomNavBar`, Barrel

**Files:**
- Create: `src/components/ui/TransactionItem.tsx`
- Create: `src/components/ui/FreeSpendingCard.tsx`
- Create: `src/components/ui/BottomNavBar.tsx`
- Create: `src/components/ui/index.ts`
- Modify: `src/app/index.tsx` (seksi "07 · Core cards", "10 · Bottom nav")

**Interfaces:**
- Produces: `TransactionItem({ title, date, amount: number /* cents */, tone?: 'expense'|'income', icon: LucideIcon })`; `FreeSpendingCard({ amount: number, status?: 'safe'|'warning', statusLabel })`; `BottomNavBar({ items: { key, label, icon: LucideIcon }[], activeKey, onChange })`; barrel mengekspor semua komponen `ui`.
- Consumes: `formatIDR`, `Card`, `Badge`, `AppText`, `useThemeColors`.

- [ ] **Step 1: Implementasi `TransactionItem.tsx`**

Kontainer `flex-row items-center gap-3 rounded-2xl border border-border dark:border-border-dark bg-surface-elevated dark:bg-surface-dark px-4 py-3`; ikon dalam `h-10 w-10 rounded-full bg-accent-container dark:bg-accent-container-dark` warna `colors.accentForeground`; tengah `flex-1` title `AppText variant="title"` `numberOfLines={1}` + date `caption tone="muted"`; kanan `AppText variant="label" tabular` dengan `formatIDR(-amount)` untuk expense, `formatIDR(amount)` untuk income dan tone `success`.

- [ ] **Step 2: Implementasi `FreeSpendingCard.tsx`**

`Card variant="highlight"`; header `flex-row items-center justify-between gap-2`: `AppText variant="label"` "Uang Bebas Pakai" + `Badge tone={status === 'warning' ? 'danger' : 'safe'}` berisi `statusLabel` (default "Aman untuk dipakai"). Nominal `AppText variant="heading" tabular` = `formatIDR(amount)`.

- [ ] **Step 3: Implementasi `BottomNavBar.tsx`**

Kontainer `flex-row items-center justify-between rounded-full border border-border dark:border-border-dark bg-surface-elevated dark:bg-surface-dark px-3 py-2`; item `items-center gap-1 px-3`; ikon ukuran 20 warna `colors.muted`, aktif `colors.primary` di dalam lingkaran `h-8 w-8 rounded-full bg-primary-container dark:bg-primary-container-dark`; label `AppText variant="caption"` tone `muted`/`primary`. `accessibilityRole="tab"`, `accessibilityState={{ selected }}`.

- [ ] **Step 4: Buat barrel `src/components/ui/index.ts`**

`export * from` setiap komponen (AppText, Screen, Button, IconButton, Card, Badge, Chip, Input, SegmentedControl, Stepper, ProgressBar, StatusBanner, SettingsRow, TransactionItem, FreeSpendingCard, BottomNavBar).

- [ ] **Step 5: Ganti placeholder seksi 10 dan tambah seksi 07**

Core cards: `FreeSpendingCard amount={435_000_000}` + 3 `TransactionItem` (Belanja Bulanan / Uang Saku / Listrik, tanggal "12 Okt 2023", nominal `45_000_000` / `15_000_000` / `15_000_000`). Bottom nav: state `activeKey` default `'home'`, item Home/Transaksi/Dompet/Budget/Profil dengan ikon `House, ArrowLeftRight, Wallet, Target, UserRound`.

- [ ] **Step 6: Verify**

Run: `npm run check:design && npx tsc --noEmit`
Expected: bersih.

- [ ] **Step 7: Commit**

```bash
git add src/components/ui src/app/index.tsx
git commit -m "feat(ui): add transaction cards and bottom navigation"
```

---

### Task 11: Dokumen & Penjaga Aturan

**Files:**
- Create: `DESIGN.md`
- Modify: `AGENTS.md`
- Modify: `MEMORY.md`

**Interfaces:**
- Produces: aturan yang dibaca developer/agent berikutnya; tidak ada kode baru.

- [ ] **Step 1: Tulis `DESIGN.md`**

Isi wajib: prinsip & vibe; tabel token light/dark (18 pasang + font); skala tipografi; aturan tabular figures; radius/elevation; ikonografi; aturan kontras (tabel dari spec §7.1); daftar komponen + contoh pemakaian; **5 larangan** (hex, arbitrary color, `StyleSheet.create`, prop warna mentah, `font-bold`); prosedur menambah token (ubah `global.css` + `theme.ts` + `DESIGN.md`, jalankan `npm run check:design`); cara verifikasi (`npm run verify` + halaman style guide); catatan bahwa dark mode mengikuti sistem dan `tailwind.config.js` tidak dipakai.

- [ ] **Step 2: Tambah bagian "Design System (WAJIB)" di `AGENTS.md`**

Sisipkan setelah "Strict Rules": wajib baca `DESIGN.md` sebelum kerja UI; UI baru hanya lewat `src/components/ui`; dilarang hex/arbitrary color/`StyleSheet.create`; wajib `npm run verify` sebelum selesai; perbaiki path di bagian Permission Boundaries dari `app/**` menjadi `src/app/**` dan tambahkan `src/components/ui/**` ke WRITE.

- [ ] **Step 3: Tambah entri `MEMORY.md`**

Bagian "2026-11-11 — Design system" berisi: token di `global.css` (`@theme`), 16 komponen, guard script, keputusan kontras (3 nilai light digelapkan), warning `#AD5238`, dark primary mint + teks gelap, dan status "halaman `src/app/index.tsx` adalah living style guide sementara".

- [ ] **Step 4: Verify konsistensi dokumen**

Run: `npm run verify`
Expected: guard + test + tsc bersih.

- [ ] **Step 5: Commit**

```bash
git add DESIGN.md AGENTS.md MEMORY.md
git commit -m "docs(ui): document the design system and enforcement rules"
```

---

### Task 12: Verifikasi Akhir & Look/Feel

**Files:**
- Modify: `src/app/index.tsx` (perbaikan kecil bila ada penyimpangan)
- Modify: `MEMORY.md` (hasil verifikasi)

**Interfaces:**
- Consumes: semua task sebelumnya.

- [ ] **Step 1: Jalankan seluruh verifikasi otomatis**

Run: `npm run verify`
Expected: `check-design` 0 pelanggaran, `npm test` 14/14 PASS, `tsc` bersih.

- [ ] **Step 2: Verify bundle web & native**

Run: `npx expo export --platform web` lalu `npx expo export --platform ios`
Expected: keduanya sukses.

- [ ] **Step 3: Jalankan dev server**

Run: `npx expo start --web` (background)
Expected: server siap pada port yang dilaporkan.

- [ ] **Step 4: Screenshot dark mode**

Buka URL dev server di browser tool, `wait` load, screenshot penuh halaman. Periksa: background `#0F172A`, kartu `#1E293B`, tombol primary mint dengan teks gelap, badge/ikon tidak menyilaukan, tidak ada warna light yang bocor.

- [ ] **Step 5: Cek light mode**

Cek CSS hasil export memuat token light, dan bandingkan halaman peninjau HTML (temp) dengan screenshot dark untuk memastikan pasangan kelas `dark:` lengkap. Catat keterbatasan emulasi `prefers-color-scheme` di MEMORY.

- [ ] **Step 6: Perbaiki penyimpangan**

Bila ada komponen yang tidak sesuai mockup (warna, radius, hierarki), perbaiki di komponen terkait lalu ulangi Step 1–4. Jangan menambah token baru; bila terpaksa, ikuti prosedur `DESIGN.md`.

- [ ] **Step 7: Update `MEMORY.md` dan commit**

```bash
git add src/app/index.tsx MEMORY.md
git commit -m "chore(ui): verify design system look and feel"
```

---

## Self-Review Checklist (sudah dijalankan)

- **Spec coverage:** token (§7) → Task 2; komponen (§8.3) → Task 5–10; guardrail (§9) → Task 3; uang (§8.4) → Task 4; living style guide (§14) → Task 5–10; docs & aturan → Task 11; verifikasi (§12) → Task 12.
- **Step scan:** setiap langkah menghasilkan satu aksi yang bisa dicek (file, perintah, atau output).
- **Type consistency:** `formatIDR`/`parseIDRToCents`/`formatIDRInput` dipakai konsisten; `ThemePalette` dari Task 2 dipakai `useThemeColors`; semua komponen diekspor lewat barrel Task 10.
- **Review Focus:** non-integer, negatif, dan miliaran → test Task 4; kebocoran dark & label panjang → Step 4/5 Task 6–10 dan Task 12.
