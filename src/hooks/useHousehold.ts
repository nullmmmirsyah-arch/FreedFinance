import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";

import { api } from "../../convex/_generated/api";

export type HouseholdView = FunctionReturnType<
  typeof api.households.current
>;

/**
 * Keanggotaan rumah tangga pemanggil. `data === undefined` saat loading,
 * `null` bila belum ada keanggotaan (atau identitas belum siap).
 */
export function useHousehold(): { data: HouseholdView | null | undefined } {
  const data = useQuery(api.households.current);
  return { data };
}
