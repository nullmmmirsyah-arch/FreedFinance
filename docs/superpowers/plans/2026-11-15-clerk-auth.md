# Clerk Auth Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the mock login with real Clerk auth: email + password sign-in, Google sign-in, and sign-up with name, email, password plus email-code verification.

**Architecture:** Custom flows on the existing design system. Clerk hooks (`useSignIn`, `useSignUp`, `useSSO`) drive four screen states; one thin hook (`useAuthUser`) is the only bridge from Clerk to the rest of the app, so screens stop owning auth state. Two new UI primitives (`Divider`, `GoogleMark`) plus a `surface` variant on `Button` keep the visual contract intact.

**Tech Stack:** Expo SDK 58, React Native 0.88, Expo Router, `@clerk/expo` 4.16.1, NativeWind v5, `react-native-svg`, `node --test`.

**Spec:** `docs/superpowers/specs/2026-11-15-clerk-auth-design.md`

## Global Constraints

- Money stays integer cents; unused in this work — do not alter `src/utils/currency.ts`.
- No hex literals, no arbitrary color classes, no `StyleSheet.create` in `src/app/**` or `src/components/**` (R3–R5). Colors come from `useThemeColors()` or token classes.
- New UI lives in `src/components/ui` and is exported from `src/components/ui/index.ts`.
- Do not edit `.env`, `.env.local`, `app.json`, or `convex/schema.ts`.
- `package.json` changes are limited to: `expo-secure-store`, `expo-auth-session`, and the `scripts.test` file list.
- Clerk instance: `app_3M8Hc4dRe6gGAtOTzhPlJVbm6mN`, development instance `ins_3M8Hc5Gn6ZNWXQPBipQFfdfWtp9`.
- `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` is already present; never print or commit it.
- Never generate the legacy Clerk pattern (`signIn.create()` + `prepareFirstFactor` + `setActive({ session })`). Use `signIn.password()`, `signUp.password()`, `signIn.finalize()`, `signUp.finalize()`, and `setActive` only for SSO.
- `maybeCompleteAuthSession()` is never called manually; `ClerkProvider` v4 does it.

## Review Focus

- **Bad credentials.** A wrong password or unknown email must show one Indonesian message and must not crash or log a raw Clerk error to the screen.
- **Password too short after the config change.** The minimum becomes 8; a 7-character password must produce "Password minimal 8 karakter." rather than a generic error.
- **Expired or wrong verification code.** The code step must keep the form usable, explain the problem, and offer "Kirim ulang kode".
- **Double tap on submit.** While `fetchStatus === "fetching"` the button is disabled/loading, so a second request is not sent.
- **Dismissed Google browser.** Closing the OAuth sheet returns `createdSessionId: null`; the screen must stay on the form without an error banner.
- **Whitespace in the name or email.** Emails are `trim()`-ed before every Clerk call; a name of only spaces keeps "Daftar" disabled.

Component-level tests are out of scope: the project has no React Native test harness, and adding one is a dependency change outside this plan's constraints. The last three lines above are enforced by explicit guards in the screen tasks and confirmed during manual verification.

---

### Task 1: Install Clerk peer dependencies

**Files:**
- Modify: `package.json` (dependencies, via `npx expo install`)

**Interfaces:**
- Produces: `expo-secure-store` resolvable by `@clerk/expo/token-cache`; `expo-auth-session` available as `import * as AuthSession from "expo-auth-session"`.

- [ ] **Step 1: Install both packages with the Expo-compatible resolver**

Run: `npx expo install expo-secure-store expo-auth-session`

Expected: both appear in `package.json` dependencies with SDK-58-compatible versions.

- [ ] **Step 2: Verify the native bundle now resolves the token cache**

Run: `npx expo export --platform ios`

Expected: export succeeds with no "Unable to resolve module expo-secure-store".

- [ ] **Step 3: Verify the web bundle still builds**

Run: `npx expo export --platform web`

Expected: export succeeds.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: add expo-secure-store and expo-auth-session for Clerk"
```

---

### Task 2: Map Clerk errors to Indonesian messages

**Files:**
- Create: `src/utils/authErrors.ts`
- Test: `__tests__/auth-errors.test.ts`
- Modify: `package.json` (`scripts.test`)

**Interfaces:**
- Produces: `getClerkErrorCode(error: unknown): string | null`, `describeAuthError(error: unknown): string`

- [ ] **Step 1: Write the failing test**

```ts
import assert from "node:assert/strict";
import test from "node:test";

import {
  describeAuthError,
  getClerkErrorCode,
} from "../src/utils/authErrors.ts";

test("reads the first Clerk error code", () => {
  assert.equal(
    getClerkErrorCode({ errors: [{ code: "form_password_incorrect" }] }),
    "form_password_incorrect",
  );
});

test("returns null for shapes that are not Clerk errors", () => {
  assert.equal(getClerkErrorCode(null), null);
  assert.equal(getClerkErrorCode("boom"), null);
  assert.equal(getClerkErrorCode({ errors: [] }), null);
  assert.equal(getClerkErrorCode({ errors: [{ code: 42 }] }), null);
});

test("explains a wrong password", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "form_password_incorrect" }] }),
    "Password salah. Coba lagi.",
  );
});

test("explains an unknown email", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "form_identifier_not_found" }] }),
    "Email belum terdaftar. Daftar dulu, ya.",
  );
});

test("explains a short password", () => {
  assert.equal(
    describeAuthError({
      errors: [{ code: "form_password_length_too_short" }],
    }),
    "Password minimal 8 karakter.",
  );
});

test("explains a leaked password", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "form_password_pwned" }] }),
    "Password ini pernah bocor di internet. Pakai password lain.",
  );
});

test("explains an invalid email", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "form_email_address_invalid" }] }),
    "Format email tidak valid.",
  );
});

test("explains an existing account", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "form_identifier_exists" }] }),
    "Email ini sudah terdaftar. Masuk saja.",
  );
});

test("explains a wrong verification code", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "form_code_incorrect" }] }),
    "Kode verifikasi salah.",
  );
});

test("explains an expired code", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "verification_expired" }] }),
    "Kode sudah kedaluwarsa. Kirim ulang kode baru.",
  );
});

test("explains rate limiting", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "too_many_requests" }] }),
    "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.",
  );
});

test("falls back for unknown or malformed errors", () => {
  assert.equal(
    describeAuthError({ errors: [{ code: "something_new" }] }),
    "Terjadi kesalahan. Coba lagi.",
  );
  assert.equal(describeAuthError(undefined), "Terjadi kesalahan. Coba lagi.");
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test __tests__/auth-errors.test.ts`

Expected: FAIL — cannot find module `../src/utils/authErrors.ts`.

- [ ] **Step 3: Implement `src/utils/authErrors.ts`**

`getClerkErrorCode` returns `errors[0].code` only when `error` is a non-null object, `errors` is a non-empty array, and the first entry's `code` is a string. `describeAuthError` maps these codes to the exact strings above and returns `"Terjadi kesalahan. Coba lagi."` otherwise. No imports from `@clerk/*` — the module must stay pure so `node --test` can load it.

- [ ] **Step 4: Register the test file**

In `package.json`, add `__tests__/auth-errors.test.ts` to the `scripts.test` file list, next to the other test files.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npm test`

Expected: all tests PASS, including the 12 new ones.

- [ ] **Step 6: Commit**

```bash
git add src/utils/authErrors.ts __tests__/auth-errors.test.ts package.json
git commit -m "feat: map Clerk errors to Indonesian messages"
```

---

### Task 3: Add Divider, GoogleMark, and the surface button variant

**Files:**
- Create: `src/components/ui/Divider.tsx`, `src/components/ui/GoogleMark.tsx`
- Modify: `src/components/ui/Button.tsx`, `src/components/ui/index.ts`, `src/app/styleguide.tsx`, `DESIGN.md`

**Interfaces:**
- Produces: `Divider({ label?: string; className?: string })`, `GoogleMark({ size?: number; className?: string })`, `ButtonVariant` now includes `"surface"`, `ButtonProps.leading?: ReactNode`.

- [ ] **Step 1: Implement `Divider`**

`src/components/ui/Divider.tsx` renders a `View` with `className="flex-row items-center gap-3"` plus the passed `className`; two `View` lines with `className="h-px flex-1 bg-border dark:bg-border-dark"`; when `label` is set, an `AppText variant="caption" tone="muted"` between them.

- [ ] **Step 2: Implement `GoogleMark`**

`src/components/ui/GoogleMark.tsx` imports `Svg, Path` from `react-native-svg` and `useThemeColors` from `@/hooks/useThemeColors`. It renders a single filled path of a Google "G" glyph with `fill={colors.foreground}` and `width`/`height` from `size` (default 18). No hex literal, no color prop in the public API.

- [ ] **Step 3: Extend `Button`**

In `src/components/ui/Button.tsx`:
- Add to `VARIANTS`: `surface: { container: "bg-surface-elevated border border-border dark:bg-surface-elevated-dark dark:border-border-dark", text: "default" }`.
- Add `leading?: ReactNode` to `ButtonProps` (import `type ReactNode` from `react`).
- Render `leading` before the label when `loading` is false; keep `iconLeft`/`iconRight` behavior unchanged.
- `contentColor` for `surface` follows `default` (`colors.foreground`).

- [ ] **Step 4: Export and show them**

Add `export * from "./Divider";` and `export * from "./GoogleMark";` to `src/components/ui/index.ts`. Add one entry each to `src/app/styleguide.tsx` (existing primitive section) so they render in the living style guide.

- [ ] **Step 5: Update the component table in `DESIGN.md`**

Add a `Divider` row (`label`, `className`) and a `GoogleMark` row (`size`). Extend the `Button` row with `variant` value `surface` and `leading`.

- [ ] **Step 6: Verify**

Run: `npm run check:design`
Expected: PASS, no R3/R4/R5 violations.

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Commit**

```bash
git add src/components/ui src/app/styleguide.tsx DESIGN.md
git commit -m "feat(ui): add Divider, GoogleMark, and surface button variant"
```

---

### Task 4: Add the `useAuthUser` bridge

**Files:**
- Create: `src/hooks/useAuthUser.ts`

**Interfaces:**
- Consumes: `useAuth()`, `useUser()` from `@clerk/expo`.
- Produces: `useAuthUser(): { isLoaded: boolean; isSignedIn: boolean; email: string; displayName: string; signOut: () => Promise<void> }`.

- [ ] **Step 1: Implement the hook**

Rules: `email` is `user?.primaryEmailAddress?.emailAddress ?? ""`. `displayName` is the first non-empty of `user.fullName`, `user.firstName`, `email`, then `"Akun"` (trim each). `isLoaded`/`isSignedIn`/`signOut` come from `useAuth()` unchanged.

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/hooks/useAuthUser.ts
git commit -m "feat(auth): add useAuthUser bridge hook"
```

---

### Task 5: Add the Google sign-in hook

**Files:**
- Create: `src/hooks/useGoogleSignIn.ts`

**Interfaces:**
- Consumes: `useSSO()` from `@clerk/expo`, `AuthSession.makeRedirectUri`, `describeAuthError` from Task 2.
- Produces: `useGoogleSignIn(): { signInWithGoogle: () => Promise<boolean>; pending: boolean; error: string | null }`. `true` means an active session was set.

- [ ] **Step 1: Implement the hook**

Rules:
- `redirectUrl` is passed only when `Platform.OS !== "web"`: `AuthSession.makeRedirectUri({ scheme: "freedfinance", path: "sso-callback" })`.
- Call `startSSOFlow({ strategy: "oauth_google", ...redirect })`.
- When `createdSessionId` is falsy (user dismissed the sheet), return `false` and leave `error` as `null`.
- When it is present, `await setActive({ session: createdSessionId })` and return `true`.
- On thrown errors, set `error = describeAuthError(thrown)` and return `false`.
- `pending` is `true` only while the flow is in flight; reset it in `finally`.
- On Android, warm the browser up on mount via `WebBrowser.warmUpAsync()` and cool down on unmount.

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/hooks/useGoogleSignIn.ts
git commit -m "feat(auth): add Google SSO hook"
```

---

### Task 6: Rewrite the login screen

**Files:**
- Modify: `src/app/login.tsx` (full rewrite)

**Interfaces:**
- Consumes: `useSignIn()`, `useGoogleSignIn()` (Task 5), `describeAuthError()` (Task 2), `Divider`/`GoogleMark`/`Button variant="surface"` (Task 3).

- [ ] **Step 1: Rewrite the form view**

Structure, top to bottom: existing brand block (`IconTile Leaf`, `Badge`, display title, caption) → `Card variant="elevated"` containing
1. `Button variant="surface" fullWidth leading={<GoogleMark />} loading={googlePending}` → "Masuk dengan Google"
2. `Divider label="atau"`
3. Email `Input` (`keyboardType="email-address"`, `autoCapitalize="none"`, `autoComplete="email"`, `leadingIcon={Mail}`)
4. Password `Input` with the existing eye toggle (`autoComplete="current-password"`)
5. `StatusBanner tone="warning"` when `error` is set
6. `Button fullWidth` "Masuk", `loading={fetchStatus === "fetching"}`, disabled when email or password is empty
→ below the card: `Button variant="ghost" fullWidth` "Belum punya akun? Daftar" pushing `/sign-up` → footer `ShieldCheck` caption.

Submit behavior: trim the email, then `await signIn.password({ emailAddress, password })`.
- `signIn.status === "complete"` → `await signIn.finalize()` → `router.replace("/")`.
- `signIn.status === "needs_client_trust"` → `await signIn.mfa.sendEmailCode()`, then set local state to the device-verification view.
- Any other status → `setError(describeAuthError(error))`.

Google press: `const ok = await signInWithGoogle(); if (ok) router.replace("/")`.

- [ ] **Step 2: Add the device-verification view**

Same file, rendered instead of the card when the local state says so: title "Verifikasi perangkat", caption showing the email, numeric code `Input`, primary "Verifikasi" (`signIn.mfa.verifyEmailCode({ code })`, then `finalize()` + `router.replace("/")` when `signIn.status === "complete"`, otherwise `describeAuthError`), ghost "Kirim ulang kode" (re-calls `signIn.mfa.sendEmailCode()`), ghost "Mulai ulang" (`signIn.reset()` and return to the form).

- [ ] **Step 3: Remove the mock remnants**

Delete `MOCK_EMAIL`, `MOCK_PASSWORD`, the mock credentials banner, both "Gunakan" buttons, the "Reset Auth (dev)" button, and the `useMockAuth` import.

- [ ] **Step 2: Verify the design guard and types**

Run: `npm run check:design`
Expected: PASS.

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Verify the route still bundles**

Run: `npx expo export --platform web`
Expected: export succeeds and includes the `/login` route.

- [ ] **Step 4: Commit**

```bash
git add src/app/login.tsx
git commit -m "feat(auth): rebuild login screen on Clerk"
```

---

### Task 7: Add the sign-up screen

**Files:**
- Create: `src/app/sign-up.tsx`

**Interfaces:**
- Consumes: `useSignUp()`, `describeAuthError()` (Task 2), `Divider` if used, existing `Input`/`Button`/`Card`/`Screen`.

- [ ] **Step 1: Build the form step**

Brand block (compact) → `Card` with `Input` "Nama" (`autoComplete="name"`), `Input` Email, `Input` Password (eye toggle, `autoComplete="new-password"`), `<View nativeID="clerk-captcha" />`, error `StatusBanner`, primary "Daftar" (`loading={fetchStatus === "fetching"}`, disabled when any field is blank after trim), ghost "Sudah punya akun? Masuk" → `/login`.

Submit: `signUp.password({ firstName: name.trim(), emailAddress: email.trim(), password })`; on success `await signUp.verifications.sendEmailCode()` and move to the code step; on error show `describeAuthError(error)`.

- [ ] **Step 2: Build the code step**

Title "Cek email Anda", caption naming the email, numeric `Input` for the code, primary "Buat akun":
- `await signUp.verifications.verifyEmailCode({ code })`
- when `signUp.status === "complete"` → `await signUp.finalize()` → `router.replace("/")`
- otherwise show `describeAuthError(error)`.

Ghost "Kirim ulang kode" re-sends; ghost "Ubah data" calls `signUp.reset()` and returns to the form step.

- [ ] **Step 2: Verify**

Run: `npm run check:design`
Expected: PASS.

Run: `npx tsc --noEmit`
Expected: no errors.

Run: `npx expo export --platform web`
Expected: export succeeds and includes the `/sign-up` route.

- [ ] **Step 3: Commit**

```bash
git add src/app/sign-up.tsx
git commit -m "feat(auth): add sign-up screen with email verification"
```

---

### Task 8: Swap the remaining screens to Clerk and delete the mock auth

**Files:**
- Modify: `src/app/_layout.tsx`, `src/app/index.tsx`, `src/app/home.tsx`, `src/app/onboarding.tsx`, `src/mocks/README.md`, `package.json` (`scripts.test`)
- Delete: `src/mocks/MockAuthProvider.tsx`, `src/mocks/mockAuth.ts`, `__tests__/mock-auth.test.ts`

**Interfaces:**
- Consumes: `useAuthUser()` (Task 4).

- [ ] **Step 1: Update the root layout**

Remove the `MockAuthProvider` import and wrapper; keep `ClerkProvider` → `MockConvexProvider` → `StatusBar` → `Stack`.

- [ ] **Step 2: Update the gate**

`src/app/index.tsx`: replace `useMockAuth` with `useAuthUser()`. Return `null` while `!isLoaded`, redirect to `/login` when `!isSignedIn`, then keep the existing `account` checks.

- [ ] **Step 3: Update home**

`src/app/home.tsx`: use `useAuthUser()` for `email` and `signOut`. Show `email || "Akun"` where the mock email was. `handleSignOut` becomes `await signOut(); router.replace("/login");`. Delete `handleResetAuth` and the "Reset Auth (dev)" button; keep "Reset Onboarding".

- [ ] **Step 4: Update onboarding**

`src/app/onboarding.tsx`: replace `const { user } = useMockAuth()` with `const { email } = useAuthUser()`. Replace `ownerEmail: user?.email ?? ""` with `ownerEmail: email`. Replace `{user?.email ?? "-"}` with `{email || "-"}`.

- [ ] **Step 5: Delete the mock auth module and update the docs**

Delete the three files. In `src/mocks/README.md`, change the swap table row to state that Clerk auth is now live and only `MockConvexProvider` remains mocked; drop the `resetAuth` line.

- [ ] **Step 6: Update the test list**

In `package.json`, remove `__tests__/mock-auth.test.ts` from `scripts.test`.

- [ ] **Step 7: Verify nothing still references mock auth**

Run: `rg "useMockAuth|MockAuthProvider|mockAuth" src __tests__`
Expected: no matches.

Run: `npm run verify`
Expected: design guard PASS, all tests PASS, `tsc --noEmit` clean.

Run: `npx expo export --platform web`
Expected: export succeeds.

- [ ] **Step 8: Commit**

```bash
git add -A src/app src/mocks __tests__ package.json
git commit -m "feat(auth): switch app to Clerk sessions and remove mock auth"
```

---

### Task 9: Configure the Clerk instance

**Files:** none (Clerk platform config via MCP)

**Interfaces:**
- Consumes: nothing from earlier tasks; unblocks manual verification.

- [ ] **Step 1: Preview the two config patches**

Call `patch_instance_config` with `dry_run: true` for:
```json
{ "user_model": { "first_name": { "enabled": true, "required": true } } }
```
and
```json
{ "auth_password": { "min_length": 8 } }
```
Expected: both previews succeed (`firstName` and `minLength8` were already validated during design).

- [ ] **Step 2: Apply the patches**

Re-run the same two calls without `dry_run`.

- [ ] **Step 3: Allowlist the native redirect URL**

Call `create_redirect_url` with `url: "freedfinance://sso-callback"`.
Expected: returns the created URL object. If it already exists, treat the error as success.

- [ ] **Step 4: Read back the instance config**

Call `get_instance_config` with `keys: ["user_model", "auth_password"]` and `list_redirect_urls`.

Expected: `first_name.enabled === true`, `first_name.required === true`, `auth_password.min_length === 8`, and `freedfinance://sso-callback` present.

- [ ] **Step 5: No commit** (no repository change)

---

### Task 10: Document and run the full verification

**Files:**
- Modify: `MEMORY.md`, `DESIGN.md` (only if a row from Task 3 is missing)

- [ ] **Step 1: Write the memory entry**

Add a dated section to `MEMORY.md`: what changed (mock auth removed, Clerk custom flows, new hooks and primitives), the Clerk config changes, the two new dependencies, and the exact verification results.

- [ ] **Step 2: Run the full suite**

Run: `npm run verify`
Expected: `check:design` PASS, all tests PASS, `tsc --noEmit` clean.

Run: `npx expo export --platform web`
Expected: export succeeds.

Run: `npx expo export --platform ios`
Expected: export succeeds (token cache resolves).

- [ ] **Step 3: Report the manual checks the user must run**

List these explicitly in the final report rather than claiming them: sign up with a real email and enter the code, sign in with password on a fresh session, sign in with Google, reload to confirm the session persists, and confirm "Keluar" returns to `/login`.

- [ ] **Step 4: Commit**

```bash
git add MEMORY.md DESIGN.md
git commit -m "docs: record Clerk auth integration"
```
