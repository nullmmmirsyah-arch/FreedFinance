import { query } from "./_generated/server";

import { getMembershipOrNull } from "./lib/access.ts";
import {
  monthlyEquivalentCents,
  sumObligations,
  calculateFreeSpending,
} from "./lib/money.ts";

// Query anggaran untuk layar utama. householdId diambil dari membership
// pemanggil; query kembalikan `null` bila belum ada keanggotaan (tidak pernah
// throw). Semua angka turunan dihitung saat dibaca — tidak ada yang disimpan.

export const current = query({
  args: {},
  handler: async (ctx) => {
    const membership = await getMembershipOrNull(ctx);
    if (membership === null) return null;

    const budget = await ctx.db
      .query("budgets")
      .withIndex("by_household", (q) =>
        q.eq("householdId", membership.householdId),
      )
      .unique();
    if (budget === null) return null;

    const rows = await ctx.db
      .query("obligations")
      .withIndex("by_household", (q) =>
        q.eq("householdId", membership.householdId),
      )
      .collect();
    rows.sort((a, b) => a.sortKey - b.sortKey);

    const obligations = rows.map((row) => ({
      id: row._id,
      presetId: row.presetId,
      label: row.label,
      amountCents: row.amountCents,
      intervalUnit: row.intervalUnit,
      intervalCount: row.intervalCount,
      sortKey: row.sortKey,
      monthlyEquivalentCents: monthlyEquivalentCents({
        amountCents: row.amountCents,
        intervalUnit: row.intervalUnit,
        intervalCount: row.intervalCount,
      }),
    }));

    const monthlyObligationCents = sumObligations(rows);
    const freeSpendingCents = calculateFreeSpending({
      incomeCents: budget.incomeCents,
      savingsCents: budget.savingsCents,
      obligations: rows,
    });

    return {
      budget: {
        incomeCents: budget.incomeCents,
        savingsCents: budget.savingsCents,
        completedAt: budget.completedAt,
      },
      obligations,
      freeSpendingCents,
      monthlyObligationCents,
    };
  },
});
