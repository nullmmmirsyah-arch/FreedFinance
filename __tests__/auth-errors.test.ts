import assert from "node:assert/strict";
import test from "node:test";

import {
  describeAuthError,
  getClerkErrorCode,
  isNewExternalAccount,
} from "../src/utils/authErrors.ts";

test("reads the first Clerk error code", () => {
  assert.equal(
    getClerkErrorCode({ errors: [{ code: "form_password_incorrect" }] }),
    "form_password_incorrect",
  );
});

test("returns null for shapes that are not Clerk errors", () => {
  assert.equal(getClerkErrorCode(null), null);
  assert.equal(getClerkErrorCode("boom"), null);
  assert.equal(getClerkErrorCode({ errors: [] }), null);
  assert.equal(getClerkErrorCode({ errors: [{ code: 42 }] }), null);
});

test("explains a wrong password", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "form_password_incorrect" }] }),
    "Password salah. Coba lagi.",
  );
});

test("explains an unknown email", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "form_identifier_not_found" }] }),
    "Email belum terdaftar. Daftar dulu, ya.",
  );
});

test("explains a short password", () => {
  assert.equal(
    describeAuthError({
      errors: [{ code: "form_password_length_too_short" }],
    }),
    "Password minimal 8 karakter.",
  );
});

test("explains a leaked password", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "form_password_pwned" }] }),
    "Password ini pernah bocor di internet. Pakai password lain.",
  );
});

test("explains an invalid email", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "form_email_address_invalid" }] }),
    "Format email tidak valid.",
  );
});

test("explains an existing account", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "form_identifier_exists" }] }),
    "Email ini sudah terdaftar. Masuk saja.",
  );
});

test("explains a wrong verification code", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "form_code_incorrect" }] }),
    "Kode verifikasi salah.",
  );
});

test("explains an expired code", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "verification_expired" }] }),
    "Kode sudah kedaluwarsa. Kirim ulang kode baru.",
  );
});

test("explains rate limiting", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "too_many_requests" }] }),
    "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.",
  );
});

test("explains a strategy the instance has not enabled", () => {
  const expected = "Metode masuk ini belum aktif. Pakai metode lain dulu.";

  assert.equal(
    describeAuthError({ errors: [{ code: "strategy_not_allowed" }] }),
    expected,
  );
  assert.equal(
    describeAuthError({ errors: [{ code: "strategy_not_supported" }] }),
    expected,
  );
});

test("explains a password that is too weak", () => {
  assert.equal(
    describeAuthError({
      errors: [{ code: "form_password_not_strong_enough" }],
    }),
    "Password terlalu lemah. Gunakan kombinasi yang lebih kuat.",
  );
});

test("recognises a Google account that has no user yet", () => {
  // Clerk answers 404 `external_account_not_found` for the transfer flow, so the
  // callback payload can arrive either as a bare reason or as a Clerk error.
  assert.equal(
    isNewExternalAccount({ reason: "external_account_not_found" }),
    true,
  );
  assert.equal(
    isNewExternalAccount({
      errors: [{ code: "external_account_not_found" }],
    }),
    true,
  );
});

test("does not mistake other failures for a new Google account", () => {
  assert.equal(isNewExternalAccount(undefined), false);
  assert.equal(isNewExternalAccount("external_account_not_found"), false);
  assert.equal(
    isNewExternalAccount({ errors: [{ code: "form_password_incorrect" }] }),
    false,
  );
  assert.equal(isNewExternalAccount({ reason: "oauth_failure" }), false);
});

test("falls back for unknown or malformed errors", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "something_new" }] }),
    "Terjadi kesalahan. Coba lagi.",
  );
  assert.equal(describeAuthError(undefined), "Terjadi kesalahan. Coba lagi.");
});
