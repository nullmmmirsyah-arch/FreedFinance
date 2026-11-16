import assert from "node:assert/strict";
import test from "node:test";

import {
  calculateFreeSpending,
  formatIntervalShort,
  monthlyEquivalentCents,
  parseIntervalCount,
  sanitizeIntervalInput,
  sumObligations,
} from "../src/mocks/onboardingMath.ts";
import { OBLIGATION_PRESETS } from "../src/mocks/onboardingPresets.ts";

const listrik = {
  id: "listrik",
  presetId: "listrik",
  label: "Listrik",
  amountCents: 30_000_000,
  intervalUnit: "month",
  intervalCount: 1,
} as const;

test("sums obligations", () => {
  assert.equal(
    sumObligations([listrik, { ...listrik, id: "air", amountCents: 15_000_000 }]),
    45_000_000,
  );
});

test("sums empty obligations to zero", () => {
  assert.equal(sumObligations([]), 0);
});

test("free spending subtracts obligations and savings", () => {
  assert.equal(
    calculateFreeSpending({
      incomeCents: 50_000_000,
      obligations: [listrik],
      savingsCents: 2_000_000,
    }),
    18_000_000,
  );
});

test("free spending can go negative", () => {
  assert.equal(
    calculateFreeSpending({
      incomeCents: 1_000_000,
      obligations: [listrik],
      savingsCents: 0,
    }),
    -29_000_000,
  );
});

test("handles billions of cents", () => {
  assert.equal(
    calculateFreeSpending({
      incomeCents: 1_000_000_000_000,
      obligations: [{ ...listrik, amountCents: 250_000_000_000 }],
      savingsCents: 250_000_000_000,
    }),
    500_000_000_000,
  );
});

test("rejects float income", () => {
  assert.throws(
    () =>
      calculateFreeSpending({
        incomeCents: 10.5,
        obligations: [],
        savingsCents: 0,
      }),
    RangeError,
  );
});

test("rejects float savings", () => {
  assert.throws(
    () =>
      calculateFreeSpending({
        incomeCents: 10,
        obligations: [],
        savingsCents: 0.5,
      }),
    RangeError,
  );
});

test("rejects float obligation amount", () => {
  assert.throws(
    () =>
      calculateFreeSpending({
        incomeCents: 10,
        obligations: [{ ...listrik, amountCents: 10.5 }],
        savingsCents: 0,
      }),
    RangeError,
  );
});

test("presets are integer cents and unique", () => {
  const ids = new Set(OBLIGATION_PRESETS.map((preset) => preset.id));
  assert.equal(ids.size, OBLIGATION_PRESETS.length);
  for (const preset of OBLIGATION_PRESETS) {
    assert.ok(Number.isInteger(preset.amountCents));
    assert.ok(preset.amountCents > 0);
  }
});

test("monthly rhythm keeps the nominal as-is", () => {
  assert.equal(monthlyEquivalentCents(listrik), 30_000_000);
});

test("every 3 months spreads one payment over 3 months", () => {
  assert.equal(
    monthlyEquivalentCents({
      ...listrik,
      amountCents: 90_000_000,
      intervalCount: 3,
    }),
    30_000_000,
  );
});

test("yearly payment is divided by 12", () => {
  assert.equal(
    monthlyEquivalentCents({
      ...listrik,
      amountCents: 120_000_000,
      intervalUnit: "year",
    }),
    10_000_000,
  );
});

test("every 2 years is divided by 24", () => {
  assert.equal(
    monthlyEquivalentCents({
      ...listrik,
      amountCents: 120_000_000,
      intervalUnit: "year",
      intervalCount: 2,
    }),
    5_000_000,
  );
});

test("weekly payment uses 52 weeks per year", () => {
  assert.equal(
    monthlyEquivalentCents({
      ...listrik,
      amountCents: 3_000_000,
      intervalUnit: "week",
    }),
    13_000_000,
  );
});

test("every 2 weeks uses 26 payments per year", () => {
  assert.equal(
    monthlyEquivalentCents({
      ...listrik,
      amountCents: 3_000_000,
      intervalUnit: "week",
      intervalCount: 2,
    }),
    6_500_000,
  );
});

test("fractional monthly equivalent rounds up to the cent", () => {
  assert.equal(
    monthlyEquivalentCents({
      ...listrik,
      amountCents: 100,
      intervalUnit: "week",
    }),
    434,
  );
});

test("sumObligations adds monthly equivalents per row", () => {
  assert.equal(
    sumObligations([
      listrik,
      { ...listrik, id: "pajak", amountCents: 120_000_000, intervalUnit: "year" },
      { ...listrik, id: "art", amountCents: 3_000_000, intervalUnit: "week" },
    ]),
    53_000_000,
  );
});

test("free spending uses the monthly equivalent", () => {
  assert.equal(
    calculateFreeSpending({
      incomeCents: 50_000_000,
      obligations: [
        { ...listrik, amountCents: 120_000_000, intervalUnit: "year" },
      ],
      savingsCents: 0,
    }),
    40_000_000,
  );
});

test("rejects invalid rhythm", () => {
  assert.throws(
    () => monthlyEquivalentCents({ ...listrik, intervalCount: 0 }),
    RangeError,
  );
  assert.throws(
    () => monthlyEquivalentCents({ ...listrik, intervalCount: 13 }),
    RangeError,
  );
  assert.throws(
    () => monthlyEquivalentCents({ ...listrik, intervalCount: 1.5 }),
    RangeError,
  );
  assert.throws(
    () => monthlyEquivalentCents({ ...listrik, intervalUnit: "day" as never }),
    RangeError,
  );
});

test("formats interval labels", () => {
  assert.equal(formatIntervalShort("month", 1), "bln");
  assert.equal(formatIntervalShort("month", 3), "3 bln");
  assert.equal(formatIntervalShort("week", 2), "2 pekan");
  assert.equal(formatIntervalShort("year", 1), "tahun");
});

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

test("keeps the monthly equivalent exact for very large amounts", () => {
  assert.equal(
    monthlyEquivalentCents({
      ...listrik,
      amountCents: 692_868_956_412_253,
      intervalUnit: "week",
    }),
    3_002_432_144_453_097,
  );
});
