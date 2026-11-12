# Kewajiban Editable Inline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** User bisa memilih chip kewajiban lalu mengedit nama dan nominalnya langsung di langkah 3, dengan Uang Bebas ikut berubah real-time.

**Architecture:** Dua aksi store baru (`renameObligation`, `setObligationAmount`) menjadi satu-satunya jalur mutasi; layar hanya merender nilai dari `useMockState()`. Chip tetap toggle; item terpilih dirender sebagai kartu editable tanpa state lokal duplikat.

**Tech Stack:** Expo SDK 58, expo-router, NativeWind v5, React 19, TypeScript strict, `node --test`.

**Spec:** `docs/superpowers/specs/2026-11-12-obligation-inline-edit-design.md`

## Global Constraints

- Nominal selalu integer sen; float dan negatif ditolak `RangeError`.
- Format uang hanya lewat `formatIDR`; semua teks nominal memakai `tabular`.
- UI hanya dari `src/components/ui`; tidak ada primitif baru, hex literal, arbitrary color, `StyleSheet.create`, atau `font-bold`/`font-semibold`.
- `AppText`/`Input`/`IconButton`/`Card` sudah tersedia; ikon dari `lucide-react-native`.
- Nama kosong disimpan apa adanya; fallback "Kewajiban" hanya di tampilan.
- `npm run verify` harus hijau.

## Review Focus

1. **Nominal diedit ke 0** (mis. listrik gratis): Uang Bebas naik, tidak ada crash/NaN. Test di Task 1.
2. **Nama dikosongkan lalu ditinggal**: daftar menampilkan "Kewajiban", store menyimpan string kosong. Test di Task 1 + cek tampilan Task 2.
3. **Float/negatif lewat jalur programatik**: harus `RangeError`, bukan pembulatan. Test di Task 1.
4. **Hapus lalu pilih ulang chip**: item kembali dengan nilai default preset, bukan editan lama. Test di Task 1.
5. **Id tidak dikenal** (mis. item dihapus saat edit berjalan): no-op tanpa emit, tidak crash. Test di Task 1.

---

### Task 1: Store actions for editable obligations

**Files:**
- Modify: `src/mocks/MockConvexStore.ts`
- Modify: `src/mocks/MockConvexProvider.tsx`
- Test: `__tests__/mock-store.test.ts`

**Interfaces:**
- Produces:
  - `renameObligation(id: string, label: string): void`
  - `setObligationAmount(id: string, cents: Cents): void`
  - `MockActions` juga memuat kedua nama di atas (dipassthrough provider).

- [ ] **Step 1: Write the failing tests**

Tambahkan import `calculateFreeSpending` dari `../src/mocks/onboardingMath.ts`, lalu tambahkan test berikut di akhir `__tests__/mock-store.test.ts`:

```ts
test("renameObligation trims the label and keeps the amount", () => {
  store.setIncome(100_000_000);
  store.toggleObligation(listrik);
  store.renameObligation(listrik.id, "  Listrik Rumah  ");
  const [obligation] = store.getSnapshot().draft.obligations;
  assert.equal(obligation.label, "Listrik Rumah");
  assert.equal(obligation.amountCents, listrik.amountCents);
});

test("renameObligation allows an empty label", () => {
  store.toggleObligation(listrik);
  store.renameObligation(listrik.id, "   ");
  assert.equal(store.getSnapshot().draft.obligations[0].label, "");
});

test("setObligationAmount updates the total and free spending", () => {
  store.setIncome(50_000_000);
  store.toggleObligation(listrik);
  store.setObligationAmount(listrik.id, 0);
  assert.equal(store.getSnapshot().draft.obligations[0].amountCents, 0);
  assert.equal(
    calculateFreeSpending(store.getSnapshot().draft),
    50_000_000,
  );
});

test("setObligationAmount rejects float and negative", () => {
  store.toggleObligation(listrik);
  assert.throws(() => store.setObligationAmount(listrik.id, 10.5), RangeError);
  assert.throws(() => store.setObligationAmount(listrik.id, -1), RangeError);
});

test("unknown obligation id is a no-op without notifying", () => {
  let calls = 0;
  store.subscribe(() => {
    calls += 1;
  });
  store.renameObligation("missing", "X");
  store.setObligationAmount("missing", 100);
  assert.equal(calls, 0);
});

test("re-adding a preset restores its defaults", () => {
  store.toggleObligation(listrik);
  store.renameObligation(listrik.id, "Listrik Rumah");
  store.setObligationAmount(listrik.id, 1_000);
  store.toggleObligation(listrik);
  store.toggleObligation(listrik);
  const [obligation] = store.getSnapshot().draft.obligations;
  assert.equal(obligation.label, "Listrik");
  assert.equal(obligation.amountCents, listrik.amountCents);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test __tests__/mock-store.test.ts`
Expected: FAIL — `store.renameObligation is not a function` (atau TS runtime error setara).

- [ ] **Step 3: Implement the store actions**

Di `MockConvexStore.ts`:

- Tambahkan dua metode ke tipe `MockConvexStore`.
- `renameObligation(id, label)`: cari index berdasarkan `id`; bila tidak ada → `return` tanpa emit; selain itu ganti objek dengan `{ ...obligation, label: label.trim() }` dan `setState`.
- `setObligationAmount(id, cents)`: `assertCents(cents)` lalu tolak `cents < 0` dengan `RangeError("Nominal kewajiban tidak boleh negatif.")`; setelah validasi, bila id tidak ada → `return`; selain itu ganti `amountCents` dan `setState`.

Di `MockConvexProvider.tsx`: tambahkan kedua metode ke `MockActions` dan ke objek `useMemo` (passthrough `store.renameObligation`, `store.setObligationAmount`).

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test __tests__/mock-store.test.ts`
Expected: PASS (16 tests).
Run: `npm test`
Expected: PASS seluruh suite.

- [ ] **Step 5: Commit**

```bash
git add src/mocks/MockConvexStore.ts src/mocks/MockConvexProvider.tsx __tests__/mock-store.test.ts
git commit -m "feat(mocks): allow editing obligation name and amount"
```

---

### Task 2: Inline editor in step 3, fallback in home, docs

**Files:**
- Modify: `src/app/onboarding.tsx`
- Modify: `src/app/home.tsx`
- Modify: `src/mocks/README.md`
- Modify: `MEMORY.md`

**Interfaces:**
- Consumes: `useMockActions().renameObligation`, `useMockActions().setObligationAmount` (Task 1), `OBLIGATION_PRESETS`, `Input variant="text"`, `Input variant="amount"`, `IconButton`, ikon `X`.

- [ ] **Step 1: Replace the step-3 selected list in `src/app/onboarding.tsx`**

- Import `X` dari `lucide-react-native` dan `IconButton` dari `@/components/ui`.
- Ganti blok `Card` berisi `SummaryRow` per kewajiban dengan:
  - untuk setiap `obligation` di `draft.obligations`, satu `Card` dengan `View className="gap-3"`;
  - header: `AppText variant="label"` berisi `obligation.label.trim() || "Kewajiban"` + `IconButton icon={X} tone="neutral" size="sm" accessibilityLabel={\`Hapus ${obligation.label}\`} onPress={() => actions.toggleObligation(obligation)}`;
  - `Input` teks `label="Nama kewajiban"` `value={obligation.label}` `onChangeText={(text) => actions.renameObligation(obligation.id, text)}`;
  - `Input variant="amount"` `label="Nominal bulanan"` `value={obligation.amountCents}` `onValueChange={(cents) => actions.setObligationAmount(obligation.id, cents)}`.
- Bila `draft.obligations.length === 0`, tampilkan `AppText variant="caption" tone="muted"` "Belum ada kewajiban dipilih."
- Pertahankan baris total kewajiban (`tabular`) di bawah daftar.
- Jangan menambah state lokal untuk nama/nominal; semua nilai dari store.

- [ ] **Step 2: Apply the name fallback in `src/app/home.tsx`**

Ganti tampilan label kewajiban menjadi `obligation.label.trim() || "Kewajiban"`.

- [ ] **Step 3: Update docs**

- `src/mocks/README.md`: tambahkan dua baris peta swap — `renameObligation` → `api.onboarding.renameObligation`, `setObligationAmount` → `api.onboarding.setObligationAmount`.
- `MEMORY.md`: tambahkan satu paragraf di bawah entri 2026-11-12 bahwa nominal & nama kewajiban kini editable inline (store actions baru + fallback tampilan).

- [ ] **Step 4: Verify**

Run:
- `npx tsc --noEmit` → bersih.
- `npm run check:design` → bersih.
- `npm test` → PASS (53 tests).
- `npx expo export --platform web` → sukses.

Manual (`npx expo start`): pilih chip Listrik → ubah nama ke "Listrik Rumah" dan nominal ke Rp 287.450 → header Uang Bebas berubah; hapus lewat X → item hilang; pilih lagi → kembali ke "Listrik" Rp 300.000.

- [ ] **Step 5: Commit**

```bash
git add src/app/onboarding.tsx src/app/home.tsx src/mocks/README.md MEMORY.md
git commit -m "feat(onboarding): edit selected obligations inline"
```

---

## Self-Review Notes

- **Spec coverage:** chip tetap (Task 2), kartu editable + hapus (Task 2), aksi store + validasi (Task 1), fallback nama (Task 2), real-time header (otomatis dari store), test (Task 1).
- **Konsistensi tipe:** `renameObligation(id, label)` dan `setObligationAmount(id, cents)` dipakai identik di store, provider, dan layar.
- **Review Focus** semuanya punya test di Task 1, kecuali fallback visual yang dicek manual di Task 2.
