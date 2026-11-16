import { assertInterval, calculateFreeSpending } from "./onboardingMath.ts";
import type {
  Account,
  Cents,
  MockState,
  ObligationPreset,
  ObligationUnit,
} from "./types.ts";

export type MockConvexStore = {
  getSnapshot(): MockState;
  subscribe(listener: () => void): () => void;
  setIncome(cents: Cents): void;
  toggleObligation(preset: ObligationPreset): void;
  duplicateObligation(id: string): string | null;
  addCustomObligation(): string;
  removeObligation(id: string): void;
  setSavings(cents: Cents): void;
  renameObligation(id: string, label: string): void;
  setObligationAmount(id: string, cents: Cents): void;
  setObligationInterval(id: string, unit: ObligationUnit, count: number): void;
  completeOnboarding(input: { name: string; ownerEmail: string }): Account;
  resetOnboarding(): void;
};

const DEFAULT_ACCOUNT_NAME = "Akun Utama";

let sequence = 0;

function assertCents(cents: number): void {
  if (!Number.isInteger(cents)) {
    throw new RangeError("Money must be an integer number of cents.");
  }
}

function nextObligationId(): string {
  sequence += 1;
  return `obl_${sequence}`;
}

function initialState(): MockState {
  return {
    draft: {
      incomeCents: 0,
      obligations: [],
      savingsCents: 0,
    },
    account: null,
    completedAt: null,
  };
}

export function createMockConvexStore(): MockConvexStore {
  let state = initialState();
  const listeners = new Set<() => void>();

  function emit(): void {
    for (const listener of listeners) {
      listener();
    }
  }

  function setState(next: MockState): void {
    if (next === state) {
      return;
    }
    state = next;
    emit();
  }

  return {
    getSnapshot: () => state,

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    setIncome(cents) {
      assertCents(cents);
      setState({
        ...state,
        draft: { ...state.draft, incomeCents: cents },
      });
    },

    toggleObligation(preset) {
      assertCents(preset.amountCents);
      const lastIndex = state.draft.obligations.findLastIndex(
        (obligation) => obligation.presetId === preset.id,
      );
      const obligations =
        lastIndex === -1
          ? [
              ...state.draft.obligations,
              {
                id: nextObligationId(),
                presetId: preset.id,
                label: preset.label,
                amountCents: preset.amountCents,
                intervalUnit: "month",
                intervalCount: 1,
              },
            ]
          : state.draft.obligations.filter(
              (_, index) => index !== lastIndex,
            );

      setState({
        ...state,
        draft: { ...state.draft, obligations },
      });
    },

    duplicateObligation(id) {
      const index = state.draft.obligations.findIndex(
        (obligation) => obligation.id === id,
      );

      if (index === -1) {
        return null;
      }

      const newId = nextObligationId();
      const obligations = [...state.draft.obligations];
      obligations.splice(index + 1, 0, {
        ...obligations[index],
        id: newId,
      });

      setState({
        ...state,
        draft: { ...state.draft, obligations },
      });

      return newId;
    },

    addCustomObligation() {
      const id = nextObligationId();

      setState({
        ...state,
        draft: {
          ...state.draft,
          obligations: [
            ...state.draft.obligations,
            {
              id,
              presetId: null,
              label: "",
              amountCents: 0,
              intervalUnit: "month",
              intervalCount: 1,
            },
          ],
        },
      });

      return id;
    },

    removeObligation(id) {
      const exists = state.draft.obligations.some(
        (obligation) => obligation.id === id,
      );

      if (!exists) {
        return;
      }

      setState({
        ...state,
        draft: {
          ...state.draft,
          obligations: state.draft.obligations.filter(
            (obligation) => obligation.id !== id,
          ),
        },
      });
    },

    setSavings(cents) {
      assertCents(cents);
      setState({
        ...state,
        draft: { ...state.draft, savingsCents: cents },
      });
    },

    renameObligation(id, label) {
      const exists = state.draft.obligations.some(
        (obligation) => obligation.id === id,
      );

      if (!exists) {
        return;
      }

      const obligations = state.draft.obligations.map((obligation) =>
        obligation.id === id
          ? { ...obligation, label }
          : obligation,
      );

      setState({
        ...state,
        draft: { ...state.draft, obligations },
      });
    },

    setObligationAmount(id, cents) {
      assertCents(cents);

      if (cents < 0) {
        throw new RangeError("Nominal kewajiban tidak boleh negatif.");
      }

      const exists = state.draft.obligations.some(
        (obligation) => obligation.id === id,
      );

      if (!exists) {
        return;
      }

      const obligations = state.draft.obligations.map((obligation) =>
        obligation.id === id
          ? { ...obligation, amountCents: cents }
          : obligation,
      );

      setState({
        ...state,
        draft: { ...state.draft, obligations },
      });
    },

    setObligationInterval(id, unit, count) {
      assertInterval(unit, count);

      const exists = state.draft.obligations.some(
        (obligation) => obligation.id === id,
      );

      if (!exists) {
        return;
      }

      const obligations = state.draft.obligations.map((obligation) =>
        obligation.id === id
          ? { ...obligation, intervalUnit: unit, intervalCount: count }
          : obligation,
      );

      setState({
        ...state,
        draft: { ...state.draft, obligations },
      });
    },

    completeOnboarding(input) {
      if (state.account) {
        return state.account;
      }

      const freeSpending = calculateFreeSpending(state.draft);
      if (freeSpending < 0) {
        throw new RangeError("Uang bebas tidak boleh negatif.");
      }

      const createdAt = Date.now();
      const account: Account = {
        id: `acc_${createdAt}_${++sequence}`,
        name: input.name.trim() || DEFAULT_ACCOUNT_NAME,
        ownerEmail: input.ownerEmail.trim(),
        createdAt,
      };

      setState({ ...state, account, completedAt: createdAt });
      return account;
    },

    resetOnboarding() {
      setState(initialState());
    },
  };
}

export const mockConvexStore = createMockConvexStore();
