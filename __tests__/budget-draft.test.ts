import assert from "node:assert/strict";
import test from "node:test";

import { mergeDraftField } from "../src/utils/budgetDraft.ts";

// Aturan gabungan draft vs server: nilai pending (draft lokal) selalu
// menang bila ada; kalau tidak, nilai server yang terpakai.

test("nilai pending menang atas nilai server", () => {
  assert.equal(mergeDraftField(100, { value: 200 }), 200);
});

test("pending null: nilai server terpakai", () => {
  assert.equal(mergeDraftField(300, null), 300);
});

test("pending undefined: nilai server terpakai", () => {
  assert.equal(mergeDraftField(300, undefined), 300);
});

test("bekerja untuk tipe selain angka (label string)", () => {
  assert.equal(
    mergeDraftField("Listrik", { value: "Listrik PLN" }),
    "Listrik PLN",
  );
  assert.equal(mergeDraftField("Listrik", null), "Listrik");
});
