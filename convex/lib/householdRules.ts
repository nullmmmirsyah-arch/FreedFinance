// Aturan keanggotaan rumah tangga yang murni: tanpa import Convex supaya bisa
// dijalankan langsung oleh `node --test`.

export const INVITE_CODE_LENGTH = 8;
export const MAX_MEMBERS = 10;
export const MAX_HOUSEHOLD_NAME = 40;

// Alfabet tanpa karakter ambigu: tanpa I, O, 0, dan 1.
export const INVITE_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export type Role = "owner" | "member";

/**
 * Rapikan kode undangan dari input pengguna: buang semua karakter di luar
 * alfabet kode undangan (termasuk spasi, tanda hubung, dan tanda baca), lalu
 * naikkan ke huruf besar. Contoh: " abcd efgh " -> "ABCDEFGH". Digit 2–9
 * dipertahankan supaya kode yang benar tetap bisa dipakai join.
 */
export function normalizeInviteCode(code: string): string {
  const upper = code.toUpperCase();
  let out = "";
  for (const ch of upper) {
    if (INVITE_CODE_ALPHABET.includes(ch)) {
      out += ch;
    }
  }
  return out;
}

/** Kode undangan valid: tepat 8 karakter dari alfabet tanpa ambigu. */
export function isValidInviteCode(code: string): boolean {
  if (code.length !== INVITE_CODE_LENGTH) return false;
  for (const ch of code) {
    if (!INVITE_CODE_ALPHABET.includes(ch)) return false;
  }
  return true;
}

/** Boleh gabung kalau jumlah anggota belum menyentuh batas. */
export function canJoin(memberCount: number): boolean {
  return memberCount < MAX_MEMBERS;
}

/** Owner tidak bisa keluar (harus tetap satu owner); member bebas keluar. */
export function canLeave(role: Role): boolean {
  return role === "member";
}

export function isOwner(role: Role): boolean {
  return role === "owner";
}

/** Nama rumah tangga valid: 1..40 karakter setelah trim. */
export function isValidHouseholdName(name: string): boolean {
  const trimmed = name.trim();
  return trimmed.length >= 1 && trimmed.length <= MAX_HOUSEHOLD_NAME;
}
