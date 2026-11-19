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

/** Awalan id baris hasil optimistic insert (`useBudgetActions`). */
export const OPTIMISTIC_ID_PREFIX = "optimistic:";

/**
 * Id placeholder untuk baris hasil optimistic toggle preset. Dipakai oleh
 * hook aksi dan oleh pengecekan `isOptimisticId`, jadi keduanya tidak bisa
 * berbeda format.
 */
export function optimisticToggleId(presetId: string): string {
  return `${OPTIMISTIC_ID_PREFIX}toggle:${presetId}`;
}

/**
 * Baris optimistis belum punya id server, jadi mutation apa pun terhadapnya
 * pasti ditolak. Setter draft harus mengabaikan id ini.
 */
export function isOptimisticId(id: string): boolean {
  return id.startsWith(OPTIMISTIC_ID_PREFIX);
}

/**
 * Kapan sebuah keberhasilan boleh menghapus pesan kegagalan.
 *
 * - Key yang sama selalu boleh: retry yang berhasil membuktikan pesannya basi.
 * - `complete` divalidasi atas seluruh anggaran, jadi hanya keberhasilan yang
 *   MENGUBAH TOTAL (pemasukan, tabungan, nominal/interval, toggle, hapus) yang
 *   membuktikan pesan negatif lama sudah tidak berlaku. Mengganti nama
 *   kewajiban tidak mengubah angka, jadi tidak boleh menutupnya.
 * - `add`/`duplicate` bisa gagal karena batas kewajiban; hanya keberhasilan
 *   yang melegakan slot (hapus baris, atau toggle preset yang sedang ada)
 *   membuktikan batas itu sudah longgar.
 *
 * Selain itu pesan harus ditutup pengguna lewat tombol tutup.
 */
export function shouldClearError(
  failedKey: string,
  successKey: string,
): boolean {
  if (failedKey === successKey) return true;
  if (failedKey === "complete") {
    return (
      successKey === "income" ||
      successKey === "savings" ||
      successKey.startsWith("amount:") ||
      successKey.startsWith("interval:") ||
      successKey.startsWith("toggle:") ||
      successKey.startsWith("remove:")
    );
  }
  if (failedKey === "add" || failedKey.startsWith("duplicate:")) {
    return (
      successKey.startsWith("remove:") || successKey.startsWith("toggle:")
    );
  }
  return false;
}
