# FreedFinance — Backend Convex + Rumah Tangga (Design)

Tanggal: 2026-11-17
Status: menunggu persetujuan

## 1. Intent dan alasan

Aplikasi sekarang sudah punya auth Clerk yang nyata, tetapi semua data anggaran
masih hidup di memori (`src/mocks/MockConvexStore.ts`) dan hilang saat reload.
Yang dibutuhkan: backend sungguhan yang menyimpan data rumah tangga, menghitung
Uang Bebas secara deterministik di server, dan menyinkronkan perubahan ke semua
anggota keluarga secara real-time.

Keputusan pemilik produk: **model A — satu rumah tangga, data dibagi**. Beberapa
akun (suami/istri/anggota keluarga) melihat dan mengedit anggaran yang sama.

Batas biaya: **gratis**, untuk pemakaian pribadi dan keluarga.

## 2. Goals

- Data anggaran bertahan setelah reload, restart, dan ganti perangkat.
- Satu rumah tangga bisa diisi beberapa akun Clerk dengan peran `owner`/`member`.
- Uang Bebas dihitung **satu kali di server**, tidak pernah dihitung dari angka
  yang dikirim client.
- Perubahan satu anggota terlihat oleh anggota lain tanpa pull-to-refresh.
- Pemetaan 1:1 dengan `MockActions` yang sudah dipakai layar, supaya perubahan UI
  minimal.
- Tetap di dalam free tier Convex dan Clerk (tanpa kartu kredit).

## 3. Non-goals

- Transaksi/pencatatan pengeluaran harian, kategori, multi-mata uang.
- Riwayat anggaran per bulan, laporan, grafik tren.
- Beberapa rumah tangga per akun (multi-household switching).
- Undangan lewat email, notifikasi, lampiran/foto struk.
- Migrasi data lama: tidak ada data nyata yang perlu dipindahkan.
- Mode offline / antrean mutasi saat jaringan putus.

## 4. Anti-goals (kegagalan walau secara teknis berjalan)

- Client bisa membaca atau menulis anggaran rumah tangga lain.
- Dua tempat berbeda menghitung Uang Bebas sehingga angkanya bisa berselisih.
- Logika uang ditulis ulang di SQL/dua bahasa hingga menyimpang dari 103 test
  yang sudah ada.
- Data keuangan keluarga hanya ada di satu tempat tanpa jalan ekspor.

## 5. Pendekatan yang dipertimbangkan

| Opsi | Alasan ditolak / dipilih |
|---|---|
| **Convex Free** | **Dipilih.** Realtime bawaan, integrasi Clerk resmi, mutation server-side dengan TS yang sama seperti test yang ada, swap map sudah ditulis, kuota 25–50× kebutuhan keluarga, tidak ada pause karena jarak pemakaian |
| Neon Free | Postgres murni + `pg_dump` sangat menarik, tapi memindahkan logika uang ke SQL/RLS, realtime masih beta tanpa RLS dan butuh server `seal()`, dan satu policy RLS yang salah membuka data keluarga |
| Supabase Free | Project di-pause setelah 1 minggu tanpa aktivitas — tidak cocok untuk app yang bisa sebulan tidak dibuka; auth-nya mubazir karena Clerk sudah jalan |
| Firebase Spark | Cloud Functions butuh Blaze (kartu kredit), sehingga validasi uang jatuh ke client |
| PocketBase self-host | Gratis hanya bila ada perangkat menyala 24 jam; beban operasional pindah ke pemilik |

Konsekuensi yang diterima: data tersimpan di Convex (bukan Postgres), sehingga
ekspor rutin adalah satu-satunya jaring pengaman karena free plan tidak punya
backup otomatis.

## 6. Model rumah tangga

**Keputusan: keanggotaan disimpan di Convex, bukan Clerk Organizations.**

Alasan:
- Clerk Organizations akan menambah langkah aktivasi organisasi di client
  (`setActive({ organization })`), status "belum punya organisasi aktif" di gate,
  dan alur penerimaan undangan lewat email yang harus di-deep-link ke app native.
  Untuk 2–6 orang keluarga, itu biaya kompleksitas tanpa manfaat.
- Keanggotaan di Convex membuat satu sumber kebenaran: `households` +
  `memberships`, diperiksa oleh satu helper `requireMember(ctx)`.
- Clerk tetap sumber identitas (`sub`/`userId`); Convex hanya menyimpan id itu.

Aturan:
- Satu akun Clerk hanya boleh jadi anggota **satu** rumah tangga (index unik
  `memberships.by_user`). Multi-household dinyatakan non-goal.
- `owner` = pembuat rumah tangga. Hanya `owner` yang boleh mengganti kode undangan
  dan mengatur ulang onboarding.
- Anggota baru masuk dengan **kode undangan** 8 karakter (lihat §11).

## 7. Skema (`convex/schema.ts`)

> **Human checkpoint:** file ini membuat/mengubah struktur database. Butuh
> persetujuan eksplisit sebelum dibuat (AGENTS.md).

```ts
households: defineTable({
  name: v.string(),              // 1..40 karakter (trim)
  inviteCode: v.string(),        // 8 karakter, unik
  createdByClerkId: v.string(),
  createdAt: v.number(),
}).index("by_invite_code", ["inviteCode"]),

memberships: defineTable({
  householdId: v.id("households"),
  clerkUserId: v.string(),
  email: v.optional(v.string()), // dari klaim JWT bila ada; hilang → daftar pakai displayName
  displayName: v.string(),       // nama Clerk, fallback terakhir "Anggota"
  role: v.union(v.literal("owner"), v.literal("member")),
  joinedAt: v.number(),
})
  .index("by_user", ["clerkUserId"])
  .index("by_household", ["householdId"]),

budgets: defineTable({
  householdId: v.id("households"),
  incomeCents: v.number(),       // integer sen, >= 0
  savingsCents: v.number(),      // integer sen, >= 0
  completedAt: v.union(v.number(), v.null()),
  updatedAt: v.number(),
}).index("by_household", ["householdId"]),

obligations: defineTable({
  householdId: v.id("households"),
  presetId: v.union(v.string(), v.null()),  // null = pos kustom "Lainnya"
  label: v.string(),             // disimpan apa adanya saat mengetik, <= 60
  amountCents: v.number(),       // integer sen, >= 0
  intervalUnit: v.union(v.literal("week"), v.literal("month"), v.literal("year")),
  intervalCount: v.number(),     // integer 1..12
  sortKey: v.number(),           // urutan tampilan, integer
  createdAt: v.number(),
  updatedAt: v.number(),
}).index("by_household", ["householdId"]),
```

Catatan:
- Satu dokumen `budgets` per rumah tangga, dibuat bersamaan dengan `households`
  di mutation yang sama (Convex mutation transaksional).
- `sortKey` integer: duplikat disisipkan setelah sumber dengan menggeser
  `sortKey` baris sesudahnya (+1). Jumlah baris maksimal 40, jadi aman.
- `completedAt === null` berarti masih draft onboarding. Data draft tetap
  tersimpan (reload aman), tetapi gate belum mengarahkan ke `/home`.

## 8. Logika uang

**Satu sumber:** `convex/lib/money.ts` (TS murni, tanpa import React/RN/Convex).
Isinya pindahan dari `src/mocks/onboardingMath.ts`:

- `assertCents(n)` — `Number.isSafeInteger` wajib, rentang `0 .. 1e12`.
- `monthlyEquivalentCents({amountCents, intervalUnit, intervalCount})` — pakai
  `BigInt` + pembulatan ke atas (52 pekan / 12 bulan / 1 tahun), persis seperti
  kode sekarang.
- `assertInterval(unit, count)` — 1..12.
- `calculateFreeSpending({incomeCents, savingsCents, obligations})`.
- `PRESETS` dipindah ke `convex/lib/presets.ts` — server memakai daftar kanonik,
  client hanya mengirim `presetId` (mencegah nilai preset dipalsukan).

Apa yang **tidak** ikut pindah:
- `formatIDR*`, `sanitizeIntervalInput`, `parseIntervalCount` tetap di
  `src/utils/` karena hanya dipakai untuk input/tampilan.
- UI tidak menghitung angka final sendiri; `budget.current` mengirim
  `monthlyEquivalentCents` per pos dan total. `PaymentIntervalField` menerima
  angka jadi, bukan menghitung ulang.
- **Pratinjau saat mengetik** (mis. `≈ Rp X / bulan` sebelum simpan) memakai modul
  yang sama (`convex/lib/money.ts`), bukan rumus kedua. Server tetap otoritatif.

### 8.1 Input, latensi, dan latar belakang

Angka diketik per digit, jadi mutation per ketikan bukan pilihan: field akan
memantul karena data server yang datang belakangan, dan bug spasi yang sudah
pernah terjadi (`MEMORY.md`, 2026-11-15) akan kembali.

Keputusan:
- Input nominal/nama memakai **state lokal** di layar (draft), pratinjau dihitung
  dari modul uang yang sama.
- Draft dikirim ke server dengan **debounce 400 ms** dan di-flush saat blur,
  pindah langkah, atau layar ditinggalkan. Text-to-cents tetap di client karena
  itu urusan parsing input, bukan perhitungan finansial.
- Aksi yang mengubah daftar (toggle, duplikat, hapus) memakai
  `withOptimisticUpdate` supaya baris langsung berubah tanpa menunggu jaringan;
  server tetap bisa menolak dan query akan kembali ke keadaan sebenarnya.
- Kegagalan mutation ditampilkan lewat `StatusBanner` yang sudah ada (tidak ada
  komponen baru).

Keputusan penyimpanan: nominal tetap `v.number()` dalam **integer sen**, bukan
`v.int64()`. Alasan: maksimum realistis (Rp 10 miliar = 1e12 sen) jauh di bawah
`Number.MAX_SAFE_INTEGER` (9,007e15), sehingga integer di float64 tetap eksak;
`assertCents` menolak non-integer. Ini menjaga kompatibilitas dengan
`formatIDR`/test yang sudah ada dan menghindari konversi BigInt di UI.
Perkalian besar tetap memakai `BigInt` sebelum `Number()`.

## 9. API backend

Semua fungsi memakai helper `convex/lib/access.ts`:

```ts
requireMember(ctx) -> { identity, membership, household }
```

`householdId` **selalu** diambil dari `membership.householdId`, tidak pernah dari
argumen client. Tanpa identitas atau tanpa membership → `ConvexError("NOT_A_MEMBER")`.

Query:

| Fungsi | Isi |
|---|---|
| `households.current` | `null` bila belum login/belum punya rumah tangga; selain itu `{ household, role, members }` |
| `budget.current` | `null` bila belum login/belum jadi anggota; selain itu `{ budget, obligations, freeSpendingCents, monthlyObligationCents }`; tiap pos membawa `monthlyEquivalentCents` hasil server |

Query **tidak melempar** saat identitas belum siap (panduan Clerk/Convex
memperingatkan query yang throw sebelum auth selesai). Hanya mutation yang
melempar `NOT_A_MEMBER`.

Mutation:

| Fungsi | Perilaku |
|---|---|
| `households.create({ name })` | Idempoten: kalau sudah punya membership, kembalikan milik yang ada. Membuat `households` + `memberships(owner)` + `budgets` kosong + `inviteCode` |
| `households.join({ code })` | Tolak bila sudah punya rumah tangga. Kode tidak dikenal → `ConvexError("INVALID_CODE")`. Maksimal 10 anggota |
| `households.rename({ name })` | Owner saja; 1..40 karakter setelah trim |
| `households.rotateInviteCode()` | Owner saja; kode lama langsung tidak berlaku |
| `households.leave()` | Hanya `member`. Owner tidak punya tombol keluar; ganti kepemilikan & hapus rumah tangga adalah non-goal v1 |
| `onboarding.setIncome({ cents })` | Validasi `assertCents` |
| `onboarding.setSavings({ cents })` | Validasi `assertCents` |
| `onboarding.toggleObligation({ presetId })` | Semantik tumpuk seperti sekarang: belum ada → tambah baris pertama; N baris → hapus baris **terakhir** grup itu |
| `onboarding.addCustomObligation()` | Mengembalikan `id` baris baru (`presetId: null`, label "", nominal 0) |
| `onboarding.duplicateObligation({ id })` | Menyalin label + nominal + ritme apa adanya, `null` bila id bukan milik rumah tangga |
| `onboarding.removeObligation({ id })` | Hapus satu baris; no-op bila tidak ada |
| `onboarding.renameObligation({ id, label })` | Simpan apa adanya (tanpa trim) agar spasi tidak hilang saat mengetik; batas 60 |
| `onboarding.setObligationAmount({ id, cents })` | Validasi `assertCents` |
| `onboarding.setObligationInterval({ id, unit, count })` | `assertInterval` |
| `onboarding.complete()` | Ditolak bila `freeSpendingCents < 0` (`NEGATIVE_FREE_SPENDING`); set `completedAt`; idempoten |
| `onboarding.reset()` | Owner saja; kosongkan kewajiban, income/savings → 0, `completedAt → null` |

Catatan perubahan kontrak layar:
- `completeOnboarding({ name, ownerEmail })` lama diganti `complete()` tanpa
  argumen. Nama rumah tangga diisi di layar `/household`, email diambil dari
  identitas Clerk untuk ditampilkan.
- Langkah 5 onboarding kehilangan input "Nama akun": yang tampil adalah nama
  rumah tangga (bisa diubah di `/household` lewat `households.rename`) dan email
  pemilik sebagai baris informasi. Tidak ada input baru, tidak ada token baru.
- `resetOnboarding()` tetap ada sebagai fitur produk (owner), bukan dev-only,
  dan pindah ke layar `/household`.
- `addCustomObligation()` dan `duplicateObligation()` sekarang mengembalikan
  `Promise<id>`; layar melakukan `await` lalu membuka editor baris itu. Bila
  mutation gagal, editor tidak dibuka dan error tampil di `StatusBanner`.

## 10. Wiring client

### 10.0 Setup yang hanya bisa dilakukan pemilik akun

Agent tidak boleh menyentuh `.env.local` dan tidak bisa login ke Clerk/Convex.
Langkah ini mengikuti panduan resmi Clerk "Integrate Convex with Clerk" dan
dilakukan pemilik sebelum kode backend dijalankan:

1. Clerk Dashboard → [Convex integration setup](https://dashboard.clerk.com/apps/setup/convex)
   → **Activate Convex integration**. Halaman itu menampilkan **Frontend API URL**
   (`https://verb-noun-00.clerk.accounts.dev` di development). Simpan URL ini.
2. Buat deployment Convex (sekali saja):
   `npx convex dev --once` → login → memilih/membuat project. Perintah ini menulis
   `CONVEX_DEPLOYMENT` dan `EXPO_PUBLIC_CONVEX_URL` ke `.env.local` — **pemilik
   yang menjalankan**, bukan agent.
3. Set issuer Clerk di deployment Convex:
   `npx convex env set CLERK_FRONTEND_API_URL <fapi_url>`
4. (Opsional) Clerk Dashboard → **Sessions → Claims**, tambahkan klaim `email`
   dan `name` dengan shortcode (`{{user.email}}`, `{{user.name}}`) bila ingin
   daftar anggota menampilkan email. Tanpa ini aplikasi tetap jalan:
   `memberships.email` sudah `v.optional` dan UI memakai `displayName`.
5. Agent menulis `convex/auth.config.ts`
   (`domain: process.env.CLERK_FRONTEND_API_URL!`, `applicationID: "convex"`), lalu
   pemilik menjalankan `npx convex dev` sekali lagi untuk menyinkronkan auth config.
6. Untuk data keluarga yang sebenarnya: deploy ke **production deployment**
   (`npx convex env --prod set CLERK_FRONTEND_API_URL <fapi_prod>` +
   `npx convex deploy`). Deployment dev dipakai untuk mengetes kode, karena
   `npx convex dev` mendorong kode langsung tanpa langkah deploy.

Bila langkah 1–3 belum ada, seluruh milestone backend berhenti; tidak ada jalan
memakai deployment Convex tanpa login pemilik.

1. `package.json`: tambah `convex` (client + CLI). **Human checkpoint.**
2. `src/providers/ConvexClientProvider.tsx`:

```tsx
const convex = new ConvexReactClient(process.env.EXPO_PUBLIC_CONVEX_URL!);

<ConvexProviderWithClerk client={convex} useAuth={useAuth}>
```

`useAuth` diimpor dari `@clerk/expo` (Core 3) dan diteruskan sebagai prop —
`ConvexProviderWithClerk` bekerja dengan SDK React apa pun.

3. `src/app/_layout.tsx`: `ClerkProvider > ConvexClientProvider > Stack`
   (menggantikan `MockConvexProvider`).
4. Hooks baru:
   - `src/hooks/useHousehold.ts` → `useQuery(api.households.current)`
   - `src/hooks/useBudget.ts` → `useQuery(api.budget.current)`
   - `src/hooks/useBudgetActions.ts` → nama aksi sama dengan `MockActions`,
     sehingga `onboarding.tsx` dan `home.tsx` hanya berubah di bagian gate/identitas.
5. Gate `src/app/index.tsx`:
   - `useConvexAuth()` belum siap → `null`
   - belum login → `/login`
   - `households.current === null` → `/household`
   - `budget.completedAt === null` → `/onboarding`
   - selain itu → `/home`
6. Layar baru `src/app/household.tsx`:
   - Belum punya rumah tangga: form "Buat rumah tangga" (nama) atau "Gabung dengan
     kode".
   - Sudah punya: daftar anggota, kode undangan + tombol salin, tombol ganti kode
     (owner), ubah nama (owner), tombol keluar (member), dan Reset Onboarding
     (owner) yang dipindah dari beranda.
   - Hanya memakai komponen `src/components/ui` yang sudah ada; tanpa token baru.
7. `src/app/home.tsx` mendapat satu jalan masuk ke `/household`: ikon `Users` di
   `AppHeader` (tombol yang sama untuk owner dan member). Tanpa ini kode undangan
   tidak pernah bisa dibagikan. Tombol dev "Reset Onboarding" dihapus dari beranda
   karena sudah pindah ke `/household`.
8. Hapus `src/mocks/**` setelah semua layar memakai Convex. `src/mocks/README.md`
   menjadi catatan sejarah swap.

## 11. Keamanan dan invarian

1. `householdId` tidak pernah diterima dari client.
2. Setiap fungsi butuh identitas Clerk (`ctx.auth.getUserIdentity()`); setiap
   mutation selain `create`/`join` melewati `requireMember`. Query memakai
   `getMembershipOrNull` supaya tidak melempar sebelum auth selesai.
3. Semua dokumen anak (`budgets`, `obligations`) selalu difilter `by_household`
   dengan id dari membership, bukan dari argumen.
4. Kode undangan: 8 karakter dari alfabet tanpa huruf ambigu (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`),
   dibuat dengan `crypto.getRandomValues`. Dicek unik lewat `by_invite_code`
   sebelum disimpan. Ruang kode ±40 bit; brute force tidak dibatasi (Convex tidak
   punya rate limiter bawaan) — risiko diterima untuk app keluarga, dicatat di §14.
5. Batas input: nama rumah tangga ≤ 40, label ≤ 60, maksimal 40 kewajiban,
   maksimal 10 anggota, nominal ≤ 1e12 sen.
6. Pesan error memakai `ConvexError` dengan kode stabil (`NOT_A_MEMBER`,
   `INVALID_CODE`, `NEGATIVE_FREE_SPENDING`, `OWNER_ONLY`, `FULL_HOUSEHOLD`,
   `INVALID_AMOUNT`, `INVALID_INTERVAL`, `NOT_FOUND`) supaya UI bisa memetakan ke
   teks Indonesia tanpa membaca string panjang.

### 11.1 Matriks izin (kontrak v1)

| Aksi | Owner | Member |
|---|---|---|
| Lihat anggaran, kewajiban, Uang Bebas, daftar anggota | ✅ | ✅ |
| Ubah pemasukan / tabungan | ✅ | ✅ |
| Tambah, ubah, duplikat, hapus kewajiban | ✅ | ✅ |
| Selesaikan onboarding | ✅ | ✅ |
| Lihat kode undangan | ✅ | ✅ |
| Ganti nama rumah tangga (`households.rename`) | ✅ | ❌ |
| Ganti kode undangan (`households.rotateInviteCode`) | ✅ | ❌ |
| Reset onboarding (`onboarding.reset`) | ✅ | ❌ |
| Keluar dari rumah tangga (`households.leave`) | ❌ (tanpa tombol) | ✅ |

Prinsip: yang dikunci hanya aksi **destruktif** dan yang **mengubah identitas
rumah tangga**; mengedit nominal adalah pekerjaan bersama.

Sengaja ditunda ke versi berikutnya: role read-only, izin per-field, hapus
anggota lain, transfer kepemilikan, audit log. Alasan: masing-masing menambah
UI, teks, dan test matrix tanpa masalah nyata di rumah tangga 2–6 orang, dan
semuanya murah ditambahkan nanti karena `role` sudah ada di skema dan setiap
pengecekan lewat satu helper (`convex/lib/access.ts`).

Penegakan sebenarnya ada di server (`OWNER_ONLY`). Menyembunyikan tombol hanya
kejelasan UI, bukan keamanan.

Keputusan pemilik (2026-11-17): kode undangan **terlihat oleh semua anggota**,
rotate tetap owner-only — supaya anggota lain bisa langsung mengundang tanpa
meminta kode.

## 12. Free tier dan backup

Perkiraan pemakaian: 2–6 akun × puluhan panggilan/hari ≈ **5–20 ribu function
call/bulan** dari kuota 1 juta. Data < 5 MB dari 0.5 GB. Tidak ada risiko
melewati batas, dan bila batas terlewati Convex mengembalikan error (tidak
menagih).

Backup (free plan tidak punya backup otomatis):
- Rutin manual/mingguan: `npx convex export --path backups/convex-YYYY-MM-DD.zip`.
- Rekomendasi: npm script `backup:convex` + penjadwalan OS (Task Scheduler) atau
  GitHub Action. **Butuh persetujuan `package.json`.**

## 13. Testing dan verifikasi

- `__tests__/onboarding-math.test.ts` diarahkan ke `convex/lib/money.ts`; semua
  kasus lama dipertahankan (tolak float, ceil BigInt, interval 1–12, ekuivalen
  pekan/bulan/tahun).
- `__tests__/mock-store.test.ts` (±40 test) tidak bisa dipertahankan apa adanya
  karena menguji store React. Semantiknya dipindah ke helper murni di
  `convex/lib/budgetRules.ts` (toggle tumpuk, duplikat + sortKey, remove no-op,
  rename tanpa trim) dan diuji ulang sebagai
  `__tests__/budget-rules.test.ts` dengan perilaku yang sama. Yang murni menguji
  binding React/`useSyncExternalStore` dihapus.
- Test baru `__tests__/household-rules.test.ts` untuk aturan murni: owner tidak
  bisa keluar, batas 10 anggota, validasi kode undangan.
- `package.json` `scripts.test` harus menyebut file-file baru dan membuang yang
  dihapus. **Human checkpoint bersama dependency `convex`.**
- `npm run verify` harus tetap hijau: `check:design`, `node --test`, `tsc --noEmit`.
- Integrasi Convex (`convex-test`) **ditunda** karena butuh dependency baru
  (human checkpoint). Penggantinya: checklist manual di bawah.
- Checklist manual: buat rumah tangga; gabung dari akun Clerk kedua; kedua akun
  melihat angka yang sama dan berubah real-time; onboarding memblokir Uang Bebas
  negatif; akun non-anggota ditolak; reload di tengah onboarding melanjutkan
  draft; rotate kode membuat kode lama gagal; buka `/household` dari beranda.

## 14. Risiko yang diterima

| Risiko | Mitigasi |
|---|---|
| Free plan tanpa backup otomatis | Ekspor rutin (§12) |
| Convex proprietary | Ekspor JSON berkala; skema & logika uang tetap TS yang bisa dipindah |
| Sesi Clerk Hobby terkunci 7 hari | Diterima; login ulang mingguan |
| Edit bersamaan (last write wins) | Diterima untuk 2–6 orang; tidak ada merge otomatis |
| Kode undangan bisa ditebak | 8 karakter ±40 bit; owner bisa rotate |
| Gate terlambat tahu status Convex auth | Gate memakai `useConvexAuth()`, bukan hanya status Clerk |

## 15. Yang diserahkan ke builder

- Nama file persis, urutan commit, dan pembagian langkah implementasi.
- Implementasi detail `sortKey` saat duplikat (geser baris sesudahnya).
- Apakah `households.current` dan `budget.current` digabung bila terasa boros.
- Jadwal ekspor yang paling praktis di mesin pemilik.
- Cara menampilkan loading/error per layar memakai komponen yang sudah ada.

## 16. Keputusan hasil builder check

Ditutup di sini supaya tidak perlu ditebak lagi saat membangun:

1. **Setup Clerk/Convex dilakukan pemilik**, bukan agent (§10.0). Agent menulis
   `convex/auth.config.ts`; tidak menyentuh `.env.local`.
2. **Email anggota opsional.** Hilang dari token bukan kegagalan; daftar anggota
   memakai `displayName`, lalu `"Anggota"`.
3. **Input memakai draft lokal + debounce 400 ms + flush saat blur/pindah
   langkah**, dengan pratinjau dari modul uang yang sama. Aksi daftar memakai
   optimistic update. Server tetap otoritatif (§8.1).
4. **`/household` dijangkau dari ikon `Users` di `AppHeader` beranda**, untuk
   owner dan member. Reset Onboarding pindah ke sana.
5. **Owner tidak bisa keluar dan tidak ada transfer kepemilikan / hapus rumah
   tangga di v1** — dikonfirmasi pemilik (2026-11-17). Owner tetap bisa mengganti
   nama dan kode undangan; anggota biasa bisa keluar.
6. **`addCustomObligation`/`duplicateObligation` mengembalikan promise berisi id**;
   layar `await` sebelum membuka editor.
7. **Test `mock-store` diport, bukan dibuang**: semantiknya pindah ke
   `convex/lib/budgetRules.ts` dan diuji ulang (§13).
8. **Langkah 5 onboarding tidak lagi punya input nama akun**; nama rumah tangga
   diubah dari `/household` lewat `households.rename` (owner).
9. **Matriks izin §11.1 disetujui pemilik (2026-11-17)**, termasuk kode undangan
   terlihat oleh semua anggota dan rotate hanya owner.
```
