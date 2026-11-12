import type { Cents, Obligation, OnboardingDraft } from "./types.ts";

function assertCents(cents: number): void {
  if (!Number.isInteger(cents)) {
    throw new RangeError("Money must be an integer number of cents.");
  }
}

export function sumObligations(obligations: Obligation[]): Cents {
  return obligations.reduce((total, obligation) => {
    assertCents(obligation.amountCents);
    return total + obligation.amountCents;
  }, 0);
}

export function calculateFreeSpending(draft: OnboardingDraft): Cents {
  assertCents(draft.incomeCents);
  assertCents(draft.savingsCents);
  return (
    draft.incomeCents - sumObligations(draft.obligations) - draft.savingsCents
  );
}
