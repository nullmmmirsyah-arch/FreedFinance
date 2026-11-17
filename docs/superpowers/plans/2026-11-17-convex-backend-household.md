# Convex Backend + Rumah Tangga — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mengganti `src/mocks/**` dengan backend Convex sungguhan: data anggaran per rumah tangga, Uang Bebas dihitung di server, dan anggota keluarga melihat perubahan secara real-time.

**Architecture:** Empat tabel Convex (`households`, `memberships`, `budgets`, `obligations`). Keanggotaan disimpan di Convex (bukan Clerk Organizations); identitas dari Clerk lewat `ctx.auth`. Rumus uang tinggal di modul TS murni `convex/lib/money.ts` yang dipakai server dan UI. Layar membaca `useQuery`, menulis lewat `useMutation` yang dibungkus hook aksi.

**Tech Stack:** Expo SDK 58 / React Native 0.88, Convex (free plan), Clerk (`@clerk/expo` Core 3), NativeWind v5, `node --test`.

**Spec:** `docs/superpowers/specs/2026-11-17-convex-backend-household-design.md`

## Global Constraints

- Uang selalu **integer sen**; tidak pernah float. Batas `|cents| ≤ 1_000_000_000_000`. Gunakan `assertCents` / `assertNonNegativeCents` dari `convex/lib/money.ts`.
- `householdId` **tidak pernah** berasal dari argumen client; selalu dari `membership.householdId`.
- Semua mutation (selain `households.create`/`households.join`) lewat `requireMember`; aksi owner-only lewat `requireOwner` dan gagal dengan `ConvexError({ code: "OWNER_ONLY" })`.
- Query mengembalikan `null` bila identitas belum siap — jangan melempar (panduan Clerk/Convex).
- Maksimum: 40 kewajiban, 10 anggota, label 60 karakter, nama rumah tangga 40 karakter, interval 1–12.
- UI hanya memakai komponen `src/components/ui`; tanpa token warna baru; tanpa `StyleSheet.create`; tanpa hex literal.
- Jangan menyentuh `.env`, `.env.example`, `.env.local`, `app.json`, atau kredensial.
- **Human checkpoint:** `package.json` (dependency `convex`) dan `convex/schema.ts` butuh persetujuan eksplisit sebelum dieksekusi.
- Free plan saja: tidak ada dependency berbayar, tidak ada layanan tambahan.
- Semua teks UI dalam bahasa Indonesia, mengikuti gaya layar yang sudah ada.

## Review Focus

1. **Mengetik nominal cepat** (`4.350.000`) dan nama kewajiban dengan spasi di tengah — field tidak boleh kehilangan karakter, menolak spasi, atau melompatkan kursor. Test: merge draft + flush saat blur/pindah langkah.
2. **Nominal ekstrem** — 0, Rp 10 miliar, dan nilai > batas harus ditolak, bukan diam-diam dibulatkan. Test: `assertCents` batas atas, `monthlyEquivalentCents` tepat 1 sen.
3. **Ritme pembayaran** — 2 pekan, 3 bulan, 1 tahun, serta input `0`/`13`/kosong/desimal harus menghasilkan ekuivalen bulanan yang benar atau ditolak. Test: `monthlyEquivalentCents`, `parseIntervalCount`.
4. **Kode undangan** diketik dengan huruf kecil, spasi, atau tanda hubung — harus dinormalisasi lalu diterima; kode tidak dikenal harus gagal jelas. Test: `normalizeInviteCode`/`isValidInviteCode`.
5. **Batas kapasitas** — anggota ke-11 dan kewajiban ke-41 harus ditolak dengan kode error, bukan crash. Test: `canJoin`, `canAddObligation`.

---

## File Structure

**Backend (baru)**
- `convex/auth.config.ts` — issuer Clerk untuk validasi token.
- `convex/schema.ts` — 4 tabel + index. *(human checkpoint)*
- `convex/lib/money.ts` — rumus uang murni (tanpa Convex/React).
- `convex/lib/presets.ts` — daftar preset kanonik.
- `convex/lib/budgetRules.ts` — keputusan murni: toggle, urutan, validasi.
- `convex/lib/householdRules.ts` — keputusan murni: kode undangan, role, batas anggota.
- `convex/lib/access.ts` — helper `ctx` (identitas, membership, owner).
- `convex/households.ts` — query/mutation rumah tangga.
- `convex/budget.ts` — query anggaran reaktif.
- `convex/onboarding.ts` — mutation pengeditan anggaran.

**Client (baru)**
- `src/providers/ConvexClientProvider.tsx` — `ConvexProviderWithClerk`.
- `src/hooks/useHousehold.ts`, `useBudget.ts`, `useBudgetActions.ts`, `useBudgetDraft.ts`.
- `src/utils/intervalInput.ts` — parsing input ritme (dipindah dari mocks).
- `src/utils/budgetDraft.ts` — merge draft murni (diuji).
- `src/app/household.tsx` — layar rumah tangga.

**Client (diubah)**
- `src/app/_layout.tsx`, `src/app/index.tsx`, `src/app/onboarding.tsx`, `src/app/home.tsx`.
- `src/mocks/onboardingMath.ts`, `src/mocks/onboardingPresets.ts` → re-export sementara.

**Dihapus di task terakhir**
- `src/mocks/**` (kecuali tidak ada), `__tests__/mock-store.test.ts`, entri `scripts.test` terkait.

**Test**
- `__tests__/onboarding-math.test.ts` (arah import baru), `__tests__/budget-rules.test.ts`, `__tests__/household-rules.test.ts`, `__tests__/budget-draft.test.ts`, `__tests__/interval-input.test.ts`.

---

### Task 0: Preflight deployment (tanpa kode)

**Files:** tidak ada.

**Interfaces:**
- Produces: deployment Convex aktif dengan `CLERK_FRONTEND_API_URL`, `EXPO_PUBLIC_CONVEX_URL`, dan `CONVEX_DEPLOYMENT` yang bisa dipakai task berikutnya.

- [ ] **Step 1: Pastikan `.env.local` punya dua baris ini**

```
CONVEX_DEPLOYMENT=dev:first-fennec-46
EXPO_PUBLIC_CONVEX_URL=https://first-fennec-46.ap-southeast-2.convex.cloud
```

- [ ] **Step 2: Pastikan env deployment berisi issuer Clerk**

Run: `npx convex env list` (atau cek lewat MCP `convex.status` + `convex.envList`)
Expected: ada `CLERK_FRONTEND_API_URL` = `https://regular-shrimp-387.clerk.accounts.dev`

- [ ] **Step 3: Pastikan JWT template Clerk `convex` punya klaim `aud: "convex"`**

Manual di dashboard Clerk → Sessions → Claims. Tanpa ini token ditolak Convex.

- [ ] **Step 4: Berhenti bila salah satu belum ada**

Jangan lanjut ke Task 3 sebelum ketiganya beres; tidak ada jalan memakai deployment tanpa login pemilik.

---

### Task 1: Modul uang murni + parsing interval

**Files:**
- Create: `convex/lib/money.ts`
- Create: `src/utils/intervalInput.ts`
- Modify: `src/mocks/onboardingMath.ts` (jadi re-export)
- Test: `__tests__/onboarding-math.test.ts` (import baru), `__tests__/interval-input.test.ts`

**Interfaces:**
- Produces:
  - `assertCents(cents: number): void` (integer, `|cents| ≤ MAX_CENTS`)
  - `assertNonNegativeCents(cents: number): void`
  - `assertInterval(unit: ObligationUnit, count: number): void`
  - `monthlyEquivalentCents(rhythm: { amountCents: number; intervalUnit: ObligationUnit; intervalCount: number }): number`
  - `sumObligations(rhythms: Rhythm[]): number`
  - `calculateFreeSpending(input: { incomeCents: number; savingsCents: number; obligations: Rhythm[] }): number`
  - `formatIntervalShort(unit: ObligationUnit, count: number): string`
  - `parseIntervalCount(text: string): number | null`, `sanitizeIntervalInput(text: string): string`
  - `MAX_CENTS = 1_000_000_000_000`, `MIN_INTERVAL_COUNT = 1`, `MAX_INTERVAL_COUNT = 12`

- [ ] **Step 1: Arahkan test uang ke modul baru**

Ubah import di `__tests__/onboarding-math.test.ts` menjadi
`import { ... } from "../convex/lib/money.ts";` dan pindahkan kasus
`sanitizeIntervalInput`/`parseIntervalCount` ke file baru
`__tests__/interval-input.test.ts` dengan import `../src/utils/intervalInput.ts`.

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `node --test __tests__/onboarding-math.test.ts __tests__/interval-input.test.ts`
Expected: FAIL — `Cannot find module .../convex/lib/money.ts`

- [ ] **Step 3: Tulis `convex/lib/money.ts`**

Pindahkan isi `src/mocks/onboardingMath.ts` apa adanya, lalu:
- tambah `export const MAX_CENTS = 1_000_000_000_000;` dan cek `Math.abs(cents) <= MAX_CENTS` di `assertCents`;
- tambah `assertNonNegativeCents` (integer, `0..MAX_CENTS`, pesan
  `"Nominal tidak boleh negatif."`);
- `monthlyEquivalentCents` tetap memakai `BigInt` + pembulatan ke atas (52/12/1);
- tanpa import apa pun.

- [ ] **Step 4: Tulis `src/utils/intervalInput.ts`**

Pindahkan `sanitizeIntervalInput` dan `parseIntervalCount` beserta konstanta
batas dari modul lama. Jangan menduplikasi angka batas: impor
`MIN_INTERVAL_COUNT` dan `MAX_INTERVAL_COUNT` secara relatif dari
`../../convex/lib/money` (modul itu murni, tanpa Convex). Dari `src/utils/`
jalurnya tepat `../../convex/lib/money`. Jangan pakai alias `@/` untuk file ini
supaya `node --test` tetap bisa me-resolve tanpa bundler.

- [ ] **Step 5: Jadikan `src/mocks/onboardingMath.ts` re-export**

```ts
export * from "../../convex/lib/money";
export * from "../utils/intervalInput";
```

Seluruh impor memakai jalur relatif (tanpa alias `@/`) karena file ini juga
dibaca `node --test`. Layar yang sudah ada tetap memakai
`@/mocks/onboardingMath` sampai Task 7–8 pindah ke `../../convex/lib/money`.

- [ ] **Step 6: Jalankan test + typecheck**

Run: `node --test __tests__/onboarding-math.test.ts __tests__/interval-input.test.ts && npx tsc --noEmit`
Expected: PASS; tsc bersih.

- [ ] **Step 7: Commit**

```bash
git add convex/lib/money.ts src/utils/intervalInput.ts src/mocks/onboardingMath.ts __tests__/onboarding-math.test.ts __tests__/interval-input.test.ts
git commit -m "refactor: pindahkan rumus uang ke convex/lib/money"
```

---

### Task 2: Preset kanonik + aturan anggaran murni

**Files:**
- Create: `convex/lib/presets.ts`, `convex/lib/budgetRules.ts`
- Modify: `src/mocks/onboardingPresets.ts` (re-export)
- Test: `__tests__/budget-rules.test.ts`

**Interfaces:**
- Produces:
  - `OBLIGATION_PRESETS: ObligationPreset[]`, `presetById(id: string): ObligationPreset | null`
  - `MAX_OBLIGATIONS = 40`, `MAX_LABEL_LENGTH = 60`
  - `decideToggle(rows: { id: string; presetId: string | null }[], presetId: string): { action: "insert" } | { action: "delete"; id: string }`
  - `nextSortKey(rows: { id: string; sortKey: number }[], afterId?: string): { sortKey: number; shiftIds: string[] }`
  - `canAddObligation(count: number): boolean`
  - `validateLabel(label: string): void` (melempar bila > 60; **tidak** trim)
  - `obligationPayloadFromPreset(preset: ObligationPreset): { presetId; label; amountCents; intervalUnit: "month"; intervalCount: 1 }`

- [ ] **Step 1: Tulis test yang gagal**

`__tests__/budget-rules.test.ts` — kasing yang wajib ada:

```ts
test("toggle menambah baris pertama untuk preset kosong", ...)      // action === "insert"
test("toggle menghapus baris TERAKHIR dari grup preset", ...)        // dua baris cicilan -> hapus yang sortKey terbesar
test("duplikat disisipkan tepat setelah sumber, baris sesudahnya bergeser", ...)
test("baris kustom ditambahkan di akhir", ...)                       // nextSortKey tanpa afterId
test("label dengan spasi di tengah disimpan apa adanya", ...)        // validateLabel("Bayar  Listrik") tidak melempar
test("label 61 karakter ditolak", ...)
test("kewajiban ke-41 ditolak", ...)                                 // canAddObligation(40) === false
test("payload preset selalu bulanan dengan nominal preset", ...)
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `node --test __tests__/budget-rules.test.ts`
Expected: FAIL — module tidak ditemukan.

- [ ] **Step 3: Implementasikan `convex/lib/presets.ts`**

Pindahkan 8 preset dari `src/mocks/onboardingPresets.ts` apa adanya (nominal
dalam sen), plus `presetById`. Ubah file lama menjadi `export * from "../../convex/lib/presets";`.

- [ ] **Step 4: Implementasikan `convex/lib/budgetRules.ts`**

`decideToggle` memilih baris dengan `sortKey` terbesar di antara `presetId`
yang sama untuk dihapus. `nextSortKey(rows, afterId)` mengembalikan
`sortKey` baru = `sortKey` sumber + 1 dan daftar id yang `sortKey`-nya ≥ nilai
itu (untuk di-`+1`). Tanpa `afterId` → `max(sortKey) + 1`.

- [ ] **Step 5: Jalankan test + tsc**

Run: `node --test __tests__/budget-rules.test.ts && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add convex/lib/presets.ts convex/lib/budgetRules.ts src/mocks/onboardingPresets.ts __tests__/budget-rules.test.ts
git commit -m "feat: aturan anggaran murni di convex/lib"
```

---

### Task 3: Dependency Convex, auth config, dan skema

> **STOP — human checkpoint.** Jalankan langkah 1 hanya setelah pemilik menyetujui
> penambahan dependency `convex` dan pembuatan `convex/schema.ts`.

**Files:**
- Modify: `package.json`
- Create: `convex/auth.config.ts`, `convex/schema.ts`

**Interfaces:**
- Produces: `Id<"households">`, `Id<"obligations">`, tabel `households`,
  `memberships`, `budgets`, `obligations` dengan index `by_invite_code`,
  `by_user`, `by_household`.

- [ ] **Step 1: Minta persetujuan, lalu pasang dependency**

Run: `npx expo install convex`
Expected: `package.json` dependencies berisi `convex` (versi terbaru yang kompatibel).

- [ ] **Step 2: Tulis `convex/auth.config.ts`**

```ts
import type { AuthConfig } from "convex/server";

export default {
  providers: [
    {
      domain: process.env.CLERK_FRONTEND_API_URL!,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
```

- [ ] **Step 3: Tulis `convex/schema.ts`**

Empat tabel persis seperti spec §7. Wajib:
- `memberships.by_user` pada `["clerkUserId"]` dan `by_household` pada `["householdId"]`;
- `households.by_invite_code` pada `["inviteCode"]`;
- `budgets.by_household`, `obligations.by_household`;
- `budgets.completedAt: v.union(v.number(), v.null())`;
- `memberships.email: v.optional(v.string())`;
- `obligations.presetId: v.union(v.string(), v.null())`;
- `intervalUnit` union tiga literal, `intervalCount: v.number()`, `sortKey: v.number()`.

- [ ] **Step 4: Push ke deployment**

Run: `npx convex dev --once`
Expected: `convex/_generated/**` muncul, tidak ada error skema.
Bila CLI meminta login, **berhenti** dan minta pemilik menjalankannya.

- [ ] **Step 5: Verifikasi lewat MCP**

`convex.status({ projectDir })` mengenali deployment; `convex.tables(...)`
menampilkan empat tabel.

- [ ] **Step 6: tsc + commit**

Run: `npx tsc --noEmit`
Expected: bersih.

```bash
git add package.json package-lock.json convex/auth.config.ts convex/schema.ts convex/_generated
git commit -m "feat: skema convex dan auth Clerk"
```

---

### Task 4: Keanggotaan rumah tangga (aturan + backend)

**Files:**
- Create: `convex/lib/householdRules.ts`, `convex/lib/access.ts`, `convex/households.ts`
- Test: `__tests__/household-rules.test.ts`

**Interfaces:**
- Produces:
  - `normalizeInviteCode(code: string): string` (trim, buang non-alfabet, uppercase)
  - `isValidInviteCode(code: string): boolean` (8 karakter, alfabet `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`)
  - `INVITE_CODE_LENGTH = 8`, `MAX_MEMBERS = 10`, `MAX_HOUSEHOLD_NAME = 40`
  - `canJoin(memberCount: number): boolean`, `canLeave(role: Role): boolean`, `isOwner(role: Role): boolean`
  - `access.ts`: `getIdentityOrNull(ctx)`, `getMembershipOrNull(ctx)`, `requireMember(ctx)`, `requireOwner(ctx)`, `newInviteCode(): string`, `logicalError(code: string): ConvexError`
  - `households.current` → `null | { household: { id, name, inviteCode, createdAt }, role, members: Array<{ userId, displayName, email: string | null, role }> }`
  - `households.create({ name })` → `Id<"households">` (idempoten)
  - `households.join({ code })` → `Id<"households">`
  - `households.rename({ name })`, `households.rotateInviteCode()`, `households.leave()`

- [ ] **Step 1: Tulis test aturan yang gagal**

```ts
test("kode undangan dinormalisasi dari huruf kecil dan spasi", ...)   // " abcd efgh " -> "ABCDEFGH"
test("kode dengan karakter ambigu atau panjang salah ditolak", ...)   // I, O, 0, 1, 7 karakter
test("anggota ke-11 ditolak", ...)                                   // canJoin(10) === false
test("owner tidak boleh keluar, member boleh", ...)                   // canLeave("owner") === false
test("nama rumah tangga 41 karakter ditolak", ...)
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `node --test __tests__/household-rules.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementasikan `convex/lib/householdRules.ts`**

Fungsi murni di atas; tanpa import Convex.

- [ ] **Step 4: Implementasikan `convex/lib/access.ts`**

`requireMember` mencari `memberships.by_user` dengan
`clerkUserId = identity.subject`; tidak ada → `ConvexError({ code: "NOT_A_MEMBER" })`.
`requireOwner` memanggil `requireMember` lalu menolak role selain owner dengan
`OWNER_ONLY`. `newInviteCode()` memakai `crypto.getRandomValues` (bukan
`Math.random`); bila runtime tidak menyediakan, gagal keras saat build — jangan
diam-diam memakai `Math.random`.

- [ ] **Step 5: Implementasikan `convex/households.ts`**

Aturan wajib:
- `create`: bila membership sudah ada → kembalikan id lamanya. Nama di-trim,
  kosong → `"Keluarga Saya"`. Buat `households` + `memberships(owner)` +
  `budgets` (0/0/`null`) dalam satu mutation. Kode unik dicek lewat
  `by_invite_code`, retry maksimal 5.
- `join`: normalisasi kode, cari `by_invite_code`; tidak ada → `INVALID_CODE`.
  Sudah punya membership → `ALREADY_IN_HOUSEHOLD`. `canJoin` gagal →
  `FULL_HOUSEHOLD`. Simpan `displayName` dari `identity.name`/`nickname`,
  fallback `"Anggota"`; `email` opsional.
- `rename`: owner-only, 1..40 setelah trim.
- `rotateInviteCode`: owner-only, kode baru unik.
- `leave`: member-only; hapus dokumen membership. Owner → `OWNER_ONLY`.
- `current`: null bila belum login/belum anggota; daftar `members` diambil
  `by_household`, urut `joinedAt`.

- [ ] **Step 6: Jalankan test, push, tsc**

Run: `node --test __tests__/household-rules.test.ts && npx convex dev --once && npx tsc --noEmit`
Expected: test PASS, push sukses, tsc bersih.

- [ ] **Step 7: Commit**

```bash
git add convex/lib/householdRules.ts convex/lib/access.ts convex/households.ts __tests__/household-rules.test.ts
git commit -m "feat: backend rumah tangga"
```

---

### Task 5: Query anggaran + mutation onboarding

**Files:**
- Create: `convex/budget.ts`, `convex/onboarding.ts`

**Interfaces:**
- Consumes: `requireMember`, `assertCents`, `assertNonNegativeCents`, `assertInterval`,
  `monthlyEquivalentCents`, `calculateFreeSpending`, `decideToggle`, `nextSortKey`,
  `canAddObligation`, `validateLabel`, `presetById`.
- Produces:
  - `budget.current` → `null | { budget: { incomeCents, savingsCents, completedAt }, obligations: Array<{ id, presetId, label, amountCents, intervalUnit, intervalCount, sortKey, monthlyEquivalentCents }>, freeSpendingCents, monthlyObligationCents }`
  - `onboarding.setIncome({ cents })`, `setSavings({ cents })`, `toggleObligation({ presetId })`, `addCustomObligation()` → `Id<"obligations">`, `duplicateObligation({ id })` → `Id<"obligations"> | null`, `removeObligation({ id })`, `renameObligation({ id, label })`, `setObligationAmount({ id, cents })`, `setObligationInterval({ id, unit, count })`, `complete()`, `reset()`

- [ ] **Step 1: Implementasikan `convex/budget.ts`**

`current`: `getMembershipOrNull` → null bila tak ada. Baca `budgets.by_household`
(satu dokumen) dan `obligations.by_household`, urut `sortKey`. Kembalikan
`monthlyEquivalentCents` per pos dan `freeSpendingCents` =
`calculateFreeSpending(...)`. Tidak menyimpan angka turunan.

- [ ] **Step 2: Implementasikan `convex/onboarding.ts`**

Setiap mutation: `requireMember`, ambil `householdId` dari membership, dan
pastikan dokumen target milik household itu (`ctx.db.get` lalu cek
`doc.householdId`; kalau bukan → `NOT_FOUND`, jangan bocorkan keberadaannya).
`toggleObligation` memakai `presetById` (bukan nominal dari client) dan
`decideToggle`. `duplicateObligation` memakai `nextSortKey(rows, id)` dan
menggeser `sortKey` baris lain. `complete` menghitung ulang Uang Bebas dan
menolak `< 0` dengan `NEGATIVE_FREE_SPENDING`, lalu set `completedAt`
(idempoten). `reset` owner-only: hapus semua `obligations` household, set
income/savings 0 dan `completedAt: null`.

- [ ] **Step 3: Push dan typecheck**

Run: `npx convex dev --once && npx tsc --noEmit`
Expected: sukses; `convex.functionSpec(...)` menampilkan fungsi baru.

- [ ] **Step 4: Commit**

```bash
git add convex/budget.ts convex/onboarding.ts
git commit -m "feat: query anggaran dan mutation onboarding"
```

---

### Task 6: Provider Convex + hook client

**Files:**
- Create: `src/providers/ConvexClientProvider.tsx`, `src/hooks/useHousehold.ts`,
  `src/hooks/useBudget.ts`, `src/hooks/useBudgetActions.ts`,
  `src/hooks/useBudgetDraft.ts`, `src/utils/budgetDraft.ts`
- Modify: `src/app/_layout.tsx`
- Test: `__tests__/budget-draft.test.ts`

**Interfaces:**
- Produces:
  - `useHousehold(): { data: HouseholdView | null | undefined }`
  - `useBudget(): { data: BudgetView | null | undefined }`
  - `useBudgetActions(): { setIncome(cents); setSavings(cents); toggleObligation(presetId); addCustomObligation(): Promise<string>; duplicateObligation(id): Promise<string | null>; removeObligation(id); renameObligation(id, label); setObligationAmount(id, cents); setObligationInterval(id, unit, count); complete(); reset(); error: { code: string; message: string } | null }`
  - `useBudgetDraft(view: BudgetView | null | undefined): { incomeCents; savingsCents; obligations; freeSpendingCents; monthlyObligationCents; setIncome; setSavings; renameObligation; setObligationAmount; setObligationInterval; flush() }`
  - `mergeDraftField<T>(serverValue: T, pending: { value: T } | null): T` di `src/utils/budgetDraft.ts`

- [ ] **Step 1: Tulis test merge draft**

```ts
test("nilai pending menang atas nilai server", ...)      // mergeDraftField(100, { value: 200 }) === 200
test("tanpa pending, perubahan server terpakai", ...)    // mergeDraftField(300, null) === 300
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `node --test __tests__/budget-draft.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementasikan `src/utils/budgetDraft.ts`**

Hanya helper murni di atas.

- [ ] **Step 4: Implementasikan `ConvexClientProvider`**

```tsx
const url = process.env.EXPO_PUBLIC_CONVEX_URL;
if (!url) throw new Error("Missing EXPO_PUBLIC_CONVEX_URL in .env.local");
const client = new ConvexReactClient(url);

<ConvexProviderWithClerk client={client} useAuth={useAuth}>
```

`useAuth` dari `@clerk/expo`. Bungkus di dalam `ClerkProvider` di `_layout.tsx`,
tetap di luar `MockConvexProvider` selama task ini (mock belum boleh hilang).

- [ ] **Step 5: Implementasikan hook baca & aksi**

`useHousehold`/`useBudget` cukup membungkus `useQuery` dan meneruskan
`undefined` saat loading. `useBudgetActions` membungkus `useMutation` dan
menangkap `ConvexError` → `{ code: error.data?.code ?? "UNKNOWN", message }`.
`toggleObligation` dan `removeObligation` memakai `withOptimisticUpdate` pada
`api.budget.current`; `addCustomObligation`/`duplicateObligation` **tidak**
optimistis karena butuh id asli.

- [ ] **Step 6: Implementasikan `useBudgetDraft`**

State lokal: `incomeCents`, `savingsCents`, dan `Map<string, Partial<...>>`
untuk label/nominal/ritme per kewajiban. Setiap setter menulis state lokal lalu
menjadwalkan mutation dengan `setTimeout` 400 ms (satu timer per key, timer
sebelumnya dibatalkan). `flush()` mengirim semua pending segera. `useEffect`
cleanup memanggil `flush()`. Pratinjau dihitung dengan
`calculateFreeSpending` dari `convex/lib/money.ts` atas nilai gabungan.

- [ ] **Step 7: Verifikasi**

Run: `node --test __tests__/budget-draft.test.ts && npx expo export --platform web`
Expected: test PASS; bundle sukses (provider baru terpasang, layar belum berubah).

- [ ] **Step 8: Commit**

```bash
git add src/providers/ConvexClientProvider.tsx src/hooks src/utils/budgetDraft.ts src/app/_layout.tsx __tests__/budget-draft.test.ts
git commit -m "feat: provider Convex dan hook anggaran"
```

---

### Task 7: Migrasi layar onboarding

**Files:**
- Modify: `src/app/onboarding.tsx`

**Interfaces:**
- Consumes: `useBudget`, `useBudgetDraft`, `useBudgetActions`, `useHousehold`.
- Produces: onboarding menulis ke Convex; tidak ada lagi pemakaian `src/mocks` di layar ini.

- [ ] **Step 1: Ganti sumber data**

Hapus `useMockState`/`useMockActions`; pakai:

```ts
const budget = useBudget();
const household = useHousehold();
const draft = useBudgetDraft(budget.data);
const actions = useBudgetActions();
```

Pemetaan yang harus tetap sama: `draft.incomeCents`, `draft.savingsCents`,
`draft.obligations`, `freeSpending`, `obligationsTotal`.

- [ ] **Step 2: Sambungkan input ke draft, bukan langsung ke server**

- `Input variant="amount"` income → `value={draft.incomeCents}`,
  `onValueChange={draft.setIncome}`.
- Chip pemasukan → `draft.setIncome(preset)`.
- `Input variant="amount"` savings dan `Stepper` → `draft.setSavings`.
- Nominal/nama/ritme per baris → `draft.setObligationAmount` /
  `draft.renameObligation` / `draft.setObligationInterval`.
- `goToStep`, `Keyboard.dismiss`, dan tombol `Selesai` memanggil
  `draft.flush()` sebelum pindah.

- [ ] **Step 3: Buat aksi async**

- `Chip` "+ Lainnya": `const id = await actions.addCustomObligation(); setEditingObligationId(id);`
- `Duplikat`: `const id = await actions.duplicateObligation(obligation.id); if (id) setEditingObligationId(id);`
- `toggleObligation`/`removeObligation`: boleh tidak di-await, tapi error tetap
  tampil lewat `actions.error`.
- `handleCreateAccount`: `await actions.complete(); goToStep(6);` dan tidak
  mengirim nama/email.

- [ ] **Step 4: Ubah langkah 5**

Hapus state `accountName` dan `Input` "Nama akun". Ganti kartu "Identitas Akun"
menjadi: nama rumah tangga (`household.data?.household.name ?? "Keluarga Saya"`)
sebagai teks, plus email Clerk; tambahkan caption "Nama rumah tangga bisa
diubah dari halaman Rumah Tangga." Hapus tombol Reset Onboarding di langkah 6.

- [ ] **Step 5: Tangani loading dan error**

Selama `budget.data === undefined` tampilkan `null` (pola gate yang sudah ada).
Bila `actions.error`, tampilkan `StatusBanner tone="warning"` di atas
`StepActions`.

- [ ] **Step 6: Verifikasi**

Run: `npx tsc --noEmit && npx expo export --platform web`
Expected: bersih; bundle sukses.

- [ ] **Step 7: Commit**

```bash
git add src/app/onboarding.tsx
git commit -m "feat: onboarding menulis ke Convex"
```

---

### Task 8: Migrasi beranda + jalan masuk rumah tangga

**Files:**
- Modify: `src/app/home.tsx`

**Interfaces:**
- Consumes: `useBudget`, `useBudgetDraft`, `useHousehold`, `useAuthUser`.

- [ ] **Step 1: Ganti sumber data**

`const { data: budget } = useBudget();` dan `const draft = useBudgetDraft(budget.data);`
Judul memakai `household.data?.household.name ?? "Keluarga Saya"`; email dari
`useAuthUser()`. Semua nominal memakai nilai draft (bukan `useMockState`).

- [ ] **Step 2: Pakai ekuivalen bulanan dari server**

Hapus import `monthlyEquivalentCents`/`sumObligations`; pakai
`draft.monthlyObligationCents` untuk badge total dan
`obligation.monthlyEquivalentCents` untuk baris. `formatIntervalShort` diimpor
langsung dari `../../convex/lib/money` — jalur relatif yang sama dipakai semua
layar, tanpa alias `@/` dan tanpa melewati `src/mocks/**`.

- [ ] **Step 3: Tambah jalan masuk `/household`**

Di baris header, tambahkan `IconButton` (ikon `Users`,
`accessibilityLabel="Rumah tangga"`) di samping `IconTile` avatar, dengan
`onPress={() => router.push("/household")}`. Tidak ada komponen baru.

- [ ] **Step 4: Hapus tombol dev**

Hapus `handleResetOnboarding`, tombol "Reset Onboarding (dev)", dan import
`RotateCcw`. Keluar tetap ada.

- [ ] **Step 5: Verifikasi**

Run: `npx tsc --noEmit && npx expo export --platform web && npm run check:design`
Expected: bersih, bundle sukses, guard design PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app/home.tsx
git commit -m "feat: beranda membaca Convex dan menautkan rumah tangga"
```

---

### Task 9: Layar rumah tangga + gate sesi

**Files:**
- Create: `src/app/household.tsx`
- Modify: `src/app/index.tsx`

**Interfaces:**
- Consumes: `useHousehold`, `useBudget`, `useBudgetActions`, `useConvexAuth`.

- [ ] **Step 1: Tulis layar `household.tsx`**

Struktur:
- `useConvexAuth()`; `!isLoaded` → `null`; `!isAuthenticated` → `Redirect /login`.
- `household.data === undefined` → `null`.
- Belum punya rumah tangga: dua `Card`. (a) "Buat rumah tangga": `Input` nama
  (state lokal, default `"Keluarga Saya"`) + `Button` "Buat". (b) "Gabung":
  `Input` kode (`autoCapitalize="characters"`, `maxLength={8}`) + `Button`
  "Gabung". Error `INVALID_CODE`/`FULL_HOUSEHOLD` tampil di `StatusBanner`.
- Sudah punya: `AppHeader title="Rumah Tangga"` dengan `onBack={() => router.back()}`;
  kartu nama (owner: `Input` + tombol Simpan memakai `households.rename`);
  kartu kode undangan (`AppText variant="display" selectable` + caption "Ketuk
  dan tahan untuk menyalin"; tombol "Ganti kode" hanya owner); daftar anggota
  (nama, email bila ada, `Badge` owner); tombol "Reset Onboarding" hanya owner
  (dua ketukan: label berubah menjadi "Yakin? Ketuk lagi" selama 5 detik);
  tombol "Keluar dari rumah tangga" hanya untuk member.

- [ ] **Step 2: Tulis gate `index.tsx`**

```tsx
const { isLoaded, isAuthenticated } = useConvexAuth();
const household = useQuery(api.households.current);
const budget = useQuery(api.budget.current);
```

Urutan: `!isLoaded || household === undefined` → `null`; `!isAuthenticated` →
`/login`; `household === null` → `/household`; `budget === undefined` → `null`;
`budget?.budget.completedAt == null` → `/onboarding`; selain itu `/home`.

- [ ] **Step 3: Verifikasi**

Run: `npx tsc --noEmit && npx expo export --platform web && npm run check:design`
Expected: bersih; rute `household` ikut ter-bundle.

- [ ] **Step 4: Uji manual inti**

`npx expo start` → login → buat rumah tangga → onboarding → beranda → ikon
Rumah Tangga → salin kode. Login akun Clerk kedua → gabung → kedua akun melihat
angka yang sama dan berubah saat salah satu mengedit.

- [ ] **Step 5: Commit**

```bash
git add src/app/household.tsx src/app/index.tsx
git commit -m "feat: layar rumah tangga dan gate sesi Convex"
```

---

### Task 10: Hapus mock, rapikan test & dokumentasi

**Files:**
- Delete: `src/mocks/**`, `__tests__/mock-store.test.ts`
- Modify: `package.json` (`scripts.test`), `src/app/_layout.tsx`, `MEMORY.md`, `DESIGN.md` bila tabel komponen berubah (tidak ada komponen baru)

> **STOP:** perubahan `scripts.test` di `package.json` = human checkpoint. Minta
> persetujuan sebelum menjalankan langkah 1.

- [ ] **Step 1: Hapus import mock terakhir**

`_layout.tsx` tidak lagi memakai `MockConvexProvider`; `rg "mocks" src/ __tests__/`
harus kosong. Ganti sisa import `@/mocks/onboardingMath`/`@/mocks/onboardingPresets`
dengan `../../convex/lib/money` dan `../../convex/lib/presets` (atau re-export
tipis di `src/utils/` bila lebih rapi — pilih satu, jangan dua).

- [ ] **Step 2: Hapus folder dan test lama**

Run: `Remove-Item -Recurse -Force src/mocks; Remove-Item __tests__/mock-store.test.ts`
Expected: `rg "mocks" src/ __tests__/ scripts/` kosong.

- [ ] **Step 3: Perbarui `scripts.test`**

Daftar: `currency`, `onboarding-math`, `interval-input`, `budget-rules`,
`household-rules`, `budget-draft`, `auth-errors`, `check-design`, `dark-mode`.

- [ ] **Step 4: Jalankan verifikasi penuh**

Run: `npm run verify`
Expected: guard design PASS, semua test PASS, `tsc --noEmit` bersih.

- [ ] **Step 5: Ekspor data pertama (backup)**

Run: `npx convex export --path backups/convex-2026-11-17.zip`
Expected: file zip berisi JSON tiap tabel. Simpan di luar folder proyek.

- [ ] **Step 6: Catat di `MEMORY.md`**

Ringkas: tabel baru, fungsi baru, keputusan owner-only, cara backup, dan
"masih terbuka" (uji dua akun nyata, production deployment, ekspor terjadwal).

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: hapus mock, perbarui test dan catatan proyek"
```

---

## Manual Verification Checklist (setelah Task 9)

- [ ] Buat rumah tangga, onboarding, beranda menampilkan nama rumah tangga.
- [ ] Reload di tengah onboarding → draft tetap ada, gate kembali ke langkah awal.
- [ ] Uang Bebas negatif memblokir langkah berikutnya dan `complete()`.
- [ ] Mengetik `4.350.000` cepat tidak menghilangkan digit; nama `Bayar  Listrik` menyimpan spasi ganda.
- [ ] Kewajiban 2 pekan menampilkan `≈ Rp X / bln` dari server.
- [ ] Akun kedua gabung → angka sama; edit dari akun A terlihat di B dalam ~1 detik.
- [ ] Akun non-anggota memanggil mutation → gagal (`NOT_A_MEMBER`), tidak ada data bocor.
- [ ] Owner melihat Ganti kode + Reset; member tidak melihat keduanya, tapi melihat kode.
- [ ] Member keluar → gate mengarahkan ke `/household`.
- [ ] Kode undangan lama gagal setelah rotate.
