/**
 * Aturan gabungan nilai draft lokal vs server. Murni, tanpa import —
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
