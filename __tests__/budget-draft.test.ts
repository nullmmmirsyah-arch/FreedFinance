import assert from "node:assert/strict";
import test from "node:test";

import {
  mergeDraftField,
  isStorableCents,
  isOptimisticId,
  optimisticToggleId,
  shouldClearError,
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
  // Hook aksi dan pengecekan draft memakai format yang sama, dan preset
  // berbeda tidak boleh menghasilkan id yang sama.
  assert.equal(isOptimisticId(optimisticToggleId("listrik")), true);
  assert.notEqual(optimisticToggleId("listrik"), optimisticToggleId("air"));
});

// Aturan kapan pesan kegagalan boleh hilang. Salah di sini berarti banner
// basi yang menempel, atau kegagalan yang hilang diam-diam.

test("retry dengan key yang sama menutup pesan", () => {
  assert.equal(shouldClearError("label:abc", "label:abc"), true);
});

test("kegagalan complete ditutup hanya oleh perubahan total", () => {
  assert.equal(shouldClearError("complete", "income"), true);
  assert.equal(shouldClearError("complete", "savings"), true);
  assert.equal(shouldClearError("complete", "amount:abc"), true);
  assert.equal(shouldClearError("complete", "interval:abc"), true);
  assert.equal(shouldClearError("complete", "toggle:listrik"), true);
  assert.equal(shouldClearError("complete", "remove:abc"), true);
  // Ganti nama tidak mengubah angka, jadi pesan negatif lama tetap relevan.
  assert.equal(shouldClearError("complete", "label:abc"), false);
});

test("batas kewajiban longgar setelah slot dibebaskan", () => {
  assert.equal(shouldClearError("add", "remove:abc"), true);
  assert.equal(shouldClearError("add", "toggle:listrik"), true);
  assert.equal(shouldClearError("add", "label:abc"), false);
  assert.equal(shouldClearError("duplicate:abc", "remove:xyz"), true);
  assert.equal(shouldClearError("duplicate:abc", "income"), false);
});

test("kegagalan field lain tidak menghapus pesan", () => {
  assert.equal(shouldClearError("label:abc", "income"), false);
  assert.equal(shouldClearError("amount:abc", "label:abc"), false);
  assert.equal(shouldClearError("income", "reset"), false);
});
