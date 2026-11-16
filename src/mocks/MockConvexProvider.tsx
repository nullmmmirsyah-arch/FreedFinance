import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {
  mockConvexStore,
  type MockConvexStore,
} from "./MockConvexStore.ts";
import type {
  Account,
  Cents,
  MockState,
  ObligationPreset,
  ObligationUnit,
} from "./types.ts";

export type MockActions = {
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

const MockConvexContext = createContext<MockConvexStore | null>(null);

export function MockConvexProvider({ children }: { children: ReactNode }) {
  return (
    <MockConvexContext.Provider value={mockConvexStore}>
      {children}
    </MockConvexContext.Provider>
  );
}

function useMockStore(): MockConvexStore {
  const store = useContext(MockConvexContext);

  if (!store) {
    throw new Error("useMockStore must be used inside MockConvexProvider.");
  }

  return store;
}

export function useMockState(): MockState {
  const store = useMockStore();

  return useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );
}

export function useMockActions(): MockActions {
  const store = useMockStore();

  return useMemo<MockActions>(
    () => ({
      setIncome: store.setIncome,
      toggleObligation: store.toggleObligation,
      duplicateObligation: store.duplicateObligation,
      addCustomObligation: store.addCustomObligation,
      removeObligation: store.removeObligation,
      setSavings: store.setSavings,
      renameObligation: store.renameObligation,
      setObligationAmount: store.setObligationAmount,
      setObligationInterval: store.setObligationInterval,
      completeOnboarding: store.completeOnboarding,
      resetOnboarding: store.resetOnboarding,
    }),
    [store],
  );
}
