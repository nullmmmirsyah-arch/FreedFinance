import assert from "node:assert/strict";
import test from "node:test";

import {
  INVITE_CODE_LENGTH,
  MAX_HOUSEHOLD_NAME,
  MAX_MEMBERS,
  canJoin,
  canLeave,
  isOwner,
  isValidHouseholdName,
  isValidInviteCode,
  normalizeInviteCode,
} from "../convex/lib/householdRules.ts";

test("kode undangan dinormalisasi dari huruf kecil dan spasi", () => {
  assert.equal(normalizeInviteCode(" abcd efgh "), "ABCDEFGH");
  assert.equal(normalizeInviteCode("j k l m n p q r"), "JKLMNPQR");
  assert.equal(normalizeInviteCode("\tabcd2345\t"), "ABCD2345");
});

test("kode dengan karakter ambigu atau panjang salah ditolak", () => {
  // I, O, 0, 1 tidak ada di alfabet.
  assert.equal(isValidInviteCode("ABCDIEFG"), false);
  assert.equal(isValidInviteCode("ABCDOEFG"), false);
  assert.equal(isValidInviteCode("ABCD0EFG"), false);
  assert.equal(isValidInviteCode("ABCD1EFG"), false);
  // 7 karakter.
  assert.equal(isValidInviteCode("ABCDEFG"), false);
  // 9 karakter.
  assert.equal(isValidInviteCode("ABCDEFGHJ"), false);
  // Kosong dan non-alfabet.
  assert.equal(isValidInviteCode(""), false);
  assert.equal(isValidInviteCode("ABCD!EFG"), false);
});

test("kode valid panjang 8 diterima", () => {
  assert.equal(isValidInviteCode("ABCDEFGH"), true);
  assert.equal(isValidInviteCode("JKLMNPQR"), true);
  assert.equal(isValidInviteCode("23456789"), true);
  assert.equal(INVITE_CODE_LENGTH, 8);
});

test("anggota ke-11 ditolak, ke-10 boleh", () => {
  assert.equal(MAX_MEMBERS, 10);
  assert.equal(canJoin(9), true);
  assert.equal(canJoin(10), false);
  assert.equal(canJoin(11), false);
});

test("owner tidak boleh keluar, member boleh", () => {
  assert.equal(canLeave("owner"), false);
  assert.equal(canLeave("member"), true);
  assert.equal(isOwner("owner"), true);
  assert.equal(isOwner("member"), false);
});

test("nama rumah tangga 41 karakter ditolak", () => {
  assert.equal(isValidHouseholdName("a".repeat(41)), false);
});

test("nama valid 1 sampai 40 karakter setelah trim", () => {
  assert.equal(MAX_HOUSEHOLD_NAME, 40);
  assert.equal(isValidHouseholdName(""), false);
  assert.equal(isValidHouseholdName("   "), false);
  assert.equal(isValidHouseholdName("Keluarga Saya"), true);
  assert.equal(isValidHouseholdName("a".repeat(40)), true);
  // 40 setelah trim, meskipun mentahnya lebih panjang.
  assert.equal(isValidHouseholdName("  " + "a".repeat(40) + "  "), true);
  assert.equal(isValidHouseholdName("  " + "a".repeat(41) + "  "), false);
});
