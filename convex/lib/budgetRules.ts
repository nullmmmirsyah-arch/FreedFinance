import { assertCents, type Cents } from "./money.ts";
import type { ObligationPreset } from "./presets.ts";

// Aturan anggaran murni: tanpa DB, Convex, atau React. Dipakai oleh mutasi
// Convex nantinya dan bisa dijalankan langsung di node --test.

export const MAX_OBLIGATIONS = 40;
export const MAX_LABEL_LENGTH = 60;

export type ToggleRow = {
  id: string;
  presetId: string | null;
  sortKey: number;
};

export type ToggleDecision =
  { action: "insert" } | { action: "delete"; id: string };

/**
 * Keputusan toggle preset: kalau belum ada baris dengan `presetId` itu,
 * sisipkan; kalau sudah ada, hapus baris dengan `sortKey` TERBESAR di
 * antara baris grup preset tersebut (baris terakhir grup secara urutan
 * tampil, bukan posisi array).
 */
export function decideToggle(
  rows: ToggleRow[],
  presetId: string,
): ToggleDecision {
  let victim: ToggleRow | null = null;
  for (const row of rows) {
    if (
      row.presetId === presetId &&
      (victim === null || row.sortKey > victim.sortKey)
    ) {
      victim = row;
    }
  }

  return victim === null
    ? { action: "insert" }
    : { action: "delete", id: victim.id };
}

export type SortKeyRow = {
  id: string;
  sortKey: number;
};

/**
 * Urutan penyisipan. Dengan `afterId`: sortKey baru = sortKey sumber + 1,
 * dan `shiftIds` berisi id baris yang sortKey-nya >= nilai itu (untuk
 * di-+1 supaya tidak bentrok). Tanpa `afterId` (atau `afterId` tidak
 * ditemukan): max(sortKey) + 1, tanpa pergeseran.
 */
export function nextSortKey(
  rows: SortKeyRow[],
  afterId?: string,
): { sortKey: number; shiftIds: string[] } {
  const source =
    afterId === undefined
      ? null
      : (rows.find((row) => row.id === afterId) ?? null);

  if (source === null) {
    const maxSortKey = rows.reduce(
      (max, row) => Math.max(max, row.sortKey),
      -1,
    );
    return { sortKey: maxSortKey + 1, shiftIds: [] };
  }

  const sortKey = source.sortKey + 1;
  const shiftIds = rows
    .filter((row) => row.sortKey >= sortKey)
    .map((row) => row.id);

  return { sortKey, shiftIds };
}

export function canAddObligation(count: number): boolean {
  return count < MAX_OBLIGATIONS;
}

/**
 * Tidak trim: label disimpan apa adanya (termasuk spasi ganda di tengah).
 * Hanya ditolak bila panjangnya melebihi batas.
 */
export function validateLabel(label: string): void {
  if (label.length > MAX_LABEL_LENGTH) {
    throw new RangeError(
      `Label kewajiban maksimal ${MAX_LABEL_LENGTH} karakter.`,
    );
  }
}

export type ObligationPayload = {
  presetId: string;
  label: string;
  amountCents: Cents;
  intervalUnit: "month";
  intervalCount: 1;
};

/**
 * Payload baris kewajiban dari preset: selalu ritme bulanan tunggal dan
 * nominal milik preset itu sendiri — nominal dari klien tidak pernah
 * dipakai di jalur preset.
 */
export function obligationPayloadFromPreset(
  preset: ObligationPreset,
): ObligationPayload {
  assertCents(preset.amountCents);

  return {
    presetId: preset.id,
    label: preset.label,
    amountCents: preset.amountCents,
    intervalUnit: "month",
    intervalCount: 1,
  };
}
