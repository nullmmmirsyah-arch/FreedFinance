import { MAX_CENTS } from "../../convex/lib/money.ts";

/**
 * Aturan gabungan nilai draft lokal vs server. Murni, tanpa import React -
 * dipakai oleh `useBudgetDraft` dan bisa dijalankan langsung di node --test.
 *
 * Bila ada pending (draft lokal yang sudah diketik tapi server belum
 * menjawab), pending menang; kalau tidak, nilai server terpakai.
 */
export function mergeDraftField<T>(
  serverValue: T,
  pending: { value: T } | null | undefined,
): T {
  return pending === null || pending === undefined
    ? serverValue
    : pending.value;
}

/**
 * Nilai yang boleh masuk draft. Pratinjau dirender dengan helper yang
 * menegakkan batas penyimpanan (`assertCents`), jadi nilai di luar batas harus
 * ditolak SEBELUM masuk state — kalau tidak, satu ketukan ekstra bisa melempar
 * RangeError saat render dan mematikan layar.
 */
export function isStorableCents(cents: number): boolean {
  return Number.isInteger(cents) && cents >= 0 && cents <= MAX_CENTS;
}
