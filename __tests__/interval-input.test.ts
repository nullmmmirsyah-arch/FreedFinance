import assert from "node:assert/strict";
import test from "node:test";

import {
  parseIntervalCount,
  sanitizeIntervalInput,
} from "../src/utils/intervalInput.ts";

test("parses interval input", () => {
  assert.equal(parseIntervalCount("3"), 3);
  assert.equal(parseIntervalCount(" 3 "), 3);
  assert.equal(parseIntervalCount("12"), 12);
  assert.equal(parseIntervalCount(""), null);
  assert.equal(parseIntervalCount("0"), null);
  assert.equal(parseIntervalCount("13"), null);
  assert.equal(parseIntervalCount("1.5"), null);
  assert.equal(parseIntervalCount("abc"), null);
});

test("sanitizes interval input without truncating", () => {
  assert.equal(sanitizeIntervalInput("12a3"), "123");
  assert.equal(sanitizeIntervalInput(" 2 "), "2");
  assert.equal(sanitizeIntervalInput(""), "");
});

test("three digits are rejected, not truncated to a valid value", () => {
  assert.equal(parseIntervalCount("123"), null);
  assert.equal(parseIntervalCount(sanitizeIntervalInput("123")), null);
});
