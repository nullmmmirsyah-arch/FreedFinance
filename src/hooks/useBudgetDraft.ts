import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { ObligationUnit } from "../../convex/lib/money";
import {
  calculateFreeSpending,
  monthlyEquivalentCents,
  sumObligations,
} from "../../convex/lib/money";
import {
  isOptimisticId,
  isStorableCents,
  mergeDraftField,
} from "../utils/budgetDraft";
import type { BudgetActions } from "./useBudgetActions";
import type { BudgetRow, BudgetView } from "./useBudget";

// Draft anggaran lokal. Setiap setter menulis nilai pending ke state lokal
// (angka di layar berubah saat mengetik) lalu menjadwalkan mutation dengan
// debounce 400 ms — satu timer per key (`income`, `savings`,
// `label:<id>`, `amount:<id>`, `interval:<id>`), timer sebelumnya untuk
// key yang sama dibatalkan. Pratinjau dihitung dengan helper murni yang
// sama dengan server, jadi angka saat mengetik = hasil akhir.

const DEBOUNCE_MS = 400;

type Pending<T> = { value: T } | null;

type ObligationPending = {
  label: Pending<string>;
  amountCents: Pending<number>;
  intervalUnit: Pending<ObligationUnit>;
  intervalCount: Pending<number>;
};

type DraftPendings = {
  income: Pending<number>;
  savings: Pending<number>;
  obligations: Record<string, ObligationPending>;
};

const EMPTY_OBLIGATION_PENDING: ObligationPending = {
  label: null,
  amountCents: null,
  intervalUnit: null,
  intervalCount: null,
};

const EMPTY_PENDINGS: DraftPendings = {
  income: null,
  savings: null,
  obligations: {},
};

function withFields(
  existing: ObligationPending | undefined,
  fields: Partial<ObligationPending>,
): ObligationPending {
  return { ...EMPTY_OBLIGATION_PENDING, ...existing, ...fields };
}

function fireAndForget(promise: Promise<unknown>): void {
  // Error sudah tercatat di state `error` useBudgetActions; di jalur
  // debounce/flush kita hanya mencegah unhandled rejection.
  promise.catch(() => undefined);
}

export function useBudgetDraft(
  view: BudgetView | null | undefined,
  actions: BudgetActions,
) {
  const [pendings, setPendings] = useState<DraftPendings>(EMPTY_PENDINGS);

  const timersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const sendsRef = useRef(new Map<string, () => void>());

  const schedule = useCallback((key: string, send: () => void) => {
    const timers = timersRef.current;
    const previous = timers.get(key);
    if (previous !== undefined) {
      clearTimeout(previous);
    }
    sendsRef.current.set(key, send);
    timers.set(
      key,
      setTimeout(() => {
        timers.delete(key);
        sendsRef.current.delete(key);
        send();
      }, DEBOUNCE_MS),
    );
  }, []);

  const flush = useCallback(() => {
    const timers = timersRef.current;
    const sends = sendsRef.current;
    for (const timer of timers.values()) {
      clearTimeout(timer);
    }
    timers.clear();
    const pendingSends = [...sends.values()];
    sends.clear();
    for (const send of pendingSends) {
      send();
    }
  }, []);

  // Unmount dan navigasi tidak boleh kehilangan ketukan terakhir.
  useEffect(() => {
    return () => {
      flush();
    };
  }, [flush]);

  // Setelah mutation sukses, draft lokal dilepas supaya nilai server berlaku
  // kembali — perubahan anggota lain tidak tertutup selamanya oleh draft kita.
  // Guard kesamaan nilai mencegah pelepasan keliru bila pengguna sudah
  // mengetik nilai berikutnya saat jawaban server datang.
  function releaseIncome(cents: number): void {
    setPendings((prev) =>
      prev.income?.value === cents ? { ...prev, income: null } : prev,
    );
  }

  function releaseSavings(cents: number): void {
    setPendings((prev) =>
      prev.savings?.value === cents ? { ...prev, savings: null } : prev,
    );
  }

  function releaseObligationField(
    id: string,
    field: "label" | "amountCents" | "intervalUnit" | "intervalCount",
    value: string | number,
  ): void {
    setPendings((prev) => {
      const existing = prev.obligations[id];
      const pending = existing?.[field];
      if (!existing || !pending || pending.value !== value) return prev;
      return {
        ...prev,
        obligations: {
          ...prev.obligations,
          [id]: { ...existing, [field]: null },
        },
      };
    });
  }

  function setIncome(cents: number): void {
    if (!isStorableCents(cents)) return;
    setPendings((prev) => ({ ...prev, income: { value: cents } }));
    schedule("income", () => {
      fireAndForget(
        actions.setIncome(cents).then((ok) => {
          if (ok) releaseIncome(cents);
        }),
      );
    });
  }

  function setSavings(cents: number): void {
    if (!isStorableCents(cents)) return;
    setPendings((prev) => ({ ...prev, savings: { value: cents } }));
    schedule(`savings`, () => {
      fireAndForget(
        actions.setSavings(cents).then((ok) => {
          if (ok) releaseSavings(cents);
        }),
      );
    });
  }

  function renameObligation(id: string, label: string): void {
    // Baris optimistis belum punya id server; kiriman ke id itu pasti ditolak.
    if (isOptimisticId(id)) return;
    setPendings((prev) => ({
      ...prev,
      obligations: {
        ...prev.obligations,
        [id]: withFields(prev.obligations[id], { label: { value: label } }),
      },
    }));
    schedule(`label:${id}`, () => {
      fireAndForget(
        actions.renameObligation(id, label).then((ok) => {
          if (ok) releaseObligationField(id, "label", label);
        }),
      );
    });
  }

  function setObligationAmount(id: string, cents: number): void {
    if (isOptimisticId(id)) return;
    if (!isStorableCents(cents)) return;
    setPendings((prev) => ({
      ...prev,
      obligations: {
        ...prev.obligations,
        [id]: withFields(prev.obligations[id], {
          amountCents: { value: cents },
        }),
      },
    }));
    schedule(`amount:${id}`, () => {
      fireAndForget(
        actions.setObligationAmount(id, cents).then((ok) => {
          if (ok) releaseObligationField(id, "amountCents", cents);
        }),
      );
    });
  }

  function setObligationInterval(
    id: string,
    unit: ObligationUnit,
    count: number,
  ): void {
    if (isOptimisticId(id)) return;
    setPendings((prev) => ({
      ...prev,
      obligations: {
        ...prev.obligations,
        [id]: withFields(prev.obligations[id], {
          intervalUnit: { value: unit },
          intervalCount: { value: count },
        }),
      },
    }));
    schedule(`interval:${id}`, () => {
      fireAndForget(
        actions.setObligationInterval(id, unit, count).then((ok) => {
          if (!ok) return;
          releaseObligationField(id, "intervalUnit", unit);
          releaseObligationField(id, "intervalCount", count);
        }),
      );
    });
  }

  /** Buang draft + timer satu baris, mis. sebelum baris itu dihapus. */
  function discardObligation(id: string): void {
    for (const key of [`label:${id}`, `amount:${id}`, `interval:${id}`]) {
      const timer = timersRef.current.get(key);
      if (timer !== undefined) clearTimeout(timer);
      timersRef.current.delete(key);
      sendsRef.current.delete(key);
    }
    setPendings((prev) => {
      if (prev.obligations[id] === undefined) return prev;
      const obligations = { ...prev.obligations };
      delete obligations[id];
      return { ...prev, obligations };
    });
  }

  const incomeCents = mergeDraftField(
    view?.budget.incomeCents ?? 0,
    pendings.income,
  );
  const savingsCents = mergeDraftField(
    view?.budget.savingsCents ?? 0,
    pendings.savings,
  );

  const obligations = useMemo<BudgetRow[]>(() => {
    const rows = view?.obligations ?? [];
    return rows.map((row) => {
      const pending = pendings.obligations[row.id];
      const label = mergeDraftField(row.label, pending?.label ?? null);
      const amountCents = mergeDraftField(
        row.amountCents,
        pending?.amountCents ?? null,
      );
      const intervalUnit = mergeDraftField(
        row.intervalUnit,
        pending?.intervalUnit ?? null,
      );
      const intervalCount = mergeDraftField(
        row.intervalCount,
        pending?.intervalCount ?? null,
      );
      return {
        ...row,
        label,
        amountCents,
        intervalUnit,
        intervalCount,
        monthlyEquivalentCents: monthlyEquivalentCents({
          amountCents,
          intervalUnit,
          intervalCount,
        }),
      };
    });
  }, [view, pendings]);

  const monthlyObligationCents = useMemo(
    () => sumObligations(obligations),
    [obligations],
  );

  const freeSpendingCents = useMemo(
    () =>
      calculateFreeSpending({ incomeCents, savingsCents, obligations }),
    [incomeCents, savingsCents, obligations],
  );

  return {
    incomeCents,
    savingsCents,
    obligations,
    freeSpendingCents,
    monthlyObligationCents,
    setIncome,
    setSavings,
    renameObligation,
    setObligationAmount,
    setObligationInterval,
    discardObligation,
    flush,
  };
}
