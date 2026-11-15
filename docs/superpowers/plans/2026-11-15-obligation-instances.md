# Kewajiban Multi-Instance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Satu preset kewajiban bisa dipakai lebih dari sekali, dan pengguna bisa menambah pos kustom di luar 8 preset.

**Architecture:** Identitas baris dipisahkan dari identitas preset (`id` instance unik + `presetId`), sehingga dua "Cicilan" bisa hidup berdampingan. Chip tetap toggle (menambah baris pertama, menghapus baris terakhir), duplikat dilakukan lewat tombol di dalam editor baris, dan nama hasil duplikat disalin apa adanya tanpa penomoran.

**Tech Stack:** Expo SDK 58, React 19, expo-router, NativeWind v5, TypeScript strict, `node --test`, `lucide-react-native`.

**Spec:** `docs/superpowers/specs/2026-11-15-obligation-instances-design.md`

## Global Constraints

- Semua nominal adalah **integer sen**; `assertCents` menolak float; nominal kewajiban tidak boleh negatif.
- Tanpa token warna/spasi/font baru, tanpa komponen baru di luar `src/components/ui`, tanpa library ikon baru.
- Tanpa hex literal, arbitrary color class, `StyleSheet.create`, `font-bold`/`font-semibold` untuk teks Nunito.
- Setiap nominal yang tampil memakai `formatIDR`/`formatIDRCompact` dan `tabular`.
- `npm run verify` (design guard + `node --test` + `tsc --noEmit`) wajib hijau sebelum menyatakan tugas selesai.
- Perubahan `convex/schema.ts`, `app.json`, `.env`, dan `package.json` tidak termasuk lingkup.

## Review Focus

1. **Menghapus atau mengganti nama satu baris tidak boleh menyentuh kembarannya** → test "removeObligation deletes only the given row" dan "renameObligation only touches one instance" di Task 1.
2. **Toggle chip tidak boleh menghapus seluruh baris preset sekaligus** → test "toggling a duplicated preset removes only the last row" di Task 1.
3. **Dua baris dengan nominal yang sama tetap dihitung dua kali** di total kewajiban dan Uang Bebas → test "duplicated rows both count toward free spending" di Task 1.
4. **Baris kustom yang masih kosong** (label `""`, nominal 0) tidak boleh membuat perhitungan gagal atau label teknis muncul → test "addCustomObligation creates an unnamed zero row" di Task 1; UI wajib menampilkan fallback "Kewajiban".
5. **Ikon baris tidak boleh hilang** setelah `presetId` dipisahkan, termasuk untuk baris kustom (`presetId: null`) → `presetIcon` menerima `null` dan jatuh ke `ReceiptText` (Task 1). Tidak ada test otomatis untuk ini karena `lucide-react-native` tidak bisa dijalankan di `node --test`; dijaga oleh `tsc` + `expo export` di Task 4.

---

### Task 1: Model instance + store + ikon tahan `null`

**Files:**
- Modify: `src/mocks/types.ts`
- Modify: `src/mocks/MockConvexStore.ts`
- Modify: `src/mocks/MockConvexProvider.tsx`
- Modify: `src/components/ui/presetIcons.ts`
- Modify: `src/app/onboarding.tsx` (hanya panggilan `presetIcon` + hapus baris)
- Modify: `src/app/home.tsx` (hanya panggilan `presetIcon`)
- Test: `__tests__/mock-store.test.ts`

**Interfaces:**
- Produces:
  - `type Obligation = { id: string; presetId: string | null; label: string; amountCents: Cents }`
  - `type ObligationPreset = { id: string; label: string; amountCents: Cents }`
  - `toggleObligation(preset: ObligationPreset): void`
  - `duplicateObligation(id: string): string | null`
  - `addCustomObligation(): string`
  - `removeObligation(id: string): void`
  - `presetIcon(id: string | null): LucideIcon`
- Consumes: `calculateFreeSpending`, `sumObligations`, `OBLIGATION_PRESETS` (tidak berubah).

- [x] **Step 1: Tulis test yang gagal**

Tambahkan ke `__tests__/mock-store.test.ts` (di atas, tambahkan
`const cicilan = OBLIGATION_PRESETS[5];`):

```ts
test("adding the same preset twice keeps two rows with unique ids", () => {
  store.toggleObligation(cicilan);
  store.toggleObligation(cicilan);
  const rows = store.getSnapshot().draft.obligations;
  assert.equal(rows.length, 2);
  assert.equal(rows[0].label, "Cicilan");
  assert.equal(rows[1].label, "Cicilan");
  assert.notEqual(rows[0].id, rows[1].id);
  assert.deepEqual(
    rows.map((row) => row.presetId),
    ["cicilan", "cicilan"],
  );
});

test("toggling a duplicated preset removes only the last row", () => {
  store.toggleObligation(cicilan);
  const firstId = store.getSnapshot().draft.obligations[0].id;
  store.setObligationAmount(firstId, 99_900);
  store.toggleObligation(cicilan);
  store.toggleObligation(cicilan);
  const rows = store.getSnapshot().draft.obligations;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, firstId);
  assert.equal(rows[0].amountCents, 99_900);
});

test("removeObligation deletes only the given row", () => {
  store.toggleObligation(cicilan);
  store.toggleObligation(cicilan);
  const [first, second] = store.getSnapshot().draft.obligations;
  store.removeObligation(first.id);
  const rows = store.getSnapshot().draft.obligations;
  assert.deepEqual(
    rows.map((row) => row.id),
    [second.id],
  );
});

test("duplicateObligation copies label and amount right after the source", () => {
  store.toggleObligation(listrik);
  store.toggleObligation(internet);
  const [listrikRow, internetRow] = store.getSnapshot().draft.obligations;
  store.renameObligation(listrikRow.id, "Listrik Rumah");
  const newId = store.duplicateObligation(listrikRow.id);
  const rows = store.getSnapshot().draft.obligations;
  assert.equal(rows.length, 3);
  assert.equal(rows[1].id, newId);
  assert.equal(rows[1].label, "Listrik Rumah");
  assert.equal(rows[1].amountCents, listrik.amountCents);
  assert.equal(rows[1].presetId, "listrik");
  assert.equal(rows[2].id, internetRow.id);
});

test("duplicateObligation returns null for an unknown id", () => {
  let calls = 0;
  store.subscribe(() => {
    calls += 1;
  });
  assert.equal(store.duplicateObligation("missing"), null);
  assert.equal(calls, 0);
});

test("addCustomObligation creates an unnamed zero row", () => {
  const id = store.addCustomObligation();
  const [row] = store.getSnapshot().draft.obligations;
  assert.equal(row.id, id);
  assert.equal(row.presetId, null);
  assert.equal(row.label, "");
  assert.equal(row.amountCents, 0);
});

test("duplicated rows both count toward free spending", () => {
  store.setIncome(100_000_000);
  store.toggleObligation(cicilan);
  store.toggleObligation(cicilan);
  assert.equal(calculateFreeSpending(store.getSnapshot().draft), -140_000_000);
});

test("renameObligation only touches one instance", () => {
  store.toggleObligation(cicilan);
  store.toggleObligation(cicilan);
  const [first, second] = store.getSnapshot().draft.obligations;
  store.renameObligation(first.id, "Cicilan Motor");
  const rows = store.getSnapshot().draft.obligations;
  assert.equal(rows[0].label, "Cicilan Motor");
  assert.equal(rows[1].label, "Cicilan");
  assert.equal(rows[1].id, second.id);
});
```

Sesuaikan dua test lama yang memakai `deepEqual` terhadap objek preset:
- `"toggling a preset adds then removes it"` → cek `rows.length`, `rows[0].label === "Listrik"`, `rows[0].presetId === "listrik"`, bukan `deepEqual(rows, [listrik])`.
- `renameObligation`/`setObligationAmount`/`"re-adding a preset restores its defaults"` → ambil id instance dari snapshot (`const id = store.getSnapshot().draft.obligations[0].id`) sebelum memanggil aksi, jangan memakai `listrik.id`.

- [x] **Step 2: Jalankan test untuk memastikan gagal**

Run: `node --test __tests__/mock-store.test.ts`
Expected: FAIL — `store.duplicateObligation is not a function` (dan test toggle dobel gagal karena baris kedua tidak pernah dibuat).

- [x] **Step 3: Implementasi model dan store**

`src/mocks/types.ts`: pecah tipe seperti pada Interfaces di atas
(`Obligation` mendapat `presetId: string | null`, `ObligationPreset` berdiri
sendiri tanpa `id` instance).

`src/mocks/MockConvexStore.ts`: tambahkan helper `nextObligationId()` berbasis
`sequence` yang sudah ada (`obl_${++sequence}`), lalu:
- `toggleObligation(preset)`: cari indeks terakhir baris dengan
  `presetId === preset.id`; kalau tidak ada, tambahkan
  `{ id: nextObligationId(), presetId: preset.id, label: preset.label, amountCents: preset.amountCents }`
  di akhir; kalau ada, hapus tepat baris pada indeks itu.
- `duplicateObligation(id)`: cari indeks baris; kalau tidak ada kembalikan
  `null` tanpa `setState`; kalau ada sisipkan salinan
  `{ ...baris, id: nextObligationId() }` pada `index + 1` dan kembalikan id baru.
- `addCustomObligation()`: tambahkan
  `{ id: nextObligationId(), presetId: null, label: "", amountCents: 0 }`,
  kembalikan id.
- `removeObligation(id)`: filter; kalau id tidak ditemukan jangan `setState`.
- `renameObligation`/`setObligationAmount`: tetap, sudah berbasis `id` instance.

`src/mocks/MockConvexProvider.tsx`: tambahkan tiga aksi baru ke `MockActions`
dan ke objek `useMemo`.

`src/components/ui/presetIcons.ts`: ubah `presetIcon` menjadi
`(id: string | null) => LucideIcon` dengan fallback `ReceiptText`.

`src/app/onboarding.tsx`: `presetIcon(obligation.id)` → `presetIcon(obligation.presetId)`;
handler hapus menjadi `actions.removeObligation(obligation.id)`;
bandingkan chip dengan `obligation.presetId === preset.id`.
`src/app/home.tsx`: `presetIcon(obligation.id)` → `presetIcon(obligation.presetId)`.

- [x] **Step 4: Jalankan test + type check**

Run: `node --test __tests__/mock-store.test.ts` → semua PASS.
Run: `npx tsc --noEmit` → bersih.

- [x] **Step 5: Commit**

```bash
git add src/mocks src/components/ui/presetIcons.ts src/app/onboarding.tsx src/app/home.tsx __tests__/mock-store.test.ts
git commit -m "feat(mocks): give obligations unique instance ids"
```

---

### Task 2: `Chip` menampilkan jumlah pilihan

**Files:**
- Modify: `src/components/ui/Chip.tsx`
- Modify: `src/app/styleguide.tsx`
- Modify: `DESIGN.md` (tabel komponen §7)

**Interfaces:**
- Produces: `Chip` menerima `count?: number`; menampilkan `×N` (tabular, warna teks chip) hanya saat `count > 1`. Default tanpa `count` tidak berubah.
- Consumes: `Chip` yang sudah ada (`icon`, `meta`, `showCheck`).

- [x] **Step 1: Implementasi `count` di `Chip`**

Tambahkan prop opsional `count?: number` pada `ChipProps` dan render setelah
`meta`: `<Text className={`${textClasses} tabular-nums text-xs`}>×{count}</Text>`
hanya bila `count !== undefined && count > 1`.

- [x] **Step 2: Tampilkan di style guide**

Di `src/app/styleguide.tsx` seksi chips, tambahkan satu contoh:
`<Chip tone="subtle" icon={Zap} meta="Rp 300rb" count={3} selected>Listrik</Chip>`.

- [x] **Step 3: Perbarui dokumentasi komponen**

Di tabel `DESIGN.md` §7 baris `Chip`, tambahkan `count?` ke daftar prop dan
contoh `count={3}`.

- [x] **Step 4: Verifikasi**

Run: `npm run check:design` → "Design check passed."
Run: `npx tsc --noEmit` → bersih.

- [x] **Step 5: Commit**

```bash
git add src/components/ui/Chip.tsx src/app/styleguide.tsx DESIGN.md
git commit -m "feat(ui): show selection count on chips"
```

---

### Task 3: Langkah 3 — chip berjumlah, pos "Lainnya", duplikat di editor

**Files:**
- Modify: `src/app/onboarding.tsx`

**Interfaces:**
- Consumes: `toggleObligation`, `duplicateObligation`, `addCustomObligation`, `removeObligation` (Task 1), `Chip.count` (Task 2).
- Produces: tidak ada API baru.

- [x] **Step 1: Chip menghitung baris per preset**

Ganti blok chip preset menjadi:

```tsx
{OBLIGATION_PRESETS.map((preset) => {
  const count = draft.obligations.filter(
    (obligation) => obligation.presetId === preset.id,
  ).length;
  const Icon = presetIcon(preset.id);

  return (
    <Chip
      key={preset.id}
      tone="subtle"
      selected={count > 0}
      count={count}
      icon={Icon}
      meta={formatIDRCompact(preset.amountCents)}
      showCheck
      onPress={() => actions.toggleObligation(preset)}
    >
      {preset.label}
    </Chip>
  );
})}
```

- [x] **Step 2: Chip "Lainnya"**

Tambahkan tepat setelah chip preset:

```tsx
<Chip
  tone="subtle"
  icon={Plus}
  onPress={() => {
    const id = actions.addCustomObligation();
    setEditingObligationId(id);
  }}
>
  Lainnya
</Chip>
```

Impor `Plus` dari `lucide-react-native`.

- [x] **Step 3: Hint + tombol duplikat di editor**

Ubah hint di atas daftar menjadi "Buka pos untuk mengubah, menduplikat, atau
menghapus." Di dalam editor baris, ganti tombol `Selesai` tunggal menjadi baris
dua tombol:

```tsx
<View className="flex-row gap-2">
  <Button
    variant="secondary"
    size="sm"
    className="flex-1"
    onPress={() => {
      const newId = actions.duplicateObligation(obligation.id);
      if (newId) {
        setEditingObligationId(newId);
      }
    }}
  >
    Duplikat
  </Button>
  <Button
    variant="secondary"
    size="sm"
    className="flex-1"
    onPress={() => {
      Keyboard.dismiss();
      setEditingObligationId(null);
    }}
  >
    Selesai
  </Button>
</View>
```

- [x] **Step 4: Verifikasi perilaku manual di kode**

Pastikan `presetIcon` dipanggil dengan `presetId` (Task 1) dan fallback label
tetap `obligation.label.trim() || "Kewajiban"` sehingga baris kustom kosong
tidak pernah tampil kosong.

- [x] **Step 5: Verifikasi**

Run: `npm run check:design` → "Design check passed."
Run: `npx tsc --noEmit` → bersih.
Run: `npm test` → semua PASS.

- [x] **Step 6: Commit**

```bash
git add src/app/onboarding.tsx
git commit -m "feat(onboarding): duplicate obligations and add custom items"
```

---

### Task 4: Dokumentasi + verifikasi akhir

**Files:**
- Modify: `MEMORY.md`
- Modify: `docs/superpowers/plans/2026-11-15-obligation-instances.md` (centang langkah)

- [x] **Step 1: Catat di `MEMORY.md`**

Tambahkan entri 2026-11-15: `id` instance + `presetId`, aksi store baru
(`duplicateObligation`, `addCustomObligation`, `removeObligation`), semantik chip
toggle bertumpuk, duplikat tanpa penomoran dan disisipkan setelah sumber,
`Chip.count`, `presetIcon(null)` → `ReceiptText`.

- [x] **Step 2: Verifikasi penuh**

Run: `npm run verify` → guard PASS, semua test PASS, `tsc` bersih.
Run: `npx expo export --platform web` → "Exported: dist".

- [x] **Step 3: Commit**

```bash
git add MEMORY.md docs/superpowers/plans/2026-11-15-obligation-instances.md
git commit -m "docs: record obligation instances and store actions"
```
