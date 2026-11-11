import assert from "node:assert/strict";
import test from "node:test";

import {
  formatIDR,
  formatIDRInput,
  parseIDRToCents,
} from "../src/utils/currency.ts";

test("formats zero", () => {
  assert.equal(formatIDR(0), "Rp 0");
});

test("formats 4.350.000", () => {
  assert.equal(formatIDR(435_000_000), "Rp 4.350.000");
});

test("formats 150.000", () => {
  assert.equal(formatIDR(15_000_000), "Rp 150.000");
});

test("formats negative", () => {
  assert.equal(formatIDR(-45_000_000), "-Rp 450.000");
});

test("groups billions", () => {
  assert.equal(formatIDR(125_000_000_000), "Rp 1.250.000.000");
});

test("parses masked input", () => {
  assert.equal(parseIDRToCents("Rp 1.250.000"), 125_000_000);
});

test("empty input is zero", () => {
  assert.equal(parseIDRToCents(""), 0);
});

test("non-digits are ignored", () => {
  assert.equal(parseIDRToCents("abc"), 0);
});

test("rejects float cents", () => {
  assert.throws(() => formatIDR(10.5));
});

test("rejects float in input mask", () => {
  assert.throws(() => formatIDRInput(10.5));
});
