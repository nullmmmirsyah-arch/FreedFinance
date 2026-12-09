const FALLBACK_MESSAGE = "Terjadi kesalahan. Coba lagi.";

const STRATEGY_NOT_ACTIVE =
  "Metode masuk ini belum aktif. Pakai metode lain dulu.";

const MESSAGES: Record<string, string> = {
  form_identifier_not_found: "Email belum terdaftar. Daftar dulu, ya.",
  form_password_incorrect: "Password salah. Coba lagi.",
  form_password_length_too_short: "Password minimal 8 karakter.",
  form_password_pwned:
    "Password ini pernah bocor di internet. Pakai password lain.",
  form_password_not_strong_enough:
    "Password terlalu lemah. Gunakan kombinasi yang lebih kuat.",
  form_email_address_invalid: "Format email tidak valid.",
  form_identifier_exists: "Email ini sudah terdaftar. Masuk saja.",
  form_code_incorrect: "Kode verifikasi salah.",
  verification_expired: "Kode sudah kedaluwarsa. Kirim ulang kode baru.",
  too_many_requests: "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.",
  strategy_not_allowed: STRATEGY_NOT_ACTIVE,
  strategy_not_supported: STRATEGY_NOT_ACTIVE,
};

/**
 * Reads the first error code from a Clerk API response error.
 *
 * Kept free of `@clerk/*` imports so it stays testable with `node --test`.
 */
export function getClerkErrorCode(error: unknown): string | null {
  if (typeof error !== "object" || error === null) {
    return null;
  }

  const errors = (error as { errors?: unknown }).errors;

  if (!Array.isArray(errors) || errors.length === 0) {
    return null;
  }

  const first = errors[0];

  if (typeof first !== "object" || first === null) {
    return null;
  }

  const code = (first as { code?: unknown }).code;

  return typeof code === "string" ? code : null;
}

const NEW_EXTERNAL_ACCOUNT_CODE = "external_account_not_found";

/**
 * Tells apart "this Google account has no user yet" from a real failure.
 *
 * Clerk documents `external_account_not_found` (404) as the normal answer for
 * transfer flows: the external account exists but no user was created for it
 * yet. Treating it as an error would abort a first-time Google sign-up, so the
 * Google hook uses this to switch to the sign-up transfer instead.
 */
export function isNewExternalAccount(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  const reason = (error as { reason?: unknown }).reason;

  if (reason === NEW_EXTERNAL_ACCOUNT_CODE) {
    return true;
  }

  return getClerkErrorCode(error) === NEW_EXTERNAL_ACCOUNT_CODE;
}

/**
 * Turns a Clerk error into a message a person can act on.
 */
export function describeAuthError(error: unknown): string {
  const code = getClerkErrorCode(error);

  if (!code) {
    return FALLBACK_MESSAGE;
  }

  return MESSAGES[code] ?? FALLBACK_MESSAGE;
}
