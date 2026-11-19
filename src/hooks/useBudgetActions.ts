import { useMutation } from "convex/react";
import type { OptimisticLocalStore } from "convex/browser";
import { ConvexError } from "convex/values";
import { useState } from "react";

import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import {
  calculateFreeSpending,
  monthlyEquivalentCents,
  sumObligations,
  type Cents,
  type ObligationUnit,
} from "../../convex/lib/money";
import { presetById } from "../../convex/lib/presets";
import type { BudgetRow, BudgetView } from "./useBudget";

// Lapisan aksi anggaran: satu useMutation per api.onboarding.*. Error logis
// dari server (ConvexError dengan data.code) dinormalisasi ke `{ code, message }`
// di state `error`, dan action yang gagal mengembalikan `null` (bukan melempar)
// supaya pemanggil di event handler tidak menghasilkan unhandled rejection.
// Pemanggil yang butuh nilai balik (id hasil insert) memeriksa `null`.

export type BudgetActionError = { code: string; message: string } | null;

export type BudgetActions = {
  error: BudgetActionError;
  setIncome: (cents: Cents) => Promise<void>;
  setSavings: (cents: Cents) => Promise<void>;
  toggleObligation: (presetId: string) => Promise<void>;
  addCustomObligation: () => Promise<string | null>;
  duplicateObligation: (id: string) => Promise<string | null>;
  removeObligation: (id: string) => Promise<void>;
  renameObligation: (id: string, label: string) => Promise<void>;
  setObligationAmount: (id: string, cents: Cents) => Promise<void>;
  setObligationInterval: (
    id: string,
    unit: ObligationUnit,
    count: number,
  ) => Promise<void>;
  complete: () => Promise<number | null>;
  reset: () => Promise<void>;
};

function toActionError(caught: unknown): NonNullable<BudgetActionError> {
  if (caught instanceof ConvexError) {
    const data = caught.data as { code?: string } | null | undefined;
    const code = data?.code ?? "UNKNOWN";
    return { code, message: caught.message || code };
  }
  const message = caught instanceof Error ? caught.message : "Unexpected error.";
  return { code: "UNKNOWN", message };
}

/**
 * Membangun ulang angka turunan (`monthlyEquivalentCents` per baris,
 * `monthlyObligationCents`, `freeSpendingCents`) untuk hasil optimistic
 * update — dihitung dengan helper murni yang sama dengan server, jadi
 * angka yang tampil saat menunggu server identik dengan hasil akhir.
 */
function rebuildBudgetView(current: BudgetView, rows: BudgetRow[]): BudgetView {
  const obligations = rows.map((row) => ({
    ...row,
    monthlyEquivalentCents: monthlyEquivalentCents(row),
  }));
  return {
    ...current,
    obligations,
    monthlyObligationCents: sumObligations(rows),
    freeSpendingCents: calculateFreeSpending({
      incomeCents: current.budget.incomeCents,
      savingsCents: current.budget.savingsCents,
      obligations: rows,
    }),
  };
}

/**
 * Optimistic update untuk toggle preset: bila baris preset ada, hapus
 * baris grup preset dengan sortKey terbesar (aturan `decideToggle`); bila
 * belum ada, sisipkan baris placeholder dari preset kanonik. Id placeholder
 * bukan id asli — server yang menentukan, dan `addCustomObligation`/
 * `duplicateObligation` sengaja TIDAK optimistis karena butuh id asli.
 */
function toggleOptimistic(
  store: OptimisticLocalStore,
  args: { presetId: string },
): void {
  const current = store.getQuery(api.budget.current, {});
  if (current === undefined || current === null) return;

  let victim: BudgetRow | null = null;
  for (const row of current.obligations) {
    if (
      row.presetId === args.presetId &&
      (victim === null || row.sortKey > victim.sortKey)
    ) {
      victim = row;
    }
  }

  if (victim !== null) {
    const victimId = victim.id;
    const remaining = current.obligations.filter(
      (row) => row.id !== victimId,
    );
    store.setQuery(api.budget.current, {}, rebuildBudgetView(current, remaining));
    return;
  }

  const preset = presetById(args.presetId);
  if (preset === null) return;

  const maxSortKey = current.obligations.reduce(
    (max, row) => Math.max(max, row.sortKey),
    -1,
  );
  const optimisticRow: BudgetRow = {
    id: `optimistic:toggle:${args.presetId}` as unknown as Id<"obligations">,
    presetId: preset.id,
    label: preset.label,
    amountCents: preset.amountCents,
    intervalUnit: "month",
    intervalCount: 1,
    sortKey: maxSortKey + 1,
    monthlyEquivalentCents: 0,
  };
  store.setQuery(
    api.budget.current,
    {},
    rebuildBudgetView(current, [...current.obligations, optimisticRow]),
  );
}

/** Optimistic update untuk hapus kewajiban: buang baris dengan id itu. */
function removeOptimistic(
  store: OptimisticLocalStore,
  args: { id: Id<"obligations"> },
): void {
  const current = store.getQuery(api.budget.current, {});
  if (current === undefined || current === null) return;
  store.setQuery(
    api.budget.current,
    {},
    rebuildBudgetView(
      current,
      current.obligations.filter((row) => row.id !== args.id),
    ),
  );
}

/** Id anggota `string` yang dinormalisasi untuk argumen mutation Convex. */
function toObligationId(id: string): Id<"obligations"> {
  // Id<"obligations"> adalah string ber-brand; id dari query (ber-brand)
  // maupun string biasa sah untuk Convex — brand hanya untuk type safety.
  return id as unknown as Id<"obligations">;
}

export function useBudgetActions(): BudgetActions {
  const [error, setError] = useState<BudgetActionError>(null);

  const setIncomeMutation = useMutation(api.onboarding.setIncome);
  const setSavingsMutation = useMutation(api.onboarding.setSavings);
  const toggleMutation = useMutation(api.onboarding.toggleObligation);
  const addCustomMutation = useMutation(api.onboarding.addCustomObligation);
  const duplicateMutation = useMutation(api.onboarding.duplicateObligation);
  const removeMutation = useMutation(api.onboarding.removeObligation);
  const renameMutation = useMutation(api.onboarding.renameObligation);
  const setAmountMutation = useMutation(api.onboarding.setObligationAmount);
  const setIntervalMutation = useMutation(api.onboarding.setObligationInterval);
  const completeMutation = useMutation(api.onboarding.complete);
  const resetMutation = useMutation(api.onboarding.reset);

  const toggleObligation = toggleMutation.withOptimisticUpdate(toggleOptimistic);
  const removeObligation = removeMutation.withOptimisticUpdate(removeOptimistic);

  function run<T>(action: () => Promise<T>): Promise<T | null> {
    setError(null);
    return action().catch((caught: unknown) => {
      setError(toActionError(caught));
      return null;
    });
  }

  return {
    error,
    setIncome: (cents: Cents) => run(() => setIncomeMutation({ cents })).then(() => undefined),
    setSavings: (cents: Cents) =>
      run(() => setSavingsMutation({ cents })).then(() => undefined),
    toggleObligation: (presetId: string) =>
      run(() => toggleObligation({ presetId })).then(() => undefined),
    addCustomObligation: (): Promise<string | null> =>
      run(() => addCustomMutation({})),
    duplicateObligation: (id: string): Promise<string | null> =>
      run(() => duplicateMutation({ id: toObligationId(id) })),
    removeObligation: (id: string) =>
      run(() => removeObligation({ id: toObligationId(id) })).then(
        () => undefined,
      ),
    renameObligation: (id: string, label: string) =>
      run(() => renameMutation({ id: toObligationId(id), label })).then(
        () => undefined,
      ),
    setObligationAmount: (id: string, cents: Cents) =>
      run(() => setAmountMutation({ id: toObligationId(id), cents })).then(
        () => undefined,
      ),
    setObligationInterval: (id: string, unit: ObligationUnit, count: number) =>
      run(() =>
        setIntervalMutation({ id: toObligationId(id), unit, count }),
      ).then(() => undefined),
    complete: (): Promise<number | null> => run(() => completeMutation({})),
    reset: () => run(() => resetMutation({})).then(() => undefined),
  };
}
