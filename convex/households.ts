import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import type { MutationCtx } from "./_generated/server";

import {
  logicalError,
  getIdentityOrNull,
  getMembershipOrNull,
  requireMember,
  requireOwner,
  newInviteCode,
} from "./lib/access.ts";
import {
  canJoin,
  canLeave,
  isValidInviteCode,
  normalizeInviteCode,
} from "./lib/householdRules.ts";

// API publik keanggotaan rumah tangga. householdId SELALU diambil dari
// membership pemanggil — tidak pernah dari argumen klien. Query kembalikan
// `null` bila identitas belum siap; hanya mutation yang melempar error logis.

const MAX_INVITE_ATTEMPTS = 5;

const inviteArgs = { code: v.string() };
const nameArgs = { name: v.string() };

/** Kode baru yang belum dipakai household lain, atau lempar INVITE_CODE_COLLISION. */
async function uniqueInviteCode(ctx: MutationCtx): Promise<string> {
  for (let attempt = 0; attempt < MAX_INVITE_ATTEMPTS; attempt++) {
    const code = newInviteCode();
    const taken = await ctx.db
      .query("households")
      .withIndex("by_invite_code", (q) => q.eq("inviteCode", code))
      .unique();
    if (taken === null) return code;
  }
  throw logicalError("INVITE_CODE_COLLISION");
}

export const current = query({
  args: {},
  handler: async (ctx) => {
    const identity = await getIdentityOrNull(ctx);
    if (identity === null) return null;
    const membership = await getMembershipOrNull(ctx);
    if (membership === null) return null;

    const household = await ctx.db.get(membership.householdId);
    if (household === null) return null;

    const members = await ctx.db
      .query("memberships")
      .withIndex("by_household", (q) =>
        q.eq("householdId", membership.householdId),
      )
      .collect();
    members.sort((a, b) => a.joinedAt - b.joinedAt);

    return {
      household: {
        id: household._id,
        name: household.name,
        inviteCode: household.inviteCode,
        createdAt: household.createdAt,
      },
      role: membership.role,
      members: members.map((m) => ({
        userId: m.clerkUserId,
        displayName: m.displayName,
        email: m.email ?? null,
        role: m.role,
      })),
    };
  },
});

export const create = mutation({
  args: nameArgs,
  handler: async (ctx, args) => {
    // Idempoten: yang sudah punya rumah tangga kembali ke rumahnya sendiri.
    const existing = await getMembershipOrNull(ctx);
    if (existing !== null) return existing.householdId;

    const identity = await getIdentityOrNull(ctx);
    if (identity === null) throw logicalError("NOT_A_MEMBER");

    const now = Date.now();
    const trimmed = args.name.trim();
    const name = trimmed.length === 0 ? "Keluarga Saya" : trimmed;
    if (name.length > 40) throw logicalError("INVALID_HOUSEHOLD_NAME");

    const inviteCode = await uniqueInviteCode(ctx);
    const householdId = await ctx.db.insert("households", {
      name,
      inviteCode,
      createdByClerkId: identity.subject,
      createdAt: now,
    });

    await ctx.db.insert("memberships", {
      householdId,
      clerkUserId: identity.subject,
      email:
        typeof identity.email === "string" && identity.email.length > 0
          ? identity.email
          : undefined,
      displayName: identity.name ?? identity.givenName ?? "Anggota",
      role: "owner",
      joinedAt: now,
    });

    // Anggaran awal: belum diisi (0/0, belum selesai onboarding).
    await ctx.db.insert("budgets", {
      householdId,
      incomeCents: 0,
      savingsCents: 0,
      completedAt: null,
      updatedAt: now,
    });

    return householdId;
  },
});

export const join = mutation({
  args: inviteArgs,
  handler: async (ctx, args) => {
    const identity = await getIdentityOrNull(ctx);
    if (identity === null) throw logicalError("NOT_A_MEMBER");

    const existing = await getMembershipOrNull(ctx);
    if (existing !== null) throw logicalError("ALREADY_IN_HOUSEHOLD");

    const code = normalizeInviteCode(args.code);
    const household = await ctx.db
      .query("households")
      .withIndex("by_invite_code", (q) => q.eq("inviteCode", code))
      .unique();
    if (household === null || !isValidInviteCode(code)) {
      throw logicalError("INVALID_CODE");
    }

    const members = await ctx.db
      .query("memberships")
      .withIndex("by_household", (q) => q.eq("householdId", household._id))
      .collect();
    if (!canJoin(members.length)) throw logicalError("FULL_HOUSEHOLD");

    const displayName = identity.name ?? identity.givenName ?? "Anggota";
    const email =
      typeof identity.email === "string" && identity.email.length > 0
        ? identity.email
        : undefined;

    await ctx.db.insert("memberships", {
      householdId: household._id,
      clerkUserId: identity.subject,
      email,
      displayName,
      role: "member",
      joinedAt: Date.now(),
    });

    return household._id;
  },
});

export const rename = mutation({
  args: nameArgs,
  handler: async (ctx, args) => {
    const { membership } = await requireOwner(ctx);
    const name = args.name.trim();
    if (name.length < 1 || name.length > 40) {
      throw logicalError("INVALID_HOUSEHOLD_NAME");
    }
    await ctx.db.patch(membership.householdId, { name });
    return membership.householdId;
  },
});

export const rotateInviteCode = mutation({
  args: {},
  handler: async (ctx) => {
    const { membership } = await requireOwner(ctx);
    const code = await uniqueInviteCode(ctx);
    await ctx.db.patch(membership.householdId, { inviteCode: code });
    return code;
  },
});

export const leave = mutation({
  args: {},
  handler: async (ctx) => {
    const { membership } = await requireMember(ctx);
    // Owner tidak punya tombol keluar; server tetap jadi garda terakhir.
    if (!canLeave(membership.role)) throw logicalError("OWNER_ONLY");
    await ctx.db.delete(membership._id);
    return membership.householdId;
  },
});
