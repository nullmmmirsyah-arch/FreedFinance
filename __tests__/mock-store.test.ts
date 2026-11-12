import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";

import { createMockConvexStore } from "../src/mocks/MockConvexStore.ts";
import { calculateFreeSpending } from "../src/mocks/onboardingMath.ts";
import { OBLIGATION_PRESETS } from "../src/mocks/onboardingPresets.ts";

const listrik = OBLIGATION_PRESETS[0];
const internet = OBLIGATION_PRESETS[2];
let store = createMockConvexStore();

beforeEach(() => {
  store = createMockConvexStore();
});

test("starts empty", () => {
  const state = store.getSnapshot();
  assert.equal(state.draft.incomeCents, 0);
  assert.deepEqual(state.draft.obligations, []);
  assert.equal(state.draft.savingsCents, 0);
  assert.equal(state.account, null);
  assert.equal(state.completedAt, null);
});

test("snapshot reference is stable until a mutation", () => {
  const first = store.getSnapshot();
  assert.equal(store.getSnapshot(), first);
  store.setIncome(1_000_000);
  assert.notEqual(store.getSnapshot(), first);
});

test("notifies subscribers and stops after unsubscribe", () => {
  let calls = 0;
  const unsubscribe = store.subscribe(() => {
    calls += 1;
  });
  store.setIncome(1_000_000);
  assert.equal(calls, 1);
  unsubscribe();
  store.setIncome(2_000_000);
  assert.equal(calls, 1);
});

test("toggling a preset adds then removes it", () => {
  store.toggleObligation(listrik);
  assert.deepEqual(store.getSnapshot().draft.obligations, [listrik]);
  store.toggleObligation(listrik);
  assert.deepEqual(store.getSnapshot().draft.obligations, []);
});

test("rejects float income and savings", () => {
  assert.throws(() => store.setIncome(10.5), RangeError);
  assert.throws(() => store.setSavings(10.5), RangeError);
});

test("completeOnboarding creates an account with a trimmed name", () => {
  store.setIncome(100_000_000);
  store.toggleObligation(listrik);
  store.setSavings(10_000_000);

  const account = store.completeOnboarding({
    name: "  Akun Utama  ",
    ownerEmail: "test@freedfinance.com",
  });

  assert.equal(account.name, "Akun Utama");
  assert.equal(account.ownerEmail, "test@freedfinance.com");
  assert.ok(Number.isInteger(account.createdAt));
  assert.equal(store.getSnapshot().account, account);
  assert.equal(store.getSnapshot().completedAt, account.createdAt);
});

test("empty account name falls back to Akun Utama", () => {
  store.setIncome(10_000_000);
  const account = store.completeOnboarding({
    name: "   ",
    ownerEmail: "test@freedfinance.com",
  });
  assert.equal(account.name, "Akun Utama");
});

test("completeOnboarding is idempotent", () => {
  store.setIncome(10_000_000);
  const first = store.completeOnboarding({
    name: "Akun Utama",
    ownerEmail: "test@freedfinance.com",
  });
  store.setIncome(99_000_000);
  const second = store.completeOnboarding({
    name: "Akun Lain",
    ownerEmail: "other@freedfinance.com",
  });
  assert.equal(second, first);
  assert.equal(store.getSnapshot().account?.name, "Akun Utama");
});

test("completeOnboarding refuses negative free spending", () => {
  store.setIncome(1_000_000);
  store.toggleObligation(internet);
  assert.throws(
    () =>
      store.completeOnboarding({
        name: "Akun Utama",
        ownerEmail: "test@freedfinance.com",
      }),
    RangeError,
  );
  assert.equal(store.getSnapshot().account, null);
});

test("resetOnboarding clears account and draft", () => {
  store.setIncome(10_000_000);
  store.completeOnboarding({
    name: "Akun Utama",
    ownerEmail: "test@freedfinance.com",
  });
  store.resetOnboarding();

  const state = store.getSnapshot();
  assert.equal(state.account, null);
  assert.equal(state.completedAt, null);
  assert.equal(state.draft.incomeCents, 0);
  assert.deepEqual(state.draft.obligations, []);
  assert.equal(state.draft.savingsCents, 0);
});

test("renameObligation trims the label and keeps the amount", () => {
  store.setIncome(100_000_000);
  store.toggleObligation(listrik);
  store.renameObligation(listrik.id, "  Listrik Rumah  ");
  const [obligation] = store.getSnapshot().draft.obligations;
  assert.equal(obligation.label, "Listrik Rumah");
  assert.equal(obligation.amountCents, listrik.amountCents);
});

test("renameObligation allows an empty label", () => {
  store.toggleObligation(listrik);
  store.renameObligation(listrik.id, "   ");
  assert.equal(store.getSnapshot().draft.obligations[0].label, "");
});

test("setObligationAmount updates the total and free spending", () => {
  store.setIncome(50_000_000);
  store.toggleObligation(listrik);
  store.setObligationAmount(listrik.id, 0);
  assert.equal(store.getSnapshot().draft.obligations[0].amountCents, 0);
  assert.equal(calculateFreeSpending(store.getSnapshot().draft), 50_000_000);
});

test("setObligationAmount rejects float and negative", () => {
  store.toggleObligation(listrik);
  assert.throws(() => store.setObligationAmount(listrik.id, 10.5), RangeError);
  assert.throws(() => store.setObligationAmount(listrik.id, -1), RangeError);
});

test("unknown obligation id is a no-op without notifying", () => {
  let calls = 0;
  store.subscribe(() => {
    calls += 1;
  });
  store.renameObligation("missing", "X");
  store.setObligationAmount("missing", 100);
  assert.equal(calls, 0);
});

test("re-adding a preset restores its defaults", () => {
  store.toggleObligation(listrik);
  store.renameObligation(listrik.id, "Listrik Rumah");
  store.setObligationAmount(listrik.id, 1_000);
  store.toggleObligation(listrik);
  store.toggleObligation(listrik);
  const [obligation] = store.getSnapshot().draft.obligations;
  assert.equal(obligation.label, "Listrik");
  assert.equal(obligation.amountCents, listrik.amountCents);
});
