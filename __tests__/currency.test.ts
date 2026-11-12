import assert from "node:assert/strict";
import test from "node:test";

import {
  formatIDR,
  formatIDRCompact,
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

test("compact formats zero", () => {
  assert.equal(formatIDRCompact(0), "Rp 0");
});

test("compact keeps amounts under a thousand rupiah", () => {
  assert.equal(formatIDRCompact(99_900), "Rp 999");
});

test("compact formats thousands as rb", () => {
  assert.equal(formatIDRCompact(15_000_000), "Rp 150rb");
  assert.equal(formatIDRCompact(30_000_000), "Rp 300rb");
});

test("compact keeps one decimal for thousands", () => {
  assert.equal(formatIDRCompact(1_234_500), "Rp 12,3rb");
});

test("compact formats millions as jt", () => {
  assert.equal(formatIDRCompact(150_000_000), "Rp 1,5jt");
  assert.equal(formatIDRCompact(1_000_000_000), "Rp 10jt");
});

test("compact groups billions", () => {
  assert.equal(formatIDRCompact(125_000_000_000), "Rp 1.250jt");
});

test("compact formats negative", () => {
  assert.equal(formatIDRCompact(-45_000_000), "-Rp 450rb");
});

test("compact rejects float cents", () => {
  assert.throws(() => formatIDRCompact(10.5), RangeError);
});
