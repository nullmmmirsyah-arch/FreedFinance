import {
  MAX_INTERVAL_COUNT,
  MIN_INTERVAL_COUNT,
} from "../../convex/lib/money.ts";

/**
 * Membersihkan isian angka interval tanpa memotong panjangnya.
 * Pemotongan di sini akan mengubah "123" menjadi "12" yang tampak sah,
 * jadi batas panjang diserahkan ke `parseIntervalCount`.
 */
export function sanitizeIntervalInput(text: string): string {
  return text.replace(/\D/g, "");
}

/**
 * Membaca angka interval yang diketik pengguna.
 * `null` berarti isian tidak sah (kosong, 0, > 12, atau bukan bilangan utuh).
 */
export function parseIntervalCount(text: string): number | null {
  const trimmed = text.trim();

  if (!/^\d{1,2}$/.test(trimmed)) {
    return null;
  }

  const count = Number.parseInt(trimmed, 10);

  return count >= MIN_INTERVAL_COUNT && count <= MAX_INTERVAL_COUNT
    ? count
    : null;
}
