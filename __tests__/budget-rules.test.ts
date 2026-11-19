import assert from "node:assert/strict";
import test from "node:test";

import {
  OBLIGATION_PRESETS,
  presetById,
} from "../convex/lib/presets.ts";
import {
  MAX_LABEL_LENGTH,
  MAX_OBLIGATIONS,
  canAddObligation,
  decideToggle,
  nextSortKey,
  obligationPayloadFromPreset,
  validateLabel,
} from "../convex/lib/budgetRules.ts";

const CICILAN_ROWS = [
  { id: "o_cicilan_1", presetId: "cicilan", sortKey: 5 },
  { id: "o_listrik", presetId: "listrik", sortKey: 6 },
  { id: "o_cicilan_2", presetId: "cicilan", sortKey: 2 },
];

const ORDERED_ROWS = [
  { id: "a", sortKey: 0 },
  { id: "b", sortKey: 1 },
  { id: "c", sortKey: 2 },
];

test("toggle menambah baris pertama untuk preset kosong", () => {
  assert.deepEqual(decideToggle([], "listrik"), { action: "insert" });
  assert.deepEqual(decideToggle(CICILAN_ROWS, "listrik"), {
    action: "delete",
    id: "o_listrik",
  });
  assert.deepEqual(
    decideToggle(
      CICILAN_ROWS.filter((row) => row.presetId !== "air"),
      "air",
    ),
    { action: "insert" },
  );
});

test("toggle menghapus baris TERAKHIR dari grup preset", () => {
  // "Terakhir" = sortKey terbesar, bukan posisi array terakhir.
  assert.deepEqual(decideToggle(CICILAN_ROWS, "cicilan"), {
    action: "delete",
    id: "o_cicilan_1",
  });
});

test("duplikat disisipkan tepat setelah sumber, baris sesudahnya bergeser", () => {
  assert.deepEqual(nextSortKey(ORDERED_ROWS, "b"), {
    sortKey: 2,
    shiftIds: ["c"],
  });
});

test("baris kustom ditambahkan di akhir", () => {
  assert.deepEqual(nextSortKey(ORDERED_ROWS), {
    sortKey: 3,
    shiftIds: [],
  });
  assert.deepEqual(nextSortKey([]), { sortKey: 0, shiftIds: [] });
  // afterId yang tidak ada diperlakukan seperti tanpa afterId.
  assert.deepEqual(nextSortKey(ORDERED_ROWS, "tidak-ada"), {
    sortKey: 3,
    shiftIds: [],
  });
});

test("label dengan spasi di tengah disimpan apa adanya", () => {
  assert.doesNotThrow(() => validateLabel("Bayar  Listrik"));
});

test("label 61 karakter ditolak", () => {
  assert.throws(() => validateLabel("a".repeat(61)), RangeError);
  assert.doesNotThrow(() => validateLabel("a".repeat(MAX_LABEL_LENGTH)));
  // Tidak trim: spasi di awal/akhir dihitung dalam panjang.
  assert.throws(() => validateLabel(" ".repeat(61)), RangeError);
  assert.doesNotThrow(() => validateLabel(" x "));
});

test("kewajiban ke-41 ditolak", () => {
  assert.equal(MAX_OBLIGATIONS, 40);
  assert.equal(canAddObligation(0), true);
  assert.equal(canAddObligation(39), true);
  assert.equal(canAddObligation(40), false);
  assert.equal(canAddObligation(41), false);
});

test("payload preset selalu bulanan dengan nominal preset", () => {
  const sewa = presetById("sewa");
  assert.ok(sewa);
  assert.deepEqual(obligationPayloadFromPreset(sewa), {
    presetId: "sewa",
    label: "Sewa / Kos",
    amountCents: 150_000_000,
    intervalUnit: "month",
    intervalCount: 1,
  });

  for (const preset of OBLIGATION_PRESETS) {
    const payload = obligationPayloadFromPreset(preset);
    assert.equal(payload.presetId, preset.id);
    assert.equal(payload.label, preset.label);
    assert.equal(payload.amountCents, preset.amountCents);
    assert.equal(payload.intervalUnit, "month");
    assert.equal(payload.intervalCount, 1);
  }
});

test("preset kanonik bernilai sen integer yang diharapkan", () => {
  assert.deepEqual(OBLIGATION_PRESETS, [
    { id: "listrik", label: "Listrik", amountCents: 30_000_000 },
    { id: "air", label: "Air", amountCents: 15_000_000 },
    { id: "internet", label: "Internet", amountCents: 35_000_000 },
    { id: "sewa", label: "Sewa / Kos", amountCents: 150_000_000 },
    { id: "transport", label: "Transport", amountCents: 60_000_000 },
    { id: "cicilan", label: "Cicilan", amountCents: 120_000_000 },
    { id: "dapur", label: "Belanja Dapur", amountCents: 100_000_000 },
    { id: "pendidikan", label: "Pendidikan", amountCents: 50_000_000 },
  ]);
});

test("presetById mengembalikan null untuk id tak dikenal", () => {
  assert.equal(presetById("listrik")?.id, "listrik");
  assert.equal(presetById("tidak-ada"), null);
});
