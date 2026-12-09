import { ConvexError } from "convex/values";

import type { QueryCtx, MutationCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import {
  isOwner,
  INVITE_CODE_ALPHABET,
  INVITE_CODE_LENGTH,
} from "./householdRules.ts";

// Helper identitas + keanggotaan. Semua query/mutation Convex wajib lewat sini
// supaya householdId TIDAK PERNAH diambil dari argumen klien.

/** Error logis dengan kode stabil; UI memetakan `data.code` ke teks Indonesia. */
export function logicalError(code: string): ConvexError<{ code: string }> {
  return new ConvexError({ code });
}

/** Identitas Clerk atau `null` bila belum siap — query tidak boleh throw. */
export async function getIdentityOrNull(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  return identity ?? null;
}

/** Dokumen membership untuk pengguna yang sedang login, atau `null`. */
export async function getMembershipOrNull(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"memberships"> | null> {
  const identity = await getIdentityOrNull(ctx);
  if (identity === null) return null;
  return await ctx.db
    .query("memberships")
    .withIndex("by_user", (q) => q.eq("clerkUserId", identity.subject))
    .unique();
}

type MemberGuard = {
  identity: NonNullable<Awaited<ReturnType<typeof getIdentityOrNull>>>;
  membership: Doc<"memberships">;
};

/** Wajib sudah login DAN punya membership; kalau tidak → NOT_A_MEMBER. */
export async function requireMember(
  ctx: QueryCtx | MutationCtx,
): Promise<MemberGuard> {
  const identity = await getIdentityOrNull(ctx);
  if (identity === null) {
    throw logicalError("NOT_A_MEMBER");
  }
  const membership = await getMembershipOrNull(ctx);
  if (membership === null) {
    throw logicalError("NOT_A_MEMBER");
  }
  return { identity, membership };
}

/** Wajib member dengan role owner; kalau bukan → OWNER_ONLY. */
export async function requireOwner(
  ctx: QueryCtx | MutationCtx,
): Promise<MemberGuard> {
  const { identity, membership } = await requireMember(ctx);
  if (!isOwner(membership.role)) {
    throw logicalError("OWNER_ONLY");
  }
  return { identity, membership };
}

// Kode undangan dibangkitkan dengan Web Crypto dari alfabet yang sama dengan
// aturan murni (tanpa I, O, 0, dan 1).

// Fail keras saat modul dimuat kalau Web Crypto tidak ada — jangan diam-diam
// memakai Math.random untuk kode undangan.
if (typeof globalThis.crypto?.getRandomValues !== "function") {
  throw new Error(
    "newInviteCode(): Web Crypto (crypto.getRandomValues) tidak tersedia di runtime ini.",
  );
}

/** Kode undangan baru: 8 karakter acak dari alfabet tanpa karakter ambigu. */
export function newInviteCode(): string {
  const bytes = new Uint8Array(INVITE_CODE_LENGTH);
  globalThis.crypto.getRandomValues(bytes);
  let code = "";
  for (const byte of bytes) {
    code += INVITE_CODE_ALPHABET[byte % INVITE_CODE_ALPHABET.length];
  }
  return code;
}
