import assert from "node:assert/strict";
import test from "node:test";

import {
  MOCK_CREDENTIALS,
  checkMockCredentials,
} from "../src/mocks/mockAuth.ts";

test("accepts the mock credentials", () => {
  const result = checkMockCredentials(
    MOCK_CREDENTIALS.email,
    MOCK_CREDENTIALS.password,
  );
  assert.deepEqual(result, { ok: true, email: MOCK_CREDENTIALS.email });
});

test("trims and lower-cases the email", () => {
  const result = checkMockCredentials(
    "  Test@FreedFinance.com ",
    MOCK_CREDENTIALS.password,
  );
  assert.deepEqual(result, { ok: true, email: MOCK_CREDENTIALS.email });
});

test("rejects a wrong password", () => {
  const result = checkMockCredentials(MOCK_CREDENTIALS.email, "salah");
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error, "Email atau password salah.");
  }
});

test("rejects a wrong email", () => {
  assert.equal(
    checkMockCredentials("lain@freedfinance.com", MOCK_CREDENTIALS.password).ok,
    false,
  );
});

test("rejects empty fields", () => {
  assert.equal(checkMockCredentials("", "").ok, false);
});
