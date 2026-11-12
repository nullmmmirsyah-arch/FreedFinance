export const MOCK_CREDENTIALS = {
  email: "test@freedfinance.com",
  password: "password123",
} as const;

export type MockSignInResult =
  | { ok: true; email: string }
  | { ok: false; error: string };

const ERROR_MESSAGE = "Email atau password salah.";

export function checkMockCredentials(
  email: string,
  password: string,
): MockSignInResult {
  const normalizedEmail = email.trim().toLowerCase();

  if (
    normalizedEmail !== MOCK_CREDENTIALS.email ||
    password !== MOCK_CREDENTIALS.password
  ) {
    return { ok: false, error: ERROR_MESSAGE };
  }

  return { ok: true, email: normalizedEmail };
}
