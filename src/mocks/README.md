# Mock Convex + Onboarding (MDD)

Folder ini sekarang hanya **mock untuk Convex**. Auth sudah memakai Clerk
sungguhan (`<ClerkProvider>` + `useAuthUser()`), jadi tidak ada lagi state auth
di sini. Tidak ada jaringan dan tidak ada persistensi: semua state onboarding
hidup di memori dan hilang saat aplikasi di-reload.

## Peta swap

| Mock | Nanti |
|---|---|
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

1. Ganti `useMockState` / `useMockActions` di
   `src/mocks/MockConvexProvider.tsx` dengan `useQuery` / `useMutation` (nama
   dan bentuk return dipertahankan).
2. `ownerEmail` tidak lagi dikirim dari layar — Convex mengambil identitas dari
   `ctx.auth`.
3. Hapus folder ini setelah semua route memakai provider asli.

## Batasan yang disengaja

- Reload di tengah wizard mengosongkan state; gate akan mengarahkan ke
  `/onboarding` dari awal.
- Account dibuat di langkah 5, selebrasi di langkah 6. Reload di langkah 6
  diarahkan gate ke `/home`.
