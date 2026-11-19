import { mutation } from "./_generated/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";

import { logicalError, requireMember, requireOwner } from "./lib/access.ts";
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import {
  assertNonNegativeCents,
  assertInterval,
  calculateFreeSpending,
} from "./lib/money.ts";
import {
  decideToggle,
  nextSortKey,
  canAddObligation,
  validateLabel,
  obligationPayloadFromPreset,
} from "./lib/budgetRules.ts";
import { presetById } from "./lib/presets.ts";

// Mutation onboarding. Semua lewat requireMember/requireOwner dan ambil
// householdId dari membership — tidak pernah dari argumen klien. Validasi
// uang terjadi di batas tulisan (mutation), bukan di helper aritmetika.

const obligationArgs = { id: v.id("obligations") };
const centsArgs = { cents: v.number() };

/** Doc anggaran household; kode khusus bila invarian "satu doc per household" rusak. */
async function requireBudgetDoc(
  ctx: MutationCtx,
  householdId: Id<"households">,
): Promise<Doc<"budgets">> {
  const budget = await ctx.db
    .query("budgets")
    .withIndex("by_household", (q) => q.eq("householdId", householdId))
    .unique();
  if (budget === null) throw logicalError("BUDGET_NOT_FOUND");
  return budget;
}

/**
 * Doc kewajiban milik household pemanggil, atau `null`. `null` dipakai oleh
 * `duplicateObligation` agar tidak membocorkan keberadaan id milik orang lain;
 * pemanggil lain melempar NOT_FOUND.
 */
async function getOwnedObligationOrNull(
  ctx: MutationCtx,
  householdId: Id<"households">,
  id: Id<"obligations">,
): Promise<Doc<"obligations"> | null> {
  const doc = await ctx.db.get(id);
  if (doc === null || doc.householdId !== householdId) return null;
  return doc;
}

async function requireOwnedObligation(
  ctx: MutationCtx,
  householdId: Id<"households">,
  id: Id<"obligations">,
): Promise<Doc<"obligations">> {
  const doc = await getOwnedObligationOrNull(ctx, householdId, id);
  if (doc === null) throw logicalError("NOT_FOUND");
  return doc;
}

async function requireObligationRows(
  ctx: MutationCtx,
  householdId: Id<"households">,
): Promise<Doc<"obligations">[]> {
  return await ctx.db
    .query("obligations")
    .withIndex("by_household", (q) => q.eq("householdId", householdId))
    .collect();
}

export const setIncome = mutation({
  args: centsArgs,
  handler: async (ctx, args) => {
    const { membership } = await requireMember(ctx);
    assertNonNegativeCents(args.cents);
    const budget = await requireBudgetDoc(ctx, membership.householdId);
    await ctx.db.patch(budget._id, {
      incomeCents: args.cents,
      updatedAt: Date.now(),
    });
  },
});

export const setSavings = mutation({
  args: centsArgs,
  handler: async (ctx, args) => {
    const { membership } = await requireMember(ctx);
    assertNonNegativeCents(args.cents);
    const budget = await requireBudgetDoc(ctx, membership.householdId);
    await ctx.db.patch(budget._id, {
      savingsCents: args.cents,
      updatedAt: Date.now(),
    });
  },
});

export const toggleObligation = mutation({
  args: { presetId: v.string() },
  handler: async (ctx, args) => {
    const { membership } = await requireMember(ctx);
    const householdId = membership.householdId;

    // Nominal selalu dari preset kanonik — bukan dari client.
    const preset = presetById(args.presetId);
    if (preset === null) throw logicalError("NOT_FOUND");

    const rows = await requireObligationRows(ctx, householdId);
    // Proyeksi minimal untuk aturan murni (`ToggleRow` memakai `id`, bukan `_id`).
    const toggleRows = rows.map((row) => ({
      id: row._id,
      presetId: row.presetId,
      sortKey: row.sortKey,
    }));
    const decision = decideToggle(toggleRows, args.presetId);

    if (decision.action === "delete") {
      // id berasal dari `rows` sendiri, jadi aman sebagai Id<"obligations">.
      await ctx.db.delete(decision.id as Id<"obligations">);
      return;
    }

    if (!canAddObligation(rows.length)) throw logicalError("OBLIGATION_LIMIT");

    const now = Date.now();
    await ctx.db.insert("obligations", {
      householdId,
      ...obligationPayloadFromPreset(preset),
      sortKey: nextSortKey(toggleRows).sortKey,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const addCustomObligation = mutation({
  args: {},
  handler: async (ctx): Promise<Id<"obligations">> => {
    const { membership } = await requireMember(ctx);
    const householdId = membership.householdId;

    const rows = await requireObligationRows(ctx, householdId);
    const sortRows = rows.map((row) => ({
      id: row._id,
      sortKey: row.sortKey,
    }));
    if (!canAddObligation(rows.length)) throw logicalError("OBLIGATION_LIMIT");

    const now = Date.now();
    return await ctx.db.insert("obligations", {
      householdId,
      presetId: null,
      label: "",
      amountCents: 0,
      intervalUnit: "month",
      intervalCount: 1,
      sortKey: nextSortKey(sortRows).sortKey,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const duplicateObligation = mutation({
  args: obligationArgs,
  handler: async (ctx, args): Promise<Id<"obligations"> | null> => {
    const { membership } = await requireMember(ctx);
    const householdId = membership.householdId;

    // `null` untuk id yang tak ada ATAU milik household lain — tidak bocor.
    const source = await getOwnedObligationOrNull(ctx, householdId, args.id);
    if (source === null) return null;

    const rows = await requireObligationRows(ctx, householdId);
    // Proyeksi minimal untuk aturan murni (`SortKeyRow` memakai `id`, bukan `_id`).
    const sortRows = rows.map((row) => ({
      id: row._id,
      sortKey: row.sortKey,
    }));
    if (!canAddObligation(rows.length)) throw logicalError("OBLIGATION_LIMIT");

    const { sortKey, shiftIds } = nextSortKey(sortRows, args.id);
    const now = Date.now();

    // Geser baris yang tertabrak agar urutan tetap konsisten.
    for (const shiftId of shiftIds) {
      const row = rows.find((r) => r._id === shiftId);
      if (row === undefined) {
        throw new Error("Invariant: shift row missing during duplicate.");
      }
      await ctx.db.patch(row._id, { sortKey: row.sortKey + 1 });
    }

    return await ctx.db.insert("obligations", {
      householdId,
      presetId: source.presetId,
      label: source.label,
      amountCents: source.amountCents,
      intervalUnit: source.intervalUnit,
      intervalCount: source.intervalCount,
      sortKey,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const removeObligation = mutation({
  args: obligationArgs,
  handler: async (ctx, args) => {
    const { membership } = await requireMember(ctx);
    const doc = await requireOwnedObligation(
      ctx,
      membership.householdId,
      args.id,
    );
    await ctx.db.delete(doc._id);
  },
});

export const renameObligation = mutation({
  args: { ...obligationArgs, label: v.string() },
  handler: async (ctx, args) => {
    const { membership } = await requireMember(ctx);
    validateLabel(args.label); // tanpa trim, sesuai aturan label

    const doc = await requireOwnedObligation(
      ctx,
      membership.householdId,
      args.id,
    );
    await ctx.db.patch(doc._id, {
      label: args.label,
      updatedAt: Date.now(),
    });
  },
});

export const setObligationAmount = mutation({
  args: { ...obligationArgs, ...centsArgs },
  handler: async (ctx, args) => {
    const { membership } = await requireMember(ctx);
    assertNonNegativeCents(args.cents);

    const doc = await requireOwnedObligation(
      ctx,
      membership.householdId,
      args.id,
    );
    await ctx.db.patch(doc._id, {
      amountCents: args.cents,
      updatedAt: Date.now(),
    });
  },
});

export const setObligationInterval = mutation({
  args: {
    ...obligationArgs,
    unit: v.union(
      v.literal("week"),
      v.literal("month"),
      v.literal("year"),
    ),
    count: v.number(),
  },
  handler: async (ctx, args) => {
    const { membership } = await requireMember(ctx);
    assertInterval(args.unit, args.count);

    const doc = await requireOwnedObligation(
      ctx,
      membership.householdId,
      args.id,
    );
    await ctx.db.patch(doc._id, {
      intervalUnit: args.unit,
      intervalCount: args.count,
      updatedAt: Date.now(),
    });
  },
});

export const complete = mutation({
  args: {},
  handler: async (ctx) => {
    const { membership } = await requireMember(ctx);
    const householdId = membership.householdId;

    const budget = await requireBudgetDoc(ctx, householdId);
    const rows = await requireObligationRows(ctx, householdId);

    const freeSpendingCents = calculateFreeSpending({
      incomeCents: budget.incomeCents,
      savingsCents: budget.savingsCents,
      obligations: rows,
    });
    if (freeSpendingCents < 0) throw logicalError("NEGATIVE_FREE_SPENDING");

    // Idempoten: completedAt pertama tetap dipertahankan.
    if (budget.completedAt !== null) return budget.completedAt;

    const now = Date.now();
    await ctx.db.patch(budget._id, {
      completedAt: now,
      updatedAt: now,
    });
    return now;
  },
});

export const reset = mutation({
  args: {},
  handler: async (ctx) => {
    const { membership } = await requireOwner(ctx);
    const householdId = membership.householdId;

    const rows = await requireObligationRows(ctx, householdId);
    for (const row of rows) {
      await ctx.db.delete(row._id);
    }

    const budget = await requireBudgetDoc(ctx, householdId);
    await ctx.db.patch(budget._id, {
      incomeCents: 0,
      savingsCents: 0,
      completedAt: null,
      updatedAt: Date.now(),
    });
  },
});
