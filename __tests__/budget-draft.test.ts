import assert from "node:assert/strict";
import test from "node:test";

import {
  mergeDraftField,
  isStorableCents,
  isOptimisticId,
} from "../src/utils/budgetDraft.ts";
import { MAX_CENTS } from "../convex/lib/money.ts";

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

// Nilai di luar batas penyimpanan tidak boleh masuk draft: pratinjau memakai
// helper yang menegakkan batas dan akan melempar saat render.

test("menerima nilai dalam batas", () => {
  assert.equal(isStorableCents(0), true);
  assert.equal(isStorableCents(150_000), true);
  assert.equal(isStorableCents(MAX_CENTS), true);
});

test("menolak nilai di atas batas", () => {
  assert.equal(isStorableCents(MAX_CENTS + 1), false);
});

test("menolak nominal negatif dan bukan bilangan bulat", () => {
  assert.equal(isStorableCents(-1), false);
  assert.equal(isStorableCents(1.5), false);
  assert.equal(isStorableCents(Number.NaN), false);
  assert.equal(isStorableCents(Number.POSITIVE_INFINITY), false);
});

// Baris optimistic insert belum punya id server; setter draft harus mengabaikan
// id itu supaya tidak mengirim mutation yang pasti ditolak.

test("mengenali id baris optimistis", () => {
  assert.equal(isOptimisticId("optimistic:toggle:listrik"), true);
  assert.equal(isOptimisticId("jd7abc123"), false);
});
