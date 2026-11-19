import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";

import { api } from "../../convex/_generated/api";

export type BudgetView = NonNullable<
  FunctionReturnType<typeof api.budget.current>
>;

export type BudgetRow = BudgetView["obligations"][number];

/**
 * Anggaran household pemanggil beserta kewajiban dan angka turunannya.
 * `data === undefined` saat loading, `null` bila belum ada keanggotaan
 * atau anggaran belum dibuat.
 */
export function useBudget(): { data: BudgetView | null | undefined } {
  const data = useQuery(api.budget.current);
  return { data };
}
