import assert from "node:assert/strict";
import test from "node:test";

import {
  calculateFreeSpending,
  sumObligations,
} from "../src/mocks/onboardingMath.ts";
import { OBLIGATION_PRESETS } from "../src/mocks/onboardingPresets.ts";

const listrik = { id: "listrik", label: "Listrik", amountCents: 30_000_000 };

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
