# Ritme Pembayaran Kewajiban Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Setiap kewajiban bisa dibayar per 1–12 pekan/bulan/tahun, dan uang bebas bulanan memakai ekuivalen bulanan hasil rata-rata.

**Architecture:** Ritme disimpan di `Obligation` (`intervalUnit`, `intervalCount`) dan `amountCents` menjadi nominal per pembayaran. `monthlyEquivalentCents` mengubahnya ke sen bulanan dengan pembulatan ke atas per pos, lalu `sumObligations` menjumlahkannya; tidak ada yang disimpan sebagai float. UI menambah satu komponen (`PaymentIntervalField`) dan menampilkan nominal per pembayaran berdampingan dengan ekuivalen bulanan.

**Tech Stack:** Expo SDK 58, React Native 0.88, TypeScript strict, NativeWind v5, `node --test` (type stripping, tanpa framework), store mock React-free (`src/mocks`).

**Spec:** `docs/superpowers/specs/2026-11-16-obligation-payment-interval-design.md`

## Global Constraints

- Semua nominal adalah **integer sen**; tidak ada float untuk uang. Format hanya di UI lewat `src/utils/currency.ts`.
- Satuan hanya `week | month | year`; interval integer **1–12**; konvensi setahun: **52 pekan, 12 bulan, 1 tahun**.
- Ekuivalen bulanan dibulatkan **ke atas per pos**, lalu dijumlah — bukan membulatkan total.
- Tidak ada dependency baru, dan **jangan** mengubah `package.json`, `app.json`, `.env`, atau `convex/**`.
- Dilarang: hex literal, arbitrary color class (`bg-[#…]`), `StyleSheet.create`, prop warna mentah, `font-bold`/`font-semibold`/`font-sans` (R3–R5 ditegakkan `npm run check:design`).
- Komponen UI baru hanya di `src/components/ui`, diekspor dari `src/components/ui/index.ts`, dan didaftarkan di `DESIGN.md` §7 + `src/app/styleguide.tsx`.
- Store tetap React-free; setiap nominal divalidasi `assertCents`; aksi untuk id tak dikenal = no-op **tanpa** notify.
- `npm run verify` (guard design + test + `tsc --noEmit`) harus bersih sebelum klaim selesai.

## Review Focus

1. **Interval 0 / 13 / kosong / "1.5"** — field menampilkan error dan nominal bulanan tidak berubah; sistem tidak boleh clamp diam-diam atau membagi nol. → test di Task 2 (`parseIntervalCount`, `setObligationInterval`), verifikasi manual di Task 4.
2. **Kewajiban tahunan Rp 1.200.000** — uang bebas turun Rp 100.000, bukan Rp 1.200.000. → test di Task 1.
3. **Ekuivalen pecahan (Rp 10.000/pekan = 43.333,33)** — hasil tetap integer sen, dibulatkan ke atas, dan jumlah tiap baris sama dengan total. → test di Task 1.
4. **Duplikat lalu ubah ritme salinan** — baris sumber tidak ikut berubah. → test di Task 1 (salinan menyalin ritme) dan Task 2 (update per id).
5. **Baris preset/kustom baru** — default bulanan/1 sehingga angka uang bebas identik dengan sebelum fitur. → test di Task 1.

---

### Task 1: Model ritme + ekuivalen bulanan + default di store

**Files:**
- Modify: `src/mocks/types.ts`
- Modify: `src/mocks/onboardingMath.ts`
- Modify: `src/mocks/MockConvexStore.ts`
- Test: `__tests__/onboarding-math.test.ts`, `__tests__/mock-store.test.ts`

**Interfaces:**
- Consumes: `Cents`, `Obligation`, `calculateFreeSpending` yang sudah ada.
- Produces:
  - `type ObligationUnit = "week" | "month" | "year"`
  - `Obligation.intervalUnit: ObligationUnit`, `Obligation.intervalCount: number`
  - `MIN_INTERVAL_COUNT = 1`, `MAX_INTERVAL_COUNT = 12`
  - `monthlyEquivalentCents(obligation: Obligation): Cents`
  - `formatIntervalShort(unit: ObligationUnit, count: number): string` → `"bln"`, `"3 bln"`, `"pekan"`, `"2 pekan"`, `"tahun"`, `"2 tahun"`
  - `sumObligations` sekarang menjumlah ekuivalen bulanan

- [ ] **Step 1: Tulis test yang gagal**

Di `__tests__/onboarding-math.test.ts`, ubah fixture dan tambahkan import + test:

```ts
import { monthlyEquivalentCents, formatIntervalShort } from "../src/mocks/onboardingMath.ts";

const listrik = {
  id: "listrik",
  presetId: "listrik",
  label: "Listrik",
  amountCents: 30_000_000,
  intervalUnit: "month",
  intervalCount: 1,
} as const;

test("monthly rhythm keeps the nominal as-is", () => {
  assert.equal(monthlyEquivalentCents(listrik), 30_000_000);
});

test("every 3 months spreads one payment over 3 months", () => {
  assert.equal(
    monthlyEquivalentCents({ ...listrik, amountCents: 90_000_000, intervalCount: 3 }),
    30_000_000,
  );
});

test("yearly payment is divided by 12", () => {
  assert.equal(
    monthlyEquivalentCents({ ...listrik, amountCents: 120_000_000, intervalUnit: "year" }),
    10_000_000,
  );
});

test("every 2 years is divided by 24", () => {
  assert.equal(
    monthlyEquivalentCents({
      ...listrik,
      amountCents: 120_000_000,
      intervalUnit: "year",
      intervalCount: 2,
    }),
    5_000_000,
  );
});

test("weekly payment uses 52 weeks per year", () => {
  assert.equal(
    monthlyEquivalentCents({ ...listrik, amountCents: 3_000_000, intervalUnit: "week" }),
    13_000_000,
  );
});

test("every 2 weeks uses 26 payments per year", () => {
  assert.equal(
    monthlyEquivalentCents({
      ...listrik,
      amountCents: 3_000_000,
      intervalUnit: "week",
      intervalCount: 2,
    }),
    6_500_000,
  );
});

test("fractional monthly equivalent rounds up to the cent", () => {
  assert.equal(
    monthlyEquivalentCents({ ...listrik, amountCents: 100, intervalUnit: "week" }),
    434,
  );
});

test("sumObligations adds monthly equivalents per row", () => {
  assert.equal(
    sumObligations([
      listrik,
      { ...listrik, id: "pajak", amountCents: 120_000_000, intervalUnit: "year" },
      { ...listrik, id: "art", amountCents: 3_000_000, intervalUnit: "week" },
    ]),
    53_000_000,
  );
});

test("free spending uses the monthly equivalent", () => {
  assert.equal(
    calculateFreeSpending({
      incomeCents: 50_000_000,
      obligations: [
        { ...listrik, amountCents: 120_000_000, intervalUnit: "year" },
      ],
      savingsCents: 0,
    }),
    40_000_000,
  );
});

test("rejects invalid rhythm", () => {
  assert.throws(() => monthlyEquivalentCents({ ...listrik, intervalCount: 0 }), RangeError);
  assert.throws(() => monthlyEquivalentCents({ ...listrik, intervalCount: 13 }), RangeError);
  assert.throws(() => monthlyEquivalentCents({ ...listrik, intervalCount: 1.5 }), RangeError);
  assert.throws(
    () => monthlyEquivalentCents({ ...listrik, intervalUnit: "day" as never }),
    RangeError,
  );
});

test("formats interval labels", () => {
  assert.equal(formatIntervalShort("month", 1), "bln");
  assert.equal(formatIntervalShort("month", 3), "3 bln");
  assert.equal(formatIntervalShort("week", 2), "2 pekan");
  assert.equal(formatIntervalShort("year", 1), "tahun");
});
```

Di `__tests__/mock-store.test.ts` tambahkan:

```ts
test("preset rows start with a monthly rhythm", () => {
  store.toggleObligation(listrik);
  const [row] = store.getSnapshot().draft.obligations;
  assert.equal(row.intervalUnit, "month");
  assert.equal(row.intervalCount, 1);
});

test("custom rows start with a monthly rhythm", () => {
  store.addCustomObligation();
  const [row] = store.getSnapshot().draft.obligations;
  assert.equal(row.intervalUnit, "month");
  assert.equal(row.intervalCount, 1);
});

```

(Test "duplikat menyalin ritme" butuh `setObligationInterval`, jadi ditulis di Task 2.)

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `node --test __tests__/onboarding-math.test.ts __tests__/mock-store.test.ts`
Expected: FAIL — `monthlyEquivalentCents` bukan fungsi / `formatIntervalShort` tidak diekspor.

- [ ] **Step 3: Implementasi model + math**

`src/mocks/types.ts`:

```ts
export type ObligationUnit = "week" | "month" | "year";

export type Obligation = {
  id: string;
  presetId: string | null;
  label: string;
  amountCents: Cents;          // nominal PER PEMBAYARAN
  intervalUnit: ObligationUnit; // default "month"
  intervalCount: number;        // 1..12
};
```

`src/mocks/onboardingMath.ts`:

- `MIN_INTERVAL_COUNT = 1`, `MAX_INTERVAL_COUNT = 12`, `PAYMENTS_PER_YEAR: Record<ObligationUnit, number> = { week: 52, month: 12, year: 1 }`.
- `assertRhythm(obligation)` internal: `amountCents` integer ≥ 0, `intervalCount` integer di 1–12, `intervalUnit` salah satu dari tiga kunci → selain itu `RangeError`.
- `monthlyEquivalentCents` = `Math.ceil(amountCents * PAYMENTS_PER_YEAR[unit] / (12 * intervalCount))`. Jaga semuanya di integer (pembilang maks ~5.2e13, aman).
- `sumObligations` memanggil `monthlyEquivalentCents` per baris lalu menjumlah.
- `formatIntervalShort`: peta `{ week: "pekan", month: "bln", year: "tahun" }`; `count === 1` → hanya kata, selain itu `"<count> <kata>"`.

`src/mocks/MockConvexStore.ts`: baris baru dari `toggleObligation` dan `addCustomObligation` mendapat `intervalUnit: "month"`, `intervalCount: 1`; `duplicateObligation` menyalin seluruh baris (spread) sehingga ritme ikut tersalin otomatis.

- [ ] **Step 4: Jalankan test untuk memastikan lulus**

Run: `node --test __tests__/onboarding-math.test.ts __tests__/mock-store.test.ts`
Expected: PASS (test lama tetap lulus).

- [ ] **Step 5: Commit**

```bash
git add src/mocks/types.ts src/mocks/onboardingMath.ts src/mocks/MockConvexStore.ts __tests__/onboarding-math.test.ts __tests__/mock-store.test.ts
git commit -m "feat(mocks): add payment rhythm to obligations"
```

---

### Task 2: Aksi `setObligationInterval` + parser interval

**Files:**
- Modify: `src/mocks/onboardingMath.ts`
- Modify: `src/mocks/MockConvexStore.ts`
- Modify: `src/mocks/MockConvexProvider.tsx` (hanya jika tipe aksi diteruskan eksplisit)
- Test: `__tests__/onboarding-math.test.ts`, `__tests__/mock-store.test.ts`

**Interfaces:**
- Consumes: `ObligationUnit`, `MIN_INTERVAL_COUNT`, `MAX_INTERVAL_COUNT`, `monthlyEquivalentCents`.
- Produces:
  - `parseIntervalCount(text: string): number | null` — `null` untuk input tidak valid
  - `MockConvexStore.setObligationInterval(id: string, unit: ObligationUnit, count: number): void`

- [ ] **Step 1: Tulis test yang gagal**

```ts
// __tests__/onboarding-math.test.ts
import { parseIntervalCount } from "../src/mocks/onboardingMath.ts";

test("parses interval input", () => {
  assert.equal(parseIntervalCount("3"), 3);
  assert.equal(parseIntervalCount(" 3 "), 3);
  assert.equal(parseIntervalCount("12"), 12);
  assert.equal(parseIntervalCount(""), null);
  assert.equal(parseIntervalCount("0"), null);
  assert.equal(parseIntervalCount("13"), null);
  assert.equal(parseIntervalCount("1.5"), null);
  assert.equal(parseIntervalCount("abc"), null);
});
```

```ts
// __tests__/mock-store.test.ts
test("setObligationInterval updates one row and free spending", () => {
  store.setIncome(100_000_000);
  store.toggleObligation(listrik);
  const id = store.getSnapshot().draft.obligations[0].id;
  store.setObligationAmount(id, 120_000_000);
  store.setObligationInterval(id, "year", 1);
  const [row] = store.getSnapshot().draft.obligations;
  assert.equal(row.intervalUnit, "year");
  assert.equal(row.intervalCount, 1);
  assert.equal(row.amountCents, 120_000_000);
  assert.equal(calculateFreeSpending(store.getSnapshot().draft), 90_000_000);
});

test("setObligationInterval rejects invalid rhythm and keeps the old value", () => {
  store.toggleObligation(listrik);
  const id = store.getSnapshot().draft.obligations[0].id;
  assert.throws(() => store.setObligationInterval(id, "month", 0), RangeError);
  assert.throws(() => store.setObligationInterval(id, "month", 13), RangeError);
  assert.throws(() => store.setObligationInterval(id, "month", 1.5), RangeError);
  assert.throws(
    () => store.setObligationInterval(id, "day" as never, 1),
    RangeError,
  );
  const [row] = store.getSnapshot().draft.obligations;
  assert.equal(row.intervalCount, 1);
  assert.equal(row.intervalUnit, "month");
});

test("setObligationInterval on an unknown id does not notify", () => {
  let calls = 0;
  store.subscribe(() => {
    calls += 1;
  });
  store.setObligationInterval("missing", "year", 1);
  assert.equal(calls, 0);
});

test("duplicating a row copies its rhythm", () => {
  store.toggleObligation(listrik);
  const sourceId = store.getSnapshot().draft.obligations[0].id;
  store.setObligationInterval(sourceId, "week", 2);
  store.duplicateObligation(sourceId);
  const [, copy] = store.getSnapshot().draft.obligations;
  assert.equal(copy.intervalUnit, "week");
  assert.equal(copy.intervalCount, 2);
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `node --test __tests__/onboarding-math.test.ts __tests__/mock-store.test.ts`
Expected: FAIL — `parseIntervalCount` bukan fungsi / `setObligationInterval` bukan fungsi.

- [ ] **Step 3: Implementasi**

- `parseIntervalCount(text)`: trim, terima hanya `/^\d{1,2}$/`, lalu `Number.parseInt`; kembalikan `null` jika di luar 1–12.
- `setObligationInterval(id, unit, count)`: validasi unit ada di `PAYMENTS_PER_YEAR` dan `count` integer 1–12 → selain itu `RangeError`; id tak dikenal → return tanpa `setState`; selain itu ganti dua field pada baris yang cocok (nominal tidak disentuh).
- `MockConvexProvider`: tambah `setObligationInterval(id: string, unit: ObligationUnit, count: number): void` ke tipe `MockActions` dan ke objek `useMemo` (meneruskan `store.setObligationInterval`).

- [ ] **Step 4: Jalankan test untuk memastikan lulus**

Run: `node --test __tests__/onboarding-math.test.ts __tests__/mock-store.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/mocks/onboardingMath.ts src/mocks/MockConvexStore.ts src/mocks/MockConvexProvider.tsx __tests__/onboarding-math.test.ts __tests__/mock-store.test.ts
git commit -m "feat(mocks): let obligations change payment rhythm"
```

---

### Task 3: Komponen `PaymentIntervalField`

**Files:**
- Create: `src/components/ui/PaymentIntervalField.tsx`
- Modify: `src/components/ui/index.ts`
- Modify: `src/app/styleguide.tsx`
- Modify: `DESIGN.md` (§7 tabel komponen)

**Interfaces:**
- Consumes: `ObligationUnit` (`@/mocks/types.ts`), `parseIntervalCount` + `MAX_INTERVAL_COUNT` (`@/mocks/onboardingMath.ts`), `Input`, `Chip`, `AppText`, `formatIDR`.
- Produces: `PaymentIntervalField` dengan props `{ unit: ObligationUnit; count: number; monthlyEquivalentCents: Cents; onChange: (unit: ObligationUnit, count: number) => void; className?: string }`.

- [ ] **Step 1: Tulis komponen**

Isi yang sudah diputuskan (jangan menambah varian warna/token):

- Label `AppText variant="label"`: **"Ritme pembayaran"**.
- `Input` (varian text, `keyboardType="number-pad"`, `maxLength={2}`) dengan state lokal `text` yang diinisialisasi `String(count)`; `error={parseIntervalCount(text) === null ? "Isi angka 1–12" : undefined}`.
- `onChangeText`: buang non-digit, potong 2 karakter, set state, dan **hanya** panggil `onChange(unit, parsed)` bila `parseIntervalCount` mengembalikan angka.
- Baris `Chip tone="subtle"` untuk tiga satuan berurutan `Pekan`, `Bulan`, `Tahun`; `selected` sesuai `unit`; `onPress` memanggil `onChange(nextUnit, count)`.
- `AppText variant="caption" tone="muted" tabular`: `≈ {formatIDR(monthlyEquivalentCents)} / bulan`.
- Jarak antar elemen `gap-3`; tidak ada `StyleSheet`, tidak ada warna mentah.

- [ ] **Step 2: Daftarkan komponen**

- `src/components/ui/index.ts`: `export * from "./PaymentIntervalField";` (urutan alfabet, setelah `./Input`).
- `DESIGN.md` §7 tabel: baris `| `PaymentIntervalField` | `unit`, `count`, `monthlyEquivalentCents`, `onChange` | `<PaymentIntervalField unit="month" count={1} monthlyEquivalentCents={30_000_000} onChange={setRhythm} />` |`.
- `src/app/styleguide.tsx`: tambah state `const [rhythm, setRhythm] = useState({ unit: "month" as ObligationUnit, count: 1 });` dan section baru setelah `18 · Divider`:

```tsx
<Section title="19 · Ritme kewajiban">
  <PaymentIntervalField
    unit={rhythm.unit}
    count={rhythm.count}
    monthlyEquivalentCents={13_000_000}
    onChange={(unit, count) => setRhythm({ unit, count })}
  />
</Section>
```

- [ ] **Step 3: Verifikasi statis**

Run: `npx tsc --noEmit`
Expected: bersih.

Run: `npm run check:design`
Expected: `PASS` tanpa pelanggaran R1–R5.

- [ ] **Step 4: Commit**

```bash
git add src/components/ui/PaymentIntervalField.tsx src/components/ui/index.ts src/app/styleguide.tsx DESIGN.md
git commit -m "feat(ui): add PaymentIntervalField"
```

---

### Task 4: Sambungkan editor langkah 3

**Files:**
- Modify: `src/app/onboarding.tsx` (bagian langkah 3: baris ~407–621)

**Interfaces:**
- Consumes: `PaymentIntervalField`, `monthlyEquivalentCents`, `formatIntervalShort`, `actions.setObligationInterval`.
- Produces: langkah 3 bisa mengubah ritme per baris dan menampilkan ekuivalen bulanan.

- [ ] **Step 1: Ubah judul + caption + chip**

- Judul: `Pilih kewajiban rutin` (hapus kata "bulanan").
- Caption: `Kewajiban adalah pos wajib. Atur ritme bayarnya — tahunan atau per beberapa bulan otomatis dirata-ratakan ke bulanan.`
- `meta` chip preset: `formatIDRCompact(preset.amountCents) + " /bln"`.

- [ ] **Step 2: Ubah baris ringkas**

- Baris utama: `{formatIDR(obligation.amountCents)} / {formatIntervalShort(obligation.intervalUnit, obligation.intervalCount)}`.
- Baris kedua (`caption`, `tabular`, `tone="muted"`), hanya jika **bukan** `intervalUnit === "month" && intervalCount === 1`: `≈ {formatIDR(monthlyEquivalentCents(obligation))} / bln`.

- [ ] **Step 3: Ubah editor baris**

- `Input variant="amount"` label menjadi `Nominal per pembayaran`.
- Tambah tepat di bawahnya:

```tsx
<PaymentIntervalField
  unit={obligation.intervalUnit}
  count={obligation.intervalCount}
  monthlyEquivalentCents={monthlyEquivalentCents(obligation)}
  onChange={(unit, count) =>
    actions.setObligationInterval(obligation.id, unit, count)
  }
/>
```

- [ ] **Step 4: Ubah kartu total**

- Label total: `Cadangan bulanan`.
- Tambah caption di bawah nilai: `Kewajiban tahunan dan per beberapa bulan sudah dirata-ratakan ke bulanan.` Nilai tetap `formatIDR(obligationsTotal)` (sudah ekuivalen bulanan sejak Task 1).

- [ ] **Step 5: Verifikasi**

Run: `npm run verify`
Expected: guard design PASS, semua test PASS, `tsc --noEmit` bersih.

Run: `npx expo start` lalu buka langkah 3 secara manual dan cek:
- ketik `0`, `13`, kosongkan field → muncul "Isi angka 1–12" dan nilai total tidak berubah;
- ganti satu pos ke `Pekan × 2` dengan nominal Rp 30.000 → total naik Rp 65.000, baris menampilkan `≈ Rp 65.000 / bln`;
- ganti ke `Tahun × 1` nominal Rp 1.200.000 → total naik Rp 100.000.

- [ ] **Step 6: Commit**

```bash
git add src/app/onboarding.tsx
git commit -m "feat(onboarding): edit obligation payment rhythm"
```

---

### Task 5: Ringkasan langkah 5 + home

**Files:**
- Modify: `src/app/onboarding.tsx` (langkah 5: `BudgetRow` "Total Kewajiban", baris "N Kewajiban Bulanan")
- Modify: `src/app/home.tsx` (kartu Kewajiban)

**Interfaces:**
- Consumes: `monthlyEquivalentCents`, `formatIntervalShort` dari `@/mocks/onboardingMath.ts`.
- Produces: semua tampilan total berlabel "cadangan bulanan"; tiap baris menampilkan ritme + ekuivalen.

- [ ] **Step 1: Langkah 5**

- `BudgetRow` label `Total Kewajiban` → `Cadangan Kewajiban`; `detail` → `(${draft.obligations.length} pos, sudah dirata-ratakan)`.
- Baris ringkasan `{draft.obligations.length} Kewajiban Bulanan` → `{draft.obligations.length} Kewajiban`; nilai kanan (sekarang "Terkunci Aman") diganti `formatIDR(obligationsTotal)` dengan `variant="label" tone="primary" tabular`.

- [ ] **Step 2: Home**

- Di bawah judul kartu `Kewajiban`, tambah `AppText variant="caption" tone="muted"`: `Cadangan bulanan — kewajiban tahunan sudah dirata-ratakan.`
- Tiap baris: nominal di kanan menjadi kolom `items-end` berisi:
  - `{formatIDR(obligation.amountCents)} / {formatIntervalShort(...)}` (`variant="label" tabular`);
  - `≈ {formatIDR(monthlyEquivalentCents(obligation))} / bln` (`variant="caption" tone="muted" tabular`), hanya jika bukan bulanan/1.

- [ ] **Step 3: Verifikasi**

Run: `npm run verify`
Expected: bersih.

Run: `npx expo export --platform web`
Expected: bundel sukses tanpa error.

- [ ] **Step 4: Commit**

```bash
git add src/app/onboarding.tsx src/app/home.tsx
git commit -m "feat(onboarding): show monthly reserve for every rhythm"
```

---

### Task 6: Dokumentasi + verifikasi akhir

**Files:**
- Modify: `DESIGN.md` (§7 kontrak uang: konvensi ritme)
- Modify: `MEMORY.md` (entri fitur baru + "Next up")
- Modify: `docs/superpowers/specs/2026-11-16-obligation-payment-interval-design.md` (status → disetujui)

**Interfaces:**
- Consumes: semua task sebelumnya.
- Produces: aturan ritme tertulis, catatan arsitektur diperbarui.

- [ ] **Step 1: `DESIGN.md`**

Di §7 setelah "Kontrak uang", tambah paragraf: `Obligation.amountCents` adalah nominal **per pembayaran**; ritme disimpan di `intervalUnit` (`week`/`month`/`year`) + `intervalCount` (1–12); ekuivalen bulanan memakai konvensi **52 pekan / 12 bulan / 1 tahun** dan dibulatkan **ke atas per pos** lewat `monthlyEquivalentCents`; UI wajib menampilkan nominal per pembayaran dan `≈ … / bln` berdampingan.

- [ ] **Step 2: `MEMORY.md`**

Tambah entri `## 2026-11-16 - Ritme pembayaran kewajiban` berisi: model (`intervalUnit`/`intervalCount`), `monthlyEquivalentCents` + konvensi 52/12/1, `setObligationInterval`, `PaymentIntervalField`, batas 1–12, non-goal (jatuh tempo/harian), dan hasil `npm run verify`. Perbarui "Next up" bila perlu.

- [ ] **Step 3: Verifikasi penuh**

Run: `npm run verify`
Expected: guard design PASS, seluruh test PASS, `tsc --noEmit` bersih.

- [ ] **Step 4: Commit**

```bash
git add DESIGN.md MEMORY.md docs/superpowers/specs/2026-11-16-obligation-payment-interval-design.md
git commit -m "docs: record obligation payment rhythm"
```
