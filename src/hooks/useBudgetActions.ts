import { useMutation } from "convex/react";
import type { OptimisticLocalStore } from "convex/browser";
import { ConvexError } from "convex/values";
import { useRef, useState } from "react";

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
import { optimisticToggleId, shouldClearError } from "../utils/budgetDraft";
import type { BudgetRow, BudgetView } from "./useBudget";

// Lapisan aksi anggaran: satu useMutation per api.onboarding.*. Error logis
// dari server (ConvexError dengan data.code) dinormalisasi ke `{ code, message }`
// di state `error`, dan action yang gagal mengembalikan `null` (bukan melempar)
// supaya pemanggil di event handler tidak menghasilkan unhandled rejection.
// Pemanggil yang butuh nilai balik (id hasil insert) memeriksa `null`.

export type BudgetActionError = { code: string; message: string } | null;

export type BudgetActions = {
  error: BudgetActionError;
  /** Tutup pesan kegagalan secara manual (mis. baris yang dirujuk sudah hilang). */
  dismissError: () => void;
  // Boolean = berhasil. Nilai `null` pada action yang mengembalikan id berarti
  // gagal; kegagalan juga tercatat di `error`.
  setIncome: (cents: Cents) => Promise<boolean>;
  setSavings: (cents: Cents) => Promise<boolean>;
  toggleObligation: (presetId: string) => Promise<boolean>;
  addCustomObligation: () => Promise<string | null>;
  duplicateObligation: (id: string) => Promise<string | null>;
  removeObligation: (id: string) => Promise<boolean>;
  renameObligation: (id: string, label: string) => Promise<boolean>;
  setObligationAmount: (id: string, cents: Cents) => Promise<boolean>;
  setObligationInterval: (
    id: string,
    unit: ObligationUnit,
    count: number,
  ) => Promise<boolean>;
  complete: () => Promise<number | null>;
  reset: () => Promise<boolean>;
};

const ERROR_MESSAGES: Record<string, string> = {
  NEGATIVE_FREE_SPENDING:
    "Uang Bebas tidak boleh negatif. Kurangi kewajiban atau tabungan.",
  OBLIGATION_LIMIT: "Jumlah kewajiban sudah mencapai batas.",
  NOT_FOUND: "Data sudah berubah. Coba lagi.",
  BUDGET_NOT_FOUND: "Anggaran belum tersedia.",
  NOT_A_MEMBER: "Anda tidak lagi menjadi anggota rumah tangga ini.",
  OWNER_ONLY: "Hanya pemilik rumah tangga yang bisa melakukan ini.",
};

function toActionError(caught: unknown): NonNullable<BudgetActionError> {
  if (caught instanceof ConvexError) {
    const data = caught.data as { code?: string } | null | undefined;
    const code = data?.code ?? "UNKNOWN";
    // Server hanya mengirim `code`; pesan bawaan Convex berisi request id yang
    // tidak berguna bagi pengguna, jadi copy-nya dipetakan di sini.
    return {
      code,
      message:
        ERROR_MESSAGES[code] ??
        "Perubahan tidak dapat disimpan. Periksa isian lalu coba lagi.",
    };
  }
  const message =
    caught instanceof Error ? caught.message : "Unexpected error.";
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
    const remaining = current.obligations.filter((row) => row.id !== victimId);
    store.setQuery(
      api.budget.current,
      {},
      rebuildBudgetView(current, remaining),
    );
    return;
  }

  const preset = presetById(args.presetId);
  if (preset === null) return;

  const maxSortKey = current.obligations.reduce(
    (max, row) => Math.max(max, row.sortKey),
    -1,
  );
  const optimisticRow: BudgetRow = {
    id: optimisticToggleId(args.presetId) as unknown as Id<"obligations">,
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
  const failedKeyRef = useRef<string | null>(null);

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

  const toggleObligation =
    toggleMutation.withOptimisticUpdate(toggleOptimistic);
  const removeObligation =
    removeMutation.withOptimisticUpdate(removeOptimistic);

  type ActionOutcome<T> = { ok: true; value: T } | { ok: false };

  // Error dicatat per key aksi. Sebuah keberhasilan hanya menutup pesan yang
  // memang sudah basi (lihat `shouldClearError`), jadi kegagalan satu field
  // tidak hilang diam-diam hanya karena field lain berhasil disimpan. Pesan
  // yang tidak punya pemicu sukses bisa ditutup pengguna lewat `dismissError`.
  function run<T>(
    key: string,
    action: () => Promise<T>,
  ): Promise<ActionOutcome<T>> {
    return action().then(
      (value) => {
        const failed = failedKeyRef.current;
        if (failed !== null && shouldClearError(failed, key)) {
          failedKeyRef.current = null;
          setError(null);
        }
        return { ok: true as const, value };
      },
      (caught: unknown) => {
        failedKeyRef.current = key;
        setError(toActionError(caught));
        return { ok: false as const };
      },
    );
  }

  function dismissError(): void {
    failedKeyRef.current = null;
    setError(null);
  }

  return {
    error,
    dismissError,
    setIncome: (cents: Cents) =>
      run("income", () => setIncomeMutation({ cents })).then(
        (result) => result.ok,
      ),
    setSavings: (cents: Cents) =>
      run("savings", () => setSavingsMutation({ cents })).then(
        (result) => result.ok,
      ),
    toggleObligation: (presetId: string) =>
      run(`toggle:${presetId}`, () => toggleObligation({ presetId })).then(
        (result) => result.ok,
      ),
    addCustomObligation: (): Promise<string | null> =>
      run("add", () => addCustomMutation({})).then((result) =>
        result.ok ? result.value : null,
      ),
    duplicateObligation: (id: string): Promise<string | null> =>
      run(`duplicate:${id}`, () =>
        duplicateMutation({ id: toObligationId(id) }),
      ).then((result) => (result.ok ? result.value : null)),
    removeObligation: (id: string) =>
      run(`remove:${id}`, () =>
        removeObligation({ id: toObligationId(id) }),
      ).then((result) => result.ok),
    renameObligation: (id: string, label: string) =>
      run(`label:${id}`, () =>
        renameMutation({ id: toObligationId(id), label }),
      ).then((result) => result.ok),
    setObligationAmount: (id: string, cents: Cents) =>
      run(`amount:${id}`, () =>
        setAmountMutation({ id: toObligationId(id), cents }),
      ).then((result) => result.ok),
    setObligationInterval: (id: string, unit: ObligationUnit, count: number) =>
      run(`interval:${id}`, () =>
        setIntervalMutation({ id: toObligationId(id), unit, count }),
      ).then((result) => result.ok),
    complete: (): Promise<number | null> =>
      run("complete", () => completeMutation({})).then((result) =>
        result.ok ? result.value : null,
      ),
    reset: () =>
      run("reset", () => resetMutation({})).then((result) => result.ok),
  };
}
