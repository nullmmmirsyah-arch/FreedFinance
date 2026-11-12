export type Cents = number;

export type Obligation = {
  id: string;
  label: string;
  amountCents: Cents;
};

export type ObligationPreset = Obligation;

export type OnboardingDraft = {
  incomeCents: Cents;
  obligations: Obligation[];
  savingsCents: Cents;
};

export type Account = {
  id: string;
  name: string;
  ownerEmail: string;
  createdAt: number;
};

export type MockState = {
  draft: OnboardingDraft;
  account: Account | null;
  completedAt: number | null;
};
