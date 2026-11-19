import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  households: defineTable({
    name: v.string(), // 1..40 karakter (trim)
    inviteCode: v.string(), // 8 karakter, unik
    createdByClerkId: v.string(),
    createdAt: v.number(),
  }).index("by_invite_code", ["inviteCode"]),

  memberships: defineTable({
    householdId: v.id("households"),
    clerkUserId: v.string(),
    email: v.optional(v.string()),
    displayName: v.string(),
    role: v.union(v.literal("owner"), v.literal("member")),
    joinedAt: v.number(),
  })
    .index("by_user", ["clerkUserId"])
    .index("by_household", ["householdId"]),

  budgets: defineTable({
    householdId: v.id("households"),
    incomeCents: v.number(),
    savingsCents: v.number(),
    completedAt: v.union(v.number(), v.null()),
    updatedAt: v.number(),
  }).index("by_household", ["householdId"]),

  obligations: defineTable({
    householdId: v.id("households"),
    presetId: v.union(v.string(), v.null()),
    label: v.string(),
    amountCents: v.number(),
    intervalUnit: v.union(
      v.literal("week"),
      v.literal("month"),
      v.literal("year"),
    ),
    intervalCount: v.number(),
    sortKey: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_household", ["householdId"]),
});
