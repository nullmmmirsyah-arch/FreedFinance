# Mock Auth + Onboarding (MDD) — Design

Tanggal: 2026-11-12
Status: menunggu approval
Scope: `src/mocks/**`, route mock di `src/app/**`, test murni di `__tests__/**`

## 1. Intent & why

FreedFinance belum punya Clerk maupun Convex yang ter-wire. Sebelum backend asli
disambungkan, kita butuh alur Autentikasi + Onboarding yang bisa diklik
end-to-end, dengan **state mock 100% terisolasi** supaya penggantian ke Clerk +
Convex nanti hanya menyentuh adapter, bukan layar.

Tujuan kedua: membuktikan kontrak uang (integer sen) dan design system
(`src/components/ui` saja) di alur produk pertama, bukan cuma di style guide.

## 2. Goals

1. Login mock dengan kredensial tetap `test@freedfinance.com` / `password123`,
   state `isSignedIn`, dan tombol dev **Reset Auth**.
2. Wizard onboarding 6 langkah: Splash Edukasi → Pemasukan → Kewajiban (preset
   chips) → Tabungan → Pembuatan Account → Selebrasi.
3. Uang Bebas dihitung real-time di langkah 2–6, selalu integer sen.
4. Hasil onboarding (pemasukan, daftar kewajiban, Account) tersimpan di memori
   mock store dan bisa di-reset.
5. Semua UI tersusun dari komponen `src/components/ui`; nominal memakai
   `AppText` dengan `tabular` (atau komponen nominal yang sudah tabular).
6. Logika kalkulasi & store bisa diuji `node --test` tanpa React Native.

## 3. Non-goals

- Tidak ada Clerk, Convex client, atau `convex/schema.ts` baru.
- Tidak ada persistensi (AsyncStorage/SecureStore). Refresh = state hilang.
- Tidak ada backend, jaringan, AI, atau generative text.
- Tidak ada token warna/font baru, tidak ada primitif UI baru.
- Tidak ada fitur di luar alur auth + onboarding (home hanya placeholder bukti
  state tersimpan).
- Tidak mengubah `package.json` dependencies. (Satu perubahan `scripts.test`
  dibahas di §10.)

## 4. Anti-goals (gagal walau "jalan")

- Mock bocor ke logika produksi: layar mengimpor store langsung, bukan lewat
  hook adapter → swap ke Convex jadi berantakan.
- Ada `number` desimal untuk uang, atau nominal disimpan dalam Rupiah lalu
  dibagi 100 di layar.
- Ada hex literal / arbitrary color / `StyleSheet.create` / `font-bold` di kode
  baru.
- Layar membuat komponen primitif sendiri (mis. input nominal custom).
- Tombol reset menyisakan sebagian state (mis. account terhapus tapi draft
  masih penuh).

## 5. Constraints dari proyek

- `AGENTS.md` Permission Boundaries: `src/mocks/**` **belum** ada; disetujui
  untuk ditambahkan ke READ + WRITE. Konsekuensinya `AGENTS.md` juga menyebut
  `src/app/index.tsx` sebagai style guide; referensi itu ikut dikoreksi.
- `DESIGN.md` §10 dan `MEMORY.md` sama-sama menamai `src/app/index.tsx` sebagai
  living style guide. Keduanya ikut diperbarui (path menjadi
  `src/app/styleguide.tsx`, plus log singkat di `MEMORY.md` sesuai workflow
  `AGENTS.md`).
- `AGENTS.md`: perubahan `package.json` butuh approval eksplisit (hanya bagian
  `scripts.test`).
- `DESIGN.md`: NativeWind v5 CSS-first, tanpa `tailwind.config.js`; token di
  `global.css` + `src/constants/theme.ts`; tabular untuk semua nominal.
- `src/utils/currency.ts` sudah menolak float (`formatIDR` melempar
  `RangeError`). `parseIDRToCents` mengalikan digit dengan 100.
- `npm run check:design` hanya memindai `src/app` dan `src/components`; kode di
  `src/mocks` tetap wajib patuh agar aman saat dipindah.
- Test runner: `node --test` dengan type-stripping Node 24. File test hanya
  boleh mengimpor modul `.ts` murni (tanpa React/React Native).

## 6. Approaches

### A. Wizard satu layar + route tipis (dipilih)

`src/app/onboarding.tsx` menyimpan `step` di `useState` dan merender 6 section
internal. State bisnis ada di mock store. Route lain: `index.tsx` (gate),
`login.tsx`, `home.tsx` (placeholder).

- Untung: wizard atomic, satu draft, satu aksi `completeOnboarding`; paling
  sedikit permukaan yang harus di-rewire saat Convex masuk.
- Rugi: tidak ada deep-link per langkah; back-button membawa keluar wizard
  (bukan ke langkah sebelumnya).

### B. Satu route per langkah

`onboarding/income.tsx`, `onboarding/obligations.tsx`, dst. dengan draft di
provider.

- Untung: back-button per langkah, deep-link, resume.
- Rugi: sinkronisasi draft antar-route menambah kompleksitas yang tidak
  membuktikan kontrak mock; layar asli kemungkinan besar tetap satu alur.

### C. Semua di route `/dev`, style guide tetap di `/`

- Untung: paling tidak invasif.
- Rugi: auth gate tidak teruji, dan nanti route tetap harus di-wire ulang.
  Tidak menjawab tujuan "alur produk pertama".

Keputusan: **A**. Style guide dipindah apa adanya dari `src/app/index.tsx` ke
`src/app/styleguide.tsx`; tidak ada komponen yang dihapus.

## 7. Struktur file

```
src/mocks/
  types.ts                 # Cents, Obligation, SavingsPlan, Account, MockState, draft
  onboardingMath.ts        # sumObligations, calculateFreeSpending (pure, integer-only)
  onboardingPresets.ts     # preset kewajiban (sen) + copy splash
  MockConvexStore.ts       # React-free singleton: state, subscribe, getSnapshot, actions
  MockConvexProvider.tsx   # context + useMockAccount / useMockOnboarding / useMockActions
  MockAuthProvider.tsx     # isSignedIn, user, signIn, signOut, resetAuth
  README.md                # peta swap mock → Clerk/Convex
src/app/
  _layout.tsx              # bungkus MockAuthProvider + MockConvexProvider
  index.tsx                # gate: redirect /login | /onboarding | /home
  login.tsx                # form email+password, error, Reset Auth
  onboarding.tsx           # 6 langkah, komposisi primitif
  home.tsx                 # placeholder: FreeSpendingCard + Account + reset
  styleguide.tsx           # isi index.tsx lama, tanpa perubahan perilaku
__tests__/
  onboarding-math.test.ts
  mock-store.test.ts
```

Tidak ada folder `src/components/mocks`. Section wizard adalah komposisi
primitif di dalam file layar, bukan primitif baru.

## 8. Model data & kontrak uang

```ts
type Cents = number; // integer, 1 rupiah = 100

type Obligation = {
  id: string;
  label: string;
  amountCents: Cents; // bulanan
};

type OnboardingDraft = {
  incomeCents: Cents;      // pemasukan bulanan
  obligations: Obligation[];
  savingsCents: Cents;     // tabungan bulanan
};

type Account = {
  id: string;
  name: string;            // default "Akun Utama"
  ownerEmail: string;
  createdAt: number;       // epoch ms
};

type MockState = {
  draft: OnboardingDraft;
  account: Account | null;
  completedAt: number | null;
};

// Aksi penyelesaian: nama Account adalah input produk nyata, email pemilik
// diambil dari identitas yang sedang login di layer layar.
completeOnboarding(input: { name: string; ownerEmail: string }): Account;
```

Aturan:

- Semua nominal adalah integer sen. Tidak ada pembagian 100 di luar
  `src/utils/currency.ts`.
- `onboardingMath` memvalidasi `Number.isInteger` untuk setiap input dan
  melempar `RangeError` bila bukan integer (sama seperti `currency.ts`).
- Free spending = `income − Σobligations − savings`. Boleh negatif di tengah
  alur; layar menampilkan `StatusBanner` warning dan mengunci tombol Lanjut
  sampai ≥ 0.
- Kewajiban dan tabungan bersifat **bulanan**.
- `calculateFreeSpending` mengembalikan bilangan bulat; tidak ada pembulatan.
- `completeOnboarding` bersifat idempoten: bila `account` sudah ada, aksi
  mengembalikan account lama tanpa menimpa nama/`createdAt` (aman untuk double
  tap dan wizard yang ter-mount ulang).
- `completeOnboarding` memvalidasi ulang seluruh draft (integer) dan menolak
  (RangeError) bila Uang Bebas < 0. Nama di-trim; kosong → "Akun Utama".

## 9. Perilaku per layar

### Gate (`index.tsx`)

- `!isSignedIn` → `<Redirect href="/login" />`
- `isSignedIn && !account` → `/onboarding`
- `isSignedIn && account` → `/home`

### Login

- `Input variant="text"` email (keyboard email), password (`secureTextEntry`).
- `signIn` sinkron: sukses bila email di-trim + lower-case cocok dan password
  sama persis; selain itu `Input error` berisi pesan.
- Tombol dev **Reset Auth** memanggil `resetAuth()` (state auth + store
  di-reset) supaya alur bisa diulang.
- Layar menyebut kredensial mock secara eksplisit untuk tester.

### Onboarding

| Step | Isi | Aksi |
|---|---|---|
| 1 | Splash edukasi (Card highlight + copy) | Mulai |
| 2 | `Input variant="amount"` pemasukan bulanan | Kembali, Lanjut (wajib > 0) |
| 3 | `Chip` preset kewajiban (toggle) + daftar terpilih | Kembali, Lanjut (boleh kosong) |
| 4 | `Input variant="amount"` + `Stepper` tabungan (step Rp 100.000) | Kembali, Lanjut |
| 5 | Ringkasan + nama Account (default "Akun Utama") | Kembali, Buat Akun → `completeOnboarding()` |
| 6 | `FreeSpendingCard` + ringkasan + selebrasi | Reset Onboarding, Selesai → `/home` |

- **Kembali** (langkah 2–5) hanya memundurkan `step`; draft di store tidak
  dihapus, jadi nilai yang salah bisa diperbaiki. Validasi dihitung ulang saat
  render, sehingga bila pemasukan diturunkan di bawah tabungan, langkah 4/5
  terkunci lagi sampai Uang Bebas ≥ 0.

- Uang Bebas real-time tampil di header step 2–6 (label + nominal `AppText`
  tabular, atau `FreeSpendingCard` di step 6).
- `ProgressBar` memakai **persen** langkah (`step / 6 * 100`), bukan uang.
- Langkah 3 & 4 terkunci bila Uang Bebas < 0.
- `completeOnboarding()` membuat Account + `completedAt`; langkah 6 hanya
  membaca hasil. Reload di langkah 6 akan diarahkan gate ke `/home` — batasan
  mock yang diterima.

### Home (placeholder)

- `FreeSpendingCard`, daftar kewajiban, nama Account.
- Tombol **Keluar** (`signOut`, hanya menghapus sesi auth dan kembali ke login;
  data onboarding tetap), **Reset Onboarding** dan **Reset Auth** untuk dev.

### Reset & sign-out semantics

- `resetOnboarding()`: kosongkan draft, `account = null`, `completedAt = null`.
- `signOut()`: `isSignedIn = false`, `user = null`; data onboarding dibiarkan
  (meniru logout Clerk yang tidak menghapus data server).
- `resetAuth()`: `signOut()` + `resetOnboarding()`.

## 10. Testing

Test murni (tanpa React):

- `onboarding-math.test.ts`: penjumlahan kewajiban; free spending normal, nol,
  negatif; nilai besar (miliaran sen); menolak income/obligation/savings float;
  menolak array berisi nominal float.
- `mock-store.test.ts`: snapshot awal; `setIncome`; toggle kewajiban idempoten;
  `setSavings`; `completeOnboarding` membuat account + timestamp dan memanggil
  listener; panggilan kedua tidak menimpa account/`createdAt`; menolak
  penyelesaian saat Uang Bebas negatif; nama kosong jatuh ke "Akun Utama";
  `resetOnboarding` mengosongkan total; `getSnapshot()` stabil antar pemanggilan
  sampai ada mutasi (syarat `useSyncExternalStore`).

`npm test` saat ini menyebut file secara eksplisit. Daftar itu diperluas per
task (bukan glob, agar tidak bergantung pada perilaku glob shell Windows).
Perubahan hanya menyentuh `scripts`, tanpa dependency baru:

```json
"test": "node --test __tests__/currency.test.ts __tests__/onboarding-math.test.ts __tests__/check-design.test.mjs __tests__/dark-mode.test.mjs"
```

Verifikasi akhir: `npm run verify` (guard + test + tsc). UI dicek lewat
`npx expo start`.

## 11. Peta swap (ringkas, detail di `src/mocks/README.md`)

| Mock | Nanti |
|---|---|
| `MockAuthProvider` / `useMockAuth` | Clerk `<ClerkProvider>` + `useAuth`/`useUser` |
| `MockConvexProvider` / `useMockAccount` | Convex `<ConvexProvider>` + `useQuery(api.accounts.current)` |
| aksi store (`setIncome`, `completeOnboarding`, …) | `useMutation(api.onboarding.*)` dengan payload sen yang sama |
| tipe `Account`/`Obligation` | `convex/schema.ts` (validator `v.int64()`/number integer) |

Layar tidak berubah saat swap; hanya import provider di `_layout.tsx` dan isi
hook adapter.

## 12. Keputusan yang saya ambil (bukan dari user)

- Pendekatan A dan struktur file di §7.
- Kewajiban/tabungan bulanan; default Account "Akun Utama".
- Uang Bebas negatif memblokir langkah berikutnya, bukan di-clamp.
- Kredensial mock persis seperti disebut user; email case-insensitive.
- `src/app/styleguide.tsx` menyimpan style guide (tidak dihapus).
- Ubah `scripts.test` menjadi glob agar test baru ikut (butuh approval).
- **Kembali** di langkah 2–5 (draft dipertahankan, validasi dihitung ulang);
  tidak ada route terpisah per langkah.
- Nama Account adalah state lokal layar step 5 dan dikirim sebagai argumen
  `completeOnboarding({ name, ownerEmail })`; `OnboardingDraft` tidak berubah.
- `completeOnboarding` idempoten dan menolak Uang Bebas negatif.
- `signOut` dapat dijangkau lewat tombol **Keluar** di Home; reset auth tetap
  tersedia sebagai aksi dev.
- `AGENTS.md`, `DESIGN.md` §10, dan `MEMORY.md` ikut diperbarui agar tidak lagi
  menyebut `index.tsx` sebagai style guide.

## 13. Yang diserahkan ke builder

- Copy Indonesia untuk splash & selebrasi (nada tenang, bukan hype).
- Daftar & nominal preset kewajiban (bulat, realistis, kelipatan Rp 50.000).
- Susunan visual tiap section selama memakai primitif dan token yang ada.
- Nama internal hook/aksi, selama peta swap di §11 tetap berlaku.
