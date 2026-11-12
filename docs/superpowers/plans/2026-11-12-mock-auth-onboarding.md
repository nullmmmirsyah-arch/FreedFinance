# Mock Auth + Onboarding (MDD) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Alur login mock + wizard onboarding 6 langkah yang menghitung Uang Bebas dalam integer sen, dengan seluruh state di `src/mocks/` agar mudah diganti Clerk + Convex.

**Architecture:** Store React-free (`MockConvexStore`) menjadi satu-satunya sumber state bisnis; provider React hanya membungkusnya dengan `useSyncExternalStore`. Tiga route tipis (`login`, `onboarding`, `home`) plus `index` sebagai gate, semuanya mengonsumsi hook adapter sehingga swap ke Convex hanya mengganti provider dan isi hook.

**Tech Stack:** Expo SDK 58, expo-router, NativeWind v5 (CSS-first), React 19, TypeScript strict, `node --test` (Node 24 type stripping).

**Spec:** `docs/superpowers/specs/2026-11-12-mock-auth-onboarding-design.md`

## Global Constraints

- Semua nominal uang adalah **integer sen** (`Rp 4.350.000` = `435_000_000`); dilarang float untuk uang, di tipe maupun kalkulasi.
- Format uang hanya lewat `src/utils/currency.ts` (`formatIDR`, `parseIDRToCents`); tidak ada pembagian 100 di layar.
- UI hanya disusun dari `src/components/ui` (AppText, Button, Card, Chip, Input, ProgressBar, Screen, StatusBanner, Stepper, FreeSpendingCard). Tidak ada komponen primitif baru.
- Setiap teks nominal memakai `AppText ... tabular` atau komponen nominal yang sudah tabular.
- Dilarang: hex literal, arbitrary color class (`bg-[#…]`), `StyleSheet.create`, `font-bold`/`font-semibold`/`font-sans`.
- Tidak ada `tailwind.config.js`; token hanya di `global.css` + `src/constants/theme.ts`.
- `ProgressBar.value` adalah persen (0–100), bukan uang.
- Tidak ada dependency baru. Tidak menyentuh `convex/schema.ts`, `.env*`, `app.json`.
- Kredensial mock: `test@freedfinance.com` / `password123`; email case-insensitive dan di-trim.
- Test baru harus ikut `npm test`; daftar file eksplisit (bukan glob) karena Windows.
- Verifikasi akhir: `npm run verify` (check:design + test + tsc).

## Review Focus

1. **Uang Bebas negatif** (kewajiban + tabungan > pemasukan): langkah berikutnya harus terkunci dan `StatusBanner` warning muncul; `completeOnboarding` harus menolak. Test di Task 1 dan Task 2.
2. **Double tap "Buat Akun" / wizard ter-mount ulang**: account tidak boleh terduplikasi atau `createdAt` tertimpa. Test di Task 2.
3. **Float masuk lewat jalur programatik atau preset salah**: harus `RangeError`, bukan pembulatan diam-diam. Test di Task 1 dan Task 2.
4. **Email beda kapital / berspasi** (` Test@FreedFinance.com `): harus tetap login. Test di Task 3.
5. **Reload di tengah wizard** (state memori hilang): gate harus mengarahkan ulang tanpa crash/loop. Cek manual di Task 4.

---

### Task 1: Tipe, kalkulasi uang, preset, dan test runner

**Files:**
- Create: `src/mocks/types.ts`
- Create: `src/mocks/onboardingMath.ts`
- Create: `src/mocks/onboardingPresets.ts`
- Create: `__tests__/onboarding-math.test.ts`
- Modify: `package.json:54`
- Modify: `docs/superpowers/specs/2026-11-12-mock-auth-onboarding-design.md` (§10, samakan perintah test)

**Interfaces:**
- Produces:
  - `type Cents = number`
  - `type Obligation = { id: string; label: string; amountCents: Cents }`
  - `type OnboardingDraft = { incomeCents: Cents; obligations: Obligation[]; savingsCents: Cents }`
  - `type Account = { id: string; name: string; ownerEmail: string; createdAt: number }`
  - `type MockState = { draft: OnboardingDraft; account: Account | null; completedAt: number | null }`
  - `sumObligations(obligations: Obligation[]): Cents`
  - `calculateFreeSpending(draft: OnboardingDraft): Cents`
  - `type ObligationPreset = { id: string; label: string; amountCents: Cents }`
  - `OBLIGATION_PRESETS: ObligationPreset[]`

- [ ] **Step 1: Write the failing test**

Create `__tests__/onboarding-math.test.ts`:

```ts
import assert from "node:assert/strict";
import test from "node:test";

import {
  calculateFreeSpending,
  sumObligations,
} from "../src/mocks/onboardingMath.ts";
import { OBLIGATION_PRESETS } from "../src/mocks/onboardingPresets.ts";

const listrik = { id: "listrik", label: "Listrik", amountCents: 30_000_000 };

test("sums obligations", () => {
  assert.equal(
    sumObligations([listrik, { ...listrik, id: "air", amountCents: 15_000_000 }]),
    45_000_000,
  );
});

test("sums empty obligations to zero", () => {
  assert.equal(sumObligations([]), 0);
});

test("free spending subtracts obligations and savings", () => {
  assert.equal(
    calculateFreeSpending({
      incomeCents: 50_000_000,
      obligations: [listrik],
      savingsCents: 2_000_000,
    }),
    18_000_000,
  );
});

test("free spending can go negative", () => {
  assert.equal(
    calculateFreeSpending({
      incomeCents: 1_000_000,
      obligations: [listrik],
      savingsCents: 0,
    }),
    -29_000_000,
  );
});

test("handles billions of cents", () => {
  assert.equal(
    calculateFreeSpending({
      incomeCents: 1_000_000_000_000,
      obligations: [{ ...listrik, amountCents: 250_000_000_000 }],
      savingsCents: 250_000_000_000,
    }),
    500_000_000_000,
  );
});

test("rejects float income", () => {
  assert.throws(
    () =>
      calculateFreeSpending({
        incomeCents: 10.5,
        obligations: [],
        savingsCents: 0,
      }),
    RangeError,
  );
});

test("rejects float savings", () => {
  assert.throws(
    () =>
      calculateFreeSpending({
        incomeCents: 10,
        obligations: [],
        savingsCents: 0.5,
      }),
    RangeError,
  );
});

test("rejects float obligation amount", () => {
  assert.throws(
    () =>
      calculateFreeSpending({
        incomeCents: 10,
        obligations: [{ ...listrik, amountCents: 10.5 }],
        savingsCents: 0,
      }),
    RangeError,
  );
});

test("presets are integer cents and unique", () => {
  const ids = new Set(OBLIGATION_PRESETS.map((preset) => preset.id));
  assert.equal(ids.size, OBLIGATION_PRESETS.length);
  for (const preset of OBLIGATION_PRESETS) {
    assert.ok(Number.isInteger(preset.amountCents));
    assert.ok(preset.amountCents > 0);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test __tests__/onboarding-math.test.ts`
Expected: FAIL — `Cannot find module '.../src/mocks/onboardingMath.ts'`.

- [ ] **Step 3: Implement types, math, and presets**

`src/mocks/types.ts` — persis seperti blok Interfaces di atas.

`src/mocks/onboardingMath.ts`:

```ts
import type { Cents, Obligation, OnboardingDraft } from "./types";

function assertCents(cents: number): void {
  if (!Number.isInteger(cents)) {
    throw new RangeError("Money must be an integer number of cents.");
  }
}

export function sumObligations(obligations: Obligation[]): Cents {
  return obligations.reduce((total, obligation) => {
    assertCents(obligation.amountCents);
    return total + obligation.amountCents;
  }, 0);
}

export function calculateFreeSpending(draft: OnboardingDraft): Cents {
  assertCents(draft.incomeCents);
  assertCents(draft.savingsCents);
  return draft.incomeCents - sumObligations(draft.obligations) - draft.savingsCents;
}
```

`src/mocks/onboardingPresets.ts` — nominal bulanan; Rp 300.000 = `30_000_000` sen:

```ts
import type { ObligationPreset } from "./types";

export const OBLIGATION_PRESETS: ObligationPreset[] = [
  { id: "listrik", label: "Listrik", amountCents: 30_000_000 },
  { id: "air", label: "Air", amountCents: 15_000_000 },
  { id: "internet", label: "Internet", amountCents: 35_000_000 },
  { id: "sewa", label: "Sewa / Kos", amountCents: 150_000_000 },
  { id: "transport", label: "Transport", amountCents: 60_000_000 },
  { id: "cicilan", label: "Cicilan", amountCents: 120_000_000 },
  { id: "dapur", label: "Belanja Dapur", amountCents: 100_000_000 },
  { id: "pendidikan", label: "Pendidikan", amountCents: 50_000_000 },
];
```

- [ ] **Step 4: Register new test files and run the suite**

Change `package.json:54` to the explicit list (keep existing order, append new files as they arrive):

```json
"test": "node --test __tests__/currency.test.ts __tests__/onboarding-math.test.ts __tests__/check-design.test.mjs __tests__/dark-mode.test.mjs"
```

Update the spec §10 sentence about glob to name this explicit list (Windows menghindari perilaku glob shell).

Run: `npm test`
Expected: PASS for currency + onboarding-math + guard + dark-mode.

- [ ] **Step 5: Commit**

```bash
git add src/mocks/types.ts src/mocks/onboardingMath.ts src/mocks/onboardingPresets.ts __tests__/onboarding-math.test.ts package.json docs/superpowers/specs/2026-11-12-mock-auth-onboarding-design.md
git commit -m "feat(mocks): add integer-cents onboarding math and presets"
```

---

### Task 2: React-free mock Convex store

**Files:**
- Create: `src/mocks/MockConvexStore.ts`
- Create: `__tests__/mock-store.test.ts`
- Modify: `package.json:54`

**Interfaces:**
- Consumes: Task 1 types, `calculateFreeSpending`, `OBLIGATION_PRESETS`.
- Produces:
  - `type MockConvexStore = { getSnapshot(): MockState; subscribe(listener: () => void): () => void; setIncome(cents: Cents): void; toggleObligation(preset: ObligationPreset): void; setSavings(cents: Cents): void; completeOnboarding(input: { name: string; ownerEmail: string }): Account; resetOnboarding(): void }`
  - `createMockConvexStore(): MockConvexStore`
  - `mockConvexStore: MockConvexStore` (singleton)

- [ ] **Step 1: Write the failing test**

Create `__tests__/mock-store.test.ts`:

```ts
import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";

import { createMockConvexStore } from "../src/mocks/MockConvexStore.ts";
import { OBLIGATION_PRESETS } from "../src/mocks/onboardingPresets.ts";

const listrik = OBLIGATION_PRESETS[0];
const internet = OBLIGATION_PRESETS[2];
let store = createMockConvexStore();

beforeEach(() => {
  store = createMockConvexStore();
});

test("starts empty", () => {
  const state = store.getSnapshot();
  assert.equal(state.draft.incomeCents, 0);
  assert.deepEqual(state.draft.obligations, []);
  assert.equal(state.draft.savingsCents, 0);
  assert.equal(state.account, null);
  assert.equal(state.completedAt, null);
});

test("snapshot reference is stable until a mutation", () => {
  const first = store.getSnapshot();
  assert.equal(store.getSnapshot(), first);
  store.setIncome(1_000_000);
  assert.notEqual(store.getSnapshot(), first);
});

test("notifies subscribers and stops after unsubscribe", () => {
  let calls = 0;
  const unsubscribe = store.subscribe(() => {
    calls += 1;
  });
  store.setIncome(1_000_000);
  assert.equal(calls, 1);
  unsubscribe();
  store.setIncome(2_000_000);
  assert.equal(calls, 1);
});

test("toggling a preset adds then removes it", () => {
  store.toggleObligation(listrik);
  assert.deepEqual(store.getSnapshot().draft.obligations, [listrik]);
  store.toggleObligation(listrik);
  assert.deepEqual(store.getSnapshot().draft.obligations, []);
});

test("rejects float income and savings", () => {
  assert.throws(() => store.setIncome(10.5), RangeError);
  assert.throws(() => store.setSavings(10.5), RangeError);
});

test("completeOnboarding creates an account with a trimmed name", () => {
  store.setIncome(100_000_000);
  store.toggleObligation(listrik);
  store.setSavings(10_000_000);

  const account = store.completeOnboarding({
    name: "  Akun Utama  ",
    ownerEmail: "test@freedfinance.com",
  });

  assert.equal(account.name, "Akun Utama");
  assert.equal(account.ownerEmail, "test@freedfinance.com");
  assert.ok(Number.isInteger(account.createdAt));
  assert.equal(store.getSnapshot().account, account);
  assert.equal(store.getSnapshot().completedAt, account.createdAt);
});

test("empty account name falls back to Akun Utama", () => {
  store.setIncome(10_000_000);
  const account = store.completeOnboarding({
    name: "   ",
    ownerEmail: "test@freedfinance.com",
  });
  assert.equal(account.name, "Akun Utama");
});

test("completeOnboarding is idempotent", () => {
  store.setIncome(10_000_000);
  const first = store.completeOnboarding({
    name: "Akun Utama",
    ownerEmail: "test@freedfinance.com",
  });
  store.setIncome(99_000_000);
  const second = store.completeOnboarding({
    name: "Akun Lain",
    ownerEmail: "other@freedfinance.com",
  });
  assert.equal(second, first);
  assert.equal(store.getSnapshot().account?.name, "Akun Utama");
});

test("completeOnboarding refuses negative free spending", () => {
  store.setIncome(1_000_000);
  store.toggleObligation(internet);
  assert.throws(
    () =>
      store.completeOnboarding({
        name: "Akun Utama",
        ownerEmail: "test@freedfinance.com",
      }),
    RangeError,
  );
  assert.equal(store.getSnapshot().account, null);
});

test("resetOnboarding clears account and draft", () => {
  store.setIncome(10_000_000);
  store.completeOnboarding({
    name: "Akun Utama",
    ownerEmail: "test@freedfinance.com",
  });
  store.resetOnboarding();

  const state = store.getSnapshot();
  assert.equal(state.account, null);
  assert.equal(state.completedAt, null);
  assert.equal(state.draft.incomeCents, 0);
  assert.deepEqual(state.draft.obligations, []);
  assert.equal(state.draft.savingsCents, 0);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test __tests__/mock-store.test.ts`
Expected: FAIL — `Cannot find module '.../src/mocks/MockConvexStore.ts'`.

- [ ] **Step 3: Implement `src/mocks/MockConvexStore.ts`**

Aturan implementasi:
- `let state: MockState = initialState()`; `const listeners = new Set<() => void>()`.
- `setState(next)` hanya mengganti referensi + emit bila `next !== state`.
- `setIncome` / `setSavings` memakai `assertCents` (integer, `RangeError`).
- `toggleObligation(preset)` menambah/menghapus berdasarkan `preset.id`, lalu emit.
- `completeOnboarding({ name, ownerEmail })`: bila `state.account` sudah ada → kembalikan account lama **tanpa emit**; panggil `calculateFreeSpending` (melempar bila float) dan lempar `RangeError("Uang bebas tidak boleh negatif.")` bila < 0; nama `trim()` kosong → `"Akun Utama"`; `createdAt = Date.now()`; id `acc_${createdAt}_${++sequence}`; simpan account + `completedAt`, emit, kembalikan account.
- `resetOnboarding()` membuat state awal baru (draft baru, account `null`), emit.
- `createMockConvexStore()` mengembalikan objek baru dengan closure state sendiri (test butuh isolasi); `export const mockConvexStore = createMockConvexStore()`.

- [ ] **Step 4: Register test and run it**

Append `__tests__/mock-store.test.ts` to `package.json:54` list. Run:

`node --test __tests__/mock-store.test.ts`
Expected: PASS (10 tests).

Then `npm test` → semua PASS.

- [ ] **Step 5: Commit**

```bash
git add src/mocks/MockConvexStore.ts __tests__/mock-store.test.ts package.json
git commit -m "feat(mocks): add react-free convex store with integer guard"
```

---

### Task 3: Auth logic and provider

**Files:**
- Create: `src/mocks/mockAuth.ts`
- Create: `src/mocks/MockAuthProvider.tsx`
- Create: `__tests__/mock-auth.test.ts`
- Modify: `package.json:54`

**Interfaces:**
- Consumes: `mockConvexStore.resetOnboarding()` dari Task 2.
- Produces:
  - `MOCK_CREDENTIALS = { email: "test@freedfinance.com", password: "password123" }`
  - `type MockSignInResult = { ok: true; email: string } | { ok: false; error: string }`
  - `checkMockCredentials(email: string, password: string): MockSignInResult`
  - `MockAuthProvider({ children }: { children: ReactNode })`
  - `useMockAuth(): { isSignedIn: boolean; user: { email: string } | null; signIn(email: string, password: string): MockSignInResult; signOut(): void; resetAuth(): void }`

- [ ] **Step 1: Write the failing test**

Create `__tests__/mock-auth.test.ts`:

```ts
import assert from "node:assert/strict";
import test from "node:test";

import {
  MOCK_CREDENTIALS,
  checkMockCredentials,
} from "../src/mocks/mockAuth.ts";

test("accepts the mock credentials", () => {
  const result = checkMockCredentials(
    MOCK_CREDENTIALS.email,
    MOCK_CREDENTIALS.password,
  );
  assert.deepEqual(result, { ok: true, email: MOCK_CREDENTIALS.email });
});

test("trims and lower-cases the email", () => {
  const result = checkMockCredentials(
    "  Test@FreedFinance.com ",
    MOCK_CREDENTIALS.password,
  );
  assert.deepEqual(result, { ok: true, email: MOCK_CREDENTIALS.email });
});

test("rejects a wrong password", () => {
  const result = checkMockCredentials(MOCK_CREDENTIALS.email, "salah");
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error, "Email atau password salah.");
  }
});

test("rejects a wrong email", () => {
  assert.equal(
    checkMockCredentials("lain@freedfinance.com", MOCK_CREDENTIALS.password).ok,
    false,
  );
});

test("rejects empty fields", () => {
  assert.equal(checkMockCredentials("", "").ok, false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test __tests__/mock-auth.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/mocks/mockAuth.ts`**

Rules: `email.trim().toLowerCase() === MOCK_CREDENTIALS.email` dan password persis; selain itu `{ ok: false, error: "Email atau password salah." }`. Sukses mengembalikan email yang sudah dinormalisasi.

- [ ] **Step 4: Implement `src/mocks/MockAuthProvider.tsx`**

- Context value disimpan di `useState` (`isSignedIn`, `user`), fungsi dibungkus `useCallback`.
- `signIn` memanggil `checkMockCredentials`; sukses → set user + `isSignedIn = true`, kembalikan hasil.
- `signOut` → user `null`, `isSignedIn = false`, **tidak** menghapus data onboarding.
- `resetAuth` → `signOut()` + `mockConvexStore.resetOnboarding()`.
- `useMockAuth()` melempar error jelas bila dipakai di luar provider.

- [ ] **Step 5: Register test and verify**

Append `__tests__/mock-auth.test.ts` to `package.json:54`. Run:

`npm test`
Expected: PASS semua.
`npx tsc --noEmit`
Expected: bersih.

- [ ] **Step 6: Commit**

```bash
git add src/mocks/mockAuth.ts src/mocks/MockAuthProvider.tsx __tests__/mock-auth.test.ts package.json
git commit -m "feat(mocks): add mock clerk credentials and auth provider"
```

---

### Task 4: React bindings, providers, gate, and style-guide move

**Files:**
- Create: `src/mocks/MockConvexProvider.tsx`
- Rename: `src/app/index.tsx` → `src/app/styleguide.tsx` (isi tidak berubah)
- Create: `src/app/index.tsx` (gate)
- Modify: `src/app/_layout.tsx:37-42`

**Interfaces:**
- Consumes: `mockConvexStore` dan tipe dari Task 2; `MockAuthProvider` dari Task 3.
- Produces:
  - `MockConvexProvider({ children }: { children: ReactNode })`
  - `useMockState(): MockState`
  - `type MockActions = { setIncome(cents: Cents): void; toggleObligation(preset: ObligationPreset): void; setSavings(cents: Cents): void; completeOnboarding(input: { name: string; ownerEmail: string }): Account; resetOnboarding(): void }`
  - `useMockActions(): MockActions`

- [ ] **Step 1: Move the style guide verbatim**

Run: `git mv src/app/index.tsx src/app/styleguide.tsx`
Expected: `git status` shows rename; tidak ada isi yang berubah.

- [ ] **Step 2: Create the gate at `src/app/index.tsx`**

```tsx
import { Redirect } from "expo-router";

import { useMockAuth } from "@/mocks/MockAuthProvider";
import { useMockState } from "@/mocks/MockConvexProvider";

export default function Index() {
  const { isSignedIn } = useMockAuth();
  const { account } = useMockState();

  if (!isSignedIn) {
    return <Redirect href="/login" />;
  }

  if (!account) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/home" />;
}
```

- [ ] **Step 3: Create `src/mocks/MockConvexProvider.tsx`**

- `const MockConvexContext = createContext<MockConvexStore | null>(null)`.
- Provider meneruskan singleton `mockConvexStore` (bukan instance baru; gate/login/home harus melihat state yang sama).
- `useMockState()` memakai `useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)`.
- `useMockActions()` mengembalikan objek stabil (`useMemo` deps `[store]`) berisi lima aksi store.
- `useMockStore()` internal melempar error jelas bila context kosong.

- [ ] **Step 4: Wrap the stack in `src/app/_layout.tsx`**

Bungkus `StatusBar` + `Stack` dengan `MockConvexProvider` lalu `MockAuthProvider`. Import lewat alias `@/mocks/...`. Jangan ubah pemuatan font, `SplashScreen`, atau `global.css`.

- [ ] **Step 5: Verify boot and gate**

Run:
- `npx tsc --noEmit` → bersih.
- `npm run check:design` → bersih.
- `npx expo start --web`, buka `/` → redirect ke `/login`; buka `/styleguide` → style guide lama tampil; refresh `/onboarding` → tidak crash/loop.

- [ ] **Step 6: Commit**

```bash
git add src/app/_layout.tsx src/app/index.tsx src/app/styleguide.tsx src/mocks/MockConvexProvider.tsx
git commit -m "feat(mocks): wire mock providers and auth gate"
```

---

### Task 5: Login screen

**Files:**
- Create: `src/app/login.tsx`

**Interfaces:**
- Consumes: `useMockAuth()` (Task 3), `Input`, `Button`, `Card`, `Screen`, `AppText`.

- [ ] **Step 1: Implement `src/app/login.tsx`**

Susunan (semua dari `src/components/ui`):

- `Screen` → judul `AppText variant="display"` "Masuk ke FreedFinance", subjudul `body tone="muted"`.
- `Card variant="elevated"` berisi:
  - `Input` email: `keyboardType="email-address"`, `autoCapitalize="none"`, `autoCorrect={false}`, `label="Email"`, `hint="Coba test@freedfinance.com"`.
  - `Input` password: `secureTextEntry`, `label="Password"`, `hint="Coba password123"`.
  - Bila `error`: `StatusBanner tone="warning"` berisi pesan error (jangan pakai `Input error` agar tidak menempel ke salah satu field).
  - `Button fullWidth` "Masuk", `disabled` bila email/password kosong, `onPress`: `const result = signIn(email, password); if (!result.ok) setError(result.error); else router.replace("/")`.
- `Button variant="ghost"` "Reset Auth (dev)" → `resetAuth()`, kosongkan field + error.
- Reset error setiap kali field berubah.

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit` → bersih; `npm run check:design` → bersih.
Manual (`npx expo start`): kredensial salah → pesan error; kredensial benar → masuk ke onboarding; "Reset Auth" mengembalikan ke kondisi awal.

- [ ] **Step 3: Commit**

```bash
git add src/app/login.tsx
git commit -m "feat(mocks): add mock login screen"
```

---

### Task 6: Onboarding wizard

**Files:**
- Create: `src/app/onboarding.tsx`

**Interfaces:**
- Consumes: `useMockState()`, `useMockActions()` (Task 4), `calculateFreeSpending` (Task 1), `OBLIGATION_PRESETS`, `formatIDR`, `useMockAuth` (email), primitif UI.

- [ ] **Step 1: Implement header + step state**

- `const TOTAL_STEPS = 6`; `const [step, setStep] = useState(1)`; `const [accountName, setAccountName] = useState("Akun Utama")`.
- `const freeSpending = calculateFreeSpending(draft)`.
- Header untuk `step >= 2`: `ProgressBar value={(step / TOTAL_STEPS) * 100}`, label "Uang Bebas" + `AppText variant="heading" tabular` `formatIDR(freeSpending)`.
- Bila `freeSpending < 0`: `StatusBanner tone="warning"` "Uang Bebas negatif. Kurangi kewajiban atau tabungan dulu."
- `canContinue` = `step === 2 ? draft.incomeCents > 0 : freeSpending >= 0`.

- [ ] **Step 2: Implement steps 1–3**

- Step 1: `Card variant="highlight"` copy tenang ("Uang Tenang, Keluarga Senang" + penjelasan singkat Uang Bebas), `Button` "Mulai".
- Step 2: `Input variant="amount"` label "Pemasukan bulanan" `value={draft.incomeCents}` `onValueChange={actions.setIncome}`; `hint="Dalam Rupiah per bulan."`.
- Step 3: `View className="flex-row flex-wrap gap-2"` berisi `Chip` dari `OBLIGATION_PRESETS` (`selected` dari `draft.obligations`, `onPress={() => actions.toggleObligation(preset)}`, label `preset.label`); daftar terpilih di `Card` dengan baris `AppText` label + `AppText tabular` `formatIDR(amountCents)`.

- [ ] **Step 3: Implement steps 4–6**

- Step 4: `Input variant="amount"` "Tabungan bulanan" + `Stepper value={draft.savingsCents} step={10_000_000} min={0} max={draft.incomeCents} onChange={actions.setSavings}`; `hint="Sisihkan sebelum belanja."`.
- Step 5: `Card` ringkasan (Pemasukan, Total kewajiban via `sumObligations`, Tabungan, Uang Bebas) — semua nominal `tabular` + `formatIDR`; `Input` text "Nama akun" `value={accountName}` `onChangeText={setAccountName}`; primary "Buat Akun" → `actions.completeOnboarding({ name: accountName, ownerEmail: user?.email ?? "" }); setStep(6)`.
- Step 6: `FreeSpendingCard amount={freeSpending}`; `AppText` "Akun {account?.name} siap dipakai."; `Button variant="secondary"` "Reset Onboarding" → `actions.resetOnboarding(); setAccountName("Akun Utama"); setStep(1)`; primary "Selesai" → `router.replace("/home")`.

- [ ] **Step 4: Implement footer navigation**

- Steps 2–5: `Button variant="secondary"` "Kembali" → `setStep(step - 1)`; primary "Lanjut"/"Buat Akun" `disabled={!canContinue}`.
- Step 1 & 6: hanya aksi utama (tanpa Kembali).
- Semua tombol dalam `View className="flex-row gap-3"`; primary `className="flex-1"`.

- [ ] **Step 5: Verify**

Run: `npx tsc --noEmit` → bersih; `npm run check:design` → bersih.
Manual: pemasukan Rp 1.000.000 + preset Internet (Rp 350.000) → Uang Bebas negatif, Lanjut terkunci, banner muncul; naikkan pemasukan → lanjut terbuka; isi nama kosong → Account tetap "Akun Utama"; double tap "Buat Akun" → tetap satu Account; "Kembali" mempertahankan nilai; "Reset Onboarding" mengosongkan semua.

- [ ] **Step 6: Commit**

```bash
git add src/app/onboarding.tsx
git commit -m "feat(mocks): add six-step onboarding wizard"
```

---

### Task 7: Home placeholder and reset controls

**Files:**
- Create: `src/app/home.tsx`

**Interfaces:**
- Consumes: semua hook + `formatIDR` + primitif UI.
- Produces: route `/home`.

- [ ] **Step 1: Implement `src/app/home.tsx`**

- `FreeSpendingCard amount={calculateFreeSpending(draft)}`.
- `Card` "Akun" berisi nama account, email pemilik, dan daftar kewajiban (`AppText` label + `tabular` nominal).
- `Button variant="secondary"` "Keluar" → `signOut(); router.replace("/login")`.
- `Button variant="ghost"` "Reset Onboarding (dev)" → `actions.resetOnboarding(); router.replace("/onboarding")`.
- `Button variant="ghost"` "Reset Auth (dev)" → `resetAuth(); router.replace("/login")`.

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit` → bersih; `npm run check:design` → bersih.
Manual: setelah onboarding, `/home` menampilkan nominal dan kewajiban yang sama; "Keluar" → login tapi data kembali saat login lagi; "Reset Onboarding" → wizard kosong; "Reset Auth" → login + wizard kosong.

- [ ] **Step 3: Commit**

```bash
git add src/app/home.tsx
git commit -m "feat(mocks): add home placeholder and reset controls"
```

---

### Task 8: Documentation, swap map, and full verification

**Files:**
- Create: `src/mocks/README.md`
- Modify: `AGENTS.md:40-41`
- Modify: `DESIGN.md:199-201`
- Modify: `MEMORY.md` (Status + entri baru 2026-11-12)

**Interfaces:**
- Consumes: seluruh implementasi Task 1–7.

- [ ] **Step 1: Update permissions and docs**

- `AGENTS.md:40-41`: tambahkan `src/mocks/**` ke READ dan WRITE.
- `DESIGN.md` §10: ganti `src/app/index.tsx` menjadi `src/app/styleguide.tsx` ("living style guide, hidden from product navigation").
- `MEMORY.md`: perbarui baris status style guide dan tambahkan entri `## 2026-11-12 — Mock auth + onboarding (MDD)` berisi file, hook, kontrak sen, dan hasil verifikasi.

- [ ] **Step 2: Write `src/mocks/README.md`**

Isi: tabel swap (mock → Clerk/Convex), urutan `useMockState` → `useQuery`, `useMockActions` → `useMutation`, catatan bahwa `ownerEmail` di Convex diambil dari `ctx.auth`, dan peringatan "delete this folder only after routes point at real providers".

- [ ] **Step 3: Full verification**

Run: `npm run verify`
Expected: `check:design` bersih, seluruh test PASS, `tsc --noEmit` bersih.

Run: `npx expo start --web` dan telusuri: login → onboarding 6 langkah → home → Keluar → login lagi → data masih ada → Reset Auth → kosong.

- [ ] **Step 4: Commit**

```bash
git add AGENTS.md DESIGN.md MEMORY.md src/mocks/README.md
git commit -m "docs(mocks): document adapter swap and mock boundaries"
```

---

## Self-Review Notes

- **Spec coverage:** login + reset auth (Task 3/5), 6 langkah (Task 6), kalkulasi real-time (Task 1/6), penyimpanan Account + kewajiban (Task 2), reset (Task 2/6/7), style guide preservation + docs (Task 4/8), test integer (Task 1/2/3), swap map (Task 8).
- **Konsistensi tipe:** `completeOnboarding({ name, ownerEmail })` dipakai identik di Task 2, 6, dan 7; `useMockActions` mengembalikan signature yang sama dengan store.
- **Deviasi sadar dari spec:** perintah test memakai daftar eksplisit, bukan glob (Windows); spec §10 diperbarui di Task 1.
