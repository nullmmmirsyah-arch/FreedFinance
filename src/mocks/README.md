# Mock Auth + Onboarding (MDD)

Folder ini adalah **mock sementara** untuk Clerk dan Convex. Tidak ada
jaringan, tidak ada persistensi: semua state hidup di memori dan hilang saat
aplikasi di-reload.

## Peta swap

| Mock | Nanti |
|---|---|
| `MockAuthProvider` / `useMockAuth` | Clerk `<ClerkProvider>` + `useAuth()` / `useUser()` |
| `MockConvexProvider` / `useMockState` | Convex `<ConvexProvider>` + `useQuery(api.accounts.current)` |
| `useMockActions().setIncome` | `useMutation(api.onboarding.setIncome)` |
| `useMockActions().toggleObligation` | `useMutation(api.onboarding.toggleObligation)` |
| `useMockActions().setSavings` | `useMutation(api.onboarding.setSavings)` |
| `useMockActions().renameObligation` | `useMutation(api.onboarding.renameObligation)` |
| `useMockActions().setObligationAmount` | `useMutation(api.onboarding.setObligationAmount)` |
| `useMockActions().completeOnboarding` | `useMutation(api.onboarding.complete)` |
| `useMockActions().resetOnboarding` | mutation dev-only, atau hapus |
| `Account` / `Obligation` di `types.ts` | validator di `convex/schema.ts` |

Kontrak yang tidak boleh berubah saat swap: semua nominal adalah **integer
sen** (`Rp 4.350.000` = `435_000_000`), dan `calculateFreeSpending` tetap
`income − Σobligations − savings`.

## Langkah swap

1. Ganti import provider di `src/app/_layout.tsx`.
2. Ganti isi `useMockState` / `useMockActions` di `src/mocks/MockConvexProvider.tsx`
   dengan `useQuery` / `useMutation` (nama dan bentuk return dipertahankan).
3. Ganti `useMockAuth` dengan hook Clerk; `ownerEmail` tidak lagi dikirim dari
   layar — Convex mengambil identitas dari `ctx.auth`.
4. Hapus folder ini setelah semua route memakai provider asli.

## Batasan yang disengaja

- Reload di tengah wizard mengosongkan state; gate akan mengarahkan ke
  `/onboarding` dari awal.
- `resetAuth` menghapus sesi **dan** data onboarding; `signOut` hanya sesi.
- Account dibuat di langkah 5, selebrasi di langkah 6. Reload di langkah 6
  diarahkan gate ke `/home`.
