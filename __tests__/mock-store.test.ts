import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";

import { createMockConvexStore } from "../src/mocks/MockConvexStore.ts";
import { calculateFreeSpending } from "../src/mocks/onboardingMath.ts";
import { OBLIGATION_PRESETS } from "../src/mocks/onboardingPresets.ts";

const listrik = OBLIGATION_PRESETS[0];
const internet = OBLIGATION_PRESETS[2];
const cicilan = OBLIGATION_PRESETS[5];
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
  const added = store.getSnapshot().draft.obligations;
  assert.equal(added.length, 1);
  assert.equal(added[0].label, "Listrik");
  assert.equal(added[0].presetId, "listrik");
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

test("renameObligation keeps the label exactly as typed", () => {
  store.setIncome(100_000_000);
  store.toggleObligation(listrik);
  const [added] = store.getSnapshot().draft.obligations;
  store.renameObligation(added.id, "  Listrik Rumah  ");
  const [obligation] = store.getSnapshot().draft.obligations;
  assert.equal(obligation.label, "  Listrik Rumah  ");
  assert.equal(obligation.amountCents, listrik.amountCents);
});

test("typing a trailing space in a name is preserved", () => {
  store.toggleObligation(listrik);
  const id = store.getSnapshot().draft.obligations[0].id;
  store.renameObligation(id, "Listrik ");
  assert.equal(store.getSnapshot().draft.obligations[0].label, "Listrik ");
});

test("renameObligation allows a blank label", () => {
  store.toggleObligation(listrik);
  const id = store.getSnapshot().draft.obligations[0].id;
  store.renameObligation(id, "   ");
  assert.equal(store.getSnapshot().draft.obligations[0].label, "   ");
});

test("setObligationAmount updates the total and free spending", () => {
  store.setIncome(50_000_000);
  store.toggleObligation(listrik);
  const id = store.getSnapshot().draft.obligations[0].id;
  store.setObligationAmount(id, 0);
  assert.equal(store.getSnapshot().draft.obligations[0].amountCents, 0);
  assert.equal(calculateFreeSpending(store.getSnapshot().draft), 50_000_000);
});

test("setObligationAmount rejects float and negative", () => {
  store.toggleObligation(listrik);
  const id = store.getSnapshot().draft.obligations[0].id;
  assert.throws(() => store.setObligationAmount(id, 10.5), RangeError);
  assert.throws(() => store.setObligationAmount(id, -1), RangeError);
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
  const id = store.getSnapshot().draft.obligations[0].id;
  store.renameObligation(id, "Listrik Rumah");
  store.setObligationAmount(id, 1_000);
  store.toggleObligation(listrik);
  store.toggleObligation(listrik);
  const [obligation] = store.getSnapshot().draft.obligations;
  assert.equal(obligation.label, "Listrik");
  assert.equal(obligation.amountCents, listrik.amountCents);
});

test("duplicating a preset row keeps two rows with unique ids", () => {
  store.toggleObligation(cicilan);
  const sourceId = store.getSnapshot().draft.obligations[0].id;
  store.duplicateObligation(sourceId);
  const rows = store.getSnapshot().draft.obligations;
  assert.equal(rows.length, 2);
  assert.equal(rows[0].label, "Cicilan");
  assert.equal(rows[1].label, "Cicilan");
  assert.notEqual(rows[0].id, rows[1].id);
  assert.deepEqual(
    rows.map((row) => row.presetId),
    ["cicilan", "cicilan"],
  );
});

test("toggling a duplicated preset removes only the last row", () => {
  store.toggleObligation(cicilan);
  const firstId = store.getSnapshot().draft.obligations[0].id;
  store.setObligationAmount(firstId, 99_900);
  store.duplicateObligation(firstId);
  assert.equal(store.getSnapshot().draft.obligations.length, 2);
  store.toggleObligation(cicilan);
  const rows = store.getSnapshot().draft.obligations;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, firstId);
  assert.equal(rows[0].amountCents, 99_900);
});

test("removeObligation deletes only the given row", () => {
  store.toggleObligation(cicilan);
  const sourceId = store.getSnapshot().draft.obligations[0].id;
  store.duplicateObligation(sourceId);
  const [first, second] = store.getSnapshot().draft.obligations;
  store.removeObligation(first.id);
  const rows = store.getSnapshot().draft.obligations;
  assert.deepEqual(
    rows.map((row) => row.id),
    [second.id],
  );
});

test("duplicateObligation copies label and amount right after the source", () => {
  store.toggleObligation(listrik);
  store.toggleObligation(internet);
  const [listrikRow, internetRow] = store.getSnapshot().draft.obligations;
  store.renameObligation(listrikRow.id, "Listrik Rumah");
  const newId = store.duplicateObligation(listrikRow.id);
  const rows = store.getSnapshot().draft.obligations;
  assert.equal(rows.length, 3);
  assert.equal(rows[1].id, newId);
  assert.equal(rows[1].label, "Listrik Rumah");
  assert.equal(rows[1].amountCents, listrik.amountCents);
  assert.equal(rows[1].presetId, "listrik");
  assert.equal(rows[2].id, internetRow.id);
});

test("duplicateObligation returns null for an unknown id", () => {
  let calls = 0;
  store.subscribe(() => {
    calls += 1;
  });
  assert.equal(store.duplicateObligation("missing"), null);
  assert.equal(calls, 0);
});

test("addCustomObligation creates an unnamed zero row", () => {
  const id = store.addCustomObligation();
  const [row] = store.getSnapshot().draft.obligations;
  assert.equal(row.id, id);
  assert.equal(row.presetId, null);
  assert.equal(row.label, "");
  assert.equal(row.amountCents, 0);
});

test("preset rows start with a monthly rhythm", () => {
  store.toggleObligation(listrik);
  const [row] = store.getSnapshot().draft.obligations;
  assert.equal(row.intervalUnit, "month");
  assert.equal(row.intervalCount, 1);
});

test("custom rows start with a monthly rhythm", () => {
  store.addCustomObligation();
  const [row] = store.getSnapshot().draft.obligations;
  assert.equal(row.intervalUnit, "month");
  assert.equal(row.intervalCount, 1);
});

test("setObligationInterval updates one row and free spending", () => {
  store.setIncome(100_000_000);
  store.toggleObligation(listrik);
  const id = store.getSnapshot().draft.obligations[0].id;
  store.setObligationAmount(id, 120_000_000);
  store.setObligationInterval(id, "year", 1);
  const [row] = store.getSnapshot().draft.obligations;
  assert.equal(row.intervalUnit, "year");
  assert.equal(row.intervalCount, 1);
  assert.equal(row.amountCents, 120_000_000);
  assert.equal(calculateFreeSpending(store.getSnapshot().draft), 90_000_000);
});

test("setObligationInterval rejects invalid rhythm and keeps the old value", () => {
  store.toggleObligation(listrik);
  const id = store.getSnapshot().draft.obligations[0].id;
  assert.throws(() => store.setObligationInterval(id, "month", 0), RangeError);
  assert.throws(() => store.setObligationInterval(id, "month", 13), RangeError);
  assert.throws(() => store.setObligationInterval(id, "month", 1.5), RangeError);
  assert.throws(
    () => store.setObligationInterval(id, "day" as never, 1),
    RangeError,
  );
  const [row] = store.getSnapshot().draft.obligations;
  assert.equal(row.intervalCount, 1);
  assert.equal(row.intervalUnit, "month");
});

test("setObligationInterval on an unknown id does not notify", () => {
  let calls = 0;
  store.subscribe(() => {
    calls += 1;
  });
  store.setObligationInterval("missing", "year", 1);
  assert.equal(calls, 0);
});

test("duplicating a row copies its rhythm", () => {
  store.toggleObligation(listrik);
  const sourceId = store.getSnapshot().draft.obligations[0].id;
  store.setObligationInterval(sourceId, "week", 2);
  store.duplicateObligation(sourceId);
  const [, copy] = store.getSnapshot().draft.obligations;
  assert.equal(copy.intervalUnit, "week");
  assert.equal(copy.intervalCount, 2);
});

test("changing the copy's rhythm leaves the source untouched", () => {
  store.toggleObligation(listrik);
  const sourceId = store.getSnapshot().draft.obligations[0].id;
  store.setObligationInterval(sourceId, "year", 1);
  const copyId = store.duplicateObligation(sourceId);
  assert.ok(copyId);
  store.setObligationInterval(copyId, "week", 4);
  const [source, copy] = store.getSnapshot().draft.obligations;
  assert.equal(source.intervalUnit, "year");
  assert.equal(source.intervalCount, 1);
  assert.equal(copy.intervalUnit, "week");
  assert.equal(copy.intervalCount, 4);
});

test("duplicated rows both count toward free spending", () => {
  store.setIncome(100_000_000);
  store.toggleObligation(cicilan);
  const sourceId = store.getSnapshot().draft.obligations[0].id;
  store.duplicateObligation(sourceId);
  assert.equal(calculateFreeSpending(store.getSnapshot().draft), -140_000_000);
});

test("renameObligation only touches one instance", () => {
  store.toggleObligation(cicilan);
  const sourceId = store.getSnapshot().draft.obligations[0].id;
  store.duplicateObligation(sourceId);
  const [first, second] = store.getSnapshot().draft.obligations;
  store.renameObligation(first.id, "Cicilan Motor");
  const rows = store.getSnapshot().draft.obligations;
  assert.equal(rows[0].label, "Cicilan Motor");
  assert.equal(rows[1].label, "Cicilan");
  assert.equal(rows[1].id, second.id);
});
