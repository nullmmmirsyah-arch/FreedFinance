import assert from "node:assert/strict";
import test from "node:test";

import {
  MAX_CENTS,
  assertCents,
  assertNonNegativeCents,
  calculateFreeSpending,
  formatIntervalShort,
  monthlyEquivalentCents,
  sumObligations,
} from "../convex/lib/money.ts";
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

test("assertCents accepts integers within the storage bound", () => {
  assert.doesNotThrow(() => assertCents(0));
  assert.doesNotThrow(() => assertCents(MAX_CENTS));
  assert.doesNotThrow(() => assertCents(-MAX_CENTS));
});

test("assertCents rejects non-integers and out-of-bound magnitudes", () => {
  assert.throws(() => assertCents(0.5), RangeError);
  assert.throws(() => assertCents(MAX_CENTS + 1), RangeError);
  assert.throws(() => assertCents(-(MAX_CENTS + 1)), RangeError);
});

test("assertNonNegativeCents accepts zero up to MAX_CENTS", () => {
  assert.doesNotThrow(() => assertNonNegativeCents(0));
  assert.doesNotThrow(() => assertNonNegativeCents(MAX_CENTS));
});

test("assertNonNegativeCents rejects negatives and invalid cents", () => {
  assert.throws(() => assertNonNegativeCents(-1), RangeError);
  assert.throws(() => assertNonNegativeCents(-1.5), RangeError);
  assert.throws(() => assertNonNegativeCents(1.5), RangeError);
  assert.throws(() => assertNonNegativeCents(MAX_CENTS + 1), RangeError);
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
