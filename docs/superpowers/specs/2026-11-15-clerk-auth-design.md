# Clerk Auth — Login & Daftar

Tanggal: 2026-11-15
Status: menunggu persetujuan

## Niat

Mengganti mock login (`test@freedfinance.com` / `password123`) dengan autentikasi
Clerk yang sungguhan, tanpa mengubah bahasa visual aplikasi. Setelah ini, satu-satunya
identitas yang dikenal aplikasi adalah sesi Clerk.

Kenapa sekarang: mock auth memblokir pekerjaan berikutnya (Convex `ctx.auth`, data
per-user), dan `@clerk/expo` sudah terpasang tapi belum dipakai satu layar pun.

## Tujuan

- Login dengan **email + password**.
- Login dengan **Google** (OAuth, browser flow).
- Daftar dengan **nama, email, password**, lalu verifikasi kode email.
- Gate rute memakai sesi Clerk, bukan state mock.
- Tidak ada token/sandi di AsyncStorage; token lewat `tokenCache` (SecureStore).

## Non-tujuan

- Lupa password / reset password.
- Login passwordless (kode email) sebagai jalur utama — walau instance masih
  mengizinkannya, UI tidak menampilkannya.
- MFA/TOTP, passkey, biometric, organisasi.
- Google native SDK (`@clerk/expo-google-signin`).
- Instance production, custom domain, atau branding Clerk.
- Migrasi Convex (`MockConvexProvider` tetap apa adanya).

## Anti-tujuan

- Menyimpan state auth sendiri di samping Clerk (duplikasi sumber kebenaran).
- Menaruh kredensial atau hex warna baru di layar.
- Menambah dependency selain yang disebut di bawah.

## Batasan

- `AGENTS.md` Permission Boundaries: `convex/schema.ts` dan `package.json` butuh
  persetujuan eksplisit; `.env*` tidak disentuh.
- `DESIGN.md`: warna/font/radius hanya lewat token; UI baru hanya di
  `src/components/ui`; `StyleSheet.create` dan hex literal dilarang (R3–R5).
- `@clerk/expo` terpasang v4.16.1 (lebih baru dari skill clerk-expo 3.6.x) → API
  diverifikasi langsung dari `.d.ts` paket: `signIn.password()`, `signUp.password()`,
  `verifications.sendEmailCode()`, `finalize()`, `useSSO().startSSOFlow()`.
- Tidak ada development build. Target: web (`expo start --web`) dan Expo Go.
  Komponen native prebuilt (`@clerk/expo/native`) tidak dipakai karena butuh dev build
  dan tidak jalan di web.

## Pendekatan

### A. Custom flow di atas design system (dipilih)

Layar ditulis sendiri dengan hook Clerk (`useSignIn`, `useSignUp`, `useSSO`) dan
komponen `src/components/ui` yang sudah ada.

- (+) Bahasa visual tetap sama; `npm run check:design` tetap hijau.
- (+) Bisa mengatur fallback error berbahasa Indonesia dan langkah kode email.
- (-) Lebih banyak kode layar + penanganan status.

### B. Prebuilt `<AuthView />`

- (+) Paling cepat, dirawat Clerk.
- (-) Butuh development build, tidak jalan di web, dan tidak bisa memakai token
  desain FreedFinance. Ditolak.

### C. Pertahankan mock + Clerk di belakang flag

- (+) Tidak ada risiko pada alur yang sudah ada.
- (-) Dua sumber kebenaran auth, dan gate rute tetap salah. Ditolak.

### Yang dipilih

**A**, karena satu-satunya yang memenuhi batasan build (web + Expo Go) sekaligus
kontrak desain.

## Desain

### Peta file

| File | Perubahan |
|---|---|
| `src/app/_layout.tsx` | buang `MockAuthProvider` (biarkan `ClerkProvider`) |
| `src/app/index.tsx` | gate pakai `useAuthUser()` |
| `src/app/login.tsx` | ditulis ulang: Google, email/password, langkah kode perangkat |
| `src/app/sign-up.tsx` | **baru**: nama/email/password + langkah kode email |
| `src/app/home.tsx` | `useAuthUser()` untuk email/keluar; tombol Reset Auth dihapus |
| `src/app/onboarding.tsx` | `useAuthUser()` untuk email pemilik akun |
| `src/hooks/useAuthUser.ts` | **baru**: pembungkus tipis `useAuth()` + `useUser()` |
| `src/hooks/useGoogleSignIn.ts` | **baru**: `useSSO` + redirect URL native |
| `src/utils/authErrors.ts` | **baru**: pesan error Clerk → Indonesia (murni, tanpa import Clerk) |
| `src/components/ui/Divider.tsx` | **baru**: garis + label tengah ("atau") |
| `src/components/ui/GoogleMark.tsx` | **baru**: glyph "G" monokrom (`react-native-svg`, warna dari token) |
| `src/components/ui/Button.tsx` | `variant` baru `surface`; prop `leading?: ReactNode` |
| `src/components/ui/index.ts` | ekspor `Divider`, `GoogleMark` |
| `src/mocks/MockAuthProvider.tsx`, `src/mocks/mockAuth.ts`, `__tests__/mock-auth.test.ts` | dihapus |
| `src/mocks/README.md` | catatan auth diperbarui |
| `DESIGN.md` | tabel komponen: `Button` (`surface`, `leading`), `Divider` |
| `__tests__/auth-errors.test.ts` | **baru** |
| `package.json` | `expo-secure-store`, `expo-auth-session`; `scripts.test` tanpa `mock-auth` |

### `useAuthUser()`

Satu tempat untuk fallback yang tadinya tersebar:

- `isLoaded`, `isSignedIn` dari `useAuth()`.
- `signOut` dari `useAuth()`.
- `email` = `user.primaryEmailAddress.emailAddress ?? ""`.
- `displayName` = `fullName` → `firstName` → `email` → `"Akun"`.

Layar tidak memanggil `useUser()` langsung, jadi kalau bentuk user berubah, satu file
yang berubah.

### `/login`

1. Blok brand: `IconTile Leaf`, `Badge`, judul display, caption (sama seperti sekarang).
2. Kartu:
   - `Button variant="surface" leading={<GoogleMark />}` → "Masuk dengan Google".
   - `Divider label="atau"`.
   - `Input` Email, `Input` Password (toggle mata).
   - `StatusBanner tone="warning"` bila ada error.
   - `Button fullWidth` "Masuk" (disabled saat kosong/loading).
3. Di bawah kartu: tombol ghost "Belum punya akun? Daftar" → `/sign-up`.
4. Footer `ShieldCheck` tetap.
5. Banner kredensial mock dan tombol "Reset Auth (dev)" dihapus.

Alur email/password:

- `signIn.password({ emailAddress, password })`.
- `status === "complete"` → `finalize()` lalu `router.replace("/")`.
- `status === "needs_client_trust"` → `signIn.mfa.sendEmailCode()`, ganti isi kartu ke
  langkah kode (input kode, "Verifikasi", "Kirim ulang", "Mulai ulang" → `signIn.reset()`).
- Status lain → `StatusBanner` dari `describeAuthError`.

### `/sign-up`

1. Blok brand ringkas + tombol kembali ke `/login`.
2. Langkah 1 — `Input` Nama (`firstName`), Email, Password; `<View nativeID="clerk-captcha" />`
   (mount point bot protection, tidak terlihat saat captcha off).
3. `signUp.password({ firstName, emailAddress, password })` → bila sukses
   `signUp.verifications.sendEmailCode()` → langkah 2.
4. Langkah 2 — input kode, "Buat akun":
   - `signUp.verifications.verifyEmailCode({ code })`.
   - `signUp.status === "complete"` → `signUp.finalize()` → `router.replace("/")`
     (gate akan mengarahkan ke `/onboarding` karena belum ada Account).
   - selain itu tampilkan error; "Kirim ulang kode" memanggil `sendEmailCode()` lagi.

Nama wajib: `first_name.required = true` di instance, jadi Clerk menolak pendaftaran
tanpa nama — UI juga menonaktifkan tombol "Daftar" bila nama kosong.

### Google (`useGoogleSignIn`)

- `useSSO().startSSOFlow({ strategy: "oauth_google", redirectUrl? })`.
- `redirectUrl` hanya di native: `AuthSession.makeRedirectUri({ scheme: "freedfinance", path: "sso-callback" })`;
  di web biarkan default (origin saat ini).
- Sukses → `setActive({ session: createdSessionId })` → `router.replace("/")`.
- `Platform.OS === "android"` → warm-up browser (`WebBrowser.warmUpAsync`) saat layar
  dibuka, sesuai rekomendasi Expo.
- `maybeCompleteAuthSession()` **tidak** dipanggil manual: `ClerkProvider` v4 sudah
  memanggilnya di web.

### `authErrors.ts`

Fungsi murni, tanpa import Clerk:

- `getClerkErrorCode(error: unknown): string | null` — membaca `errors[0].code` dari
  bentuk error Clerk API.
- `describeAuthError(error: unknown): string` — peta kode → pesan Indonesia
  (`form_identifier_not_found`, `form_password_incorrect`, `form_password_length_too_short`,
  `form_password_pwned`, `form_email_address_invalid`, `form_identifier_exists`,
  `form_code_incorrect`, `verification_expired`, `too_many_requests`), fallback
  "Terjadi kesalahan. Coba lagi."

Bentuk objeknya sederhana, jadi bisa diuji tanpa mock Clerk.

### Komponen UI

- `Divider`: `{ label?, className? }` → baris `flex-row items-center gap-3`, dua garis
  `h-px flex-1 bg-border`, label `AppText variant="caption" tone="muted"`.
- `GoogleMark`: `<Svg>` + `<Path>` glyph "G" satu warna, `color` diambil dari
  `useThemeColors()`. Ukuran default 18. Tidak ada hex literal.
- `Button`:
  - `variant="surface"`: `bg-surface-elevated border border-border` + varian dark,
    teks `default`.
  - `leading?: ReactNode` dirender sebelum label (hanya saat tidak loading).
  - `iconLeft` tetap untuk ikon Lucide; `leading` untuk node non-Lucide.

### Konfigurasi Clerk (via MCP, instance development)

| Perubahan | Alasan |
|---|---|
| `user_model.first_name` → `enabled: true`, `required: true` | input Nama harus benar-benar tersimpan |
| `auth_password.min_length` → `8` | default 15 terlalu ketat untuk form biasa |
| `create_redirect_url` `freedfinance://sso-callback` | Google OAuth native tidak akan membuat sesi tanpa URL ini di-allowlist |
| `auth_email.sign_in_strategies` | **tidak diubah** (masih `email_code`); password adalah faktor terpisah |

Tidak ada perubahan pada Google connection: sudah `enabled: true` dengan shared
credentials development.

### Dependency

`npx expo install expo-secure-store expo-auth-session` — keduanya peer dependency
`@clerk/expo` yang belum terpasang. Tanpa `expo-secure-store`, `tokenCache` gagal
di-resolve di native; tanpa `expo-auth-session`, redirect URL Google tidak bisa dibuat.

`app.json` tidak berubah: `scheme: "freedfinance"` sudah ada dan Google native SDK
tidak dipakai (config plugin tidak diperlukan).

## Risiko

1. **Password sebagai faktor pertama.** Respons publik `/v1/environment` saat ini
   melaporkan `password.first_factors: []`. Kalau `signIn.password()` ditolak
   (`strategy_not_allowed`), password sign-in harus dinyalakan di tab **Password**
   pada dashboard Clerk. Ini diverifikasi saat uji manual; kalau dashboard pun tidak
   menyediakannya, saya berhenti dan melapor, bukan mengakali dengan email code.
2. **Device Trust aktif.** Login password di perangkat baru akan meminta kode email.
   Sudah ditangani di desain ini; kalau terasa mengganggu, `auth_password.device_trust.enabled`
   bisa dimatikan terpisah.
3. **Google di Expo Go** memakai browser eksternal; `exp://` redirect bisa berbeda
   dari `freedfinance://`. Kalau gagal di Expo Go sementara web berhasil, penyebabnya
   redirect URL, bukan kode layar.
4. **Pendaftaran Google tanpa nama** → `displayName` jatuh ke email. Diterima.

## Verifikasi

- `npm run verify` (guard desain, unit test, `tsc --noEmit`).
- `npx expo export --platform web` — semua rute ter-bundle.
- Baca ulang config Clerk via MCP untuk memastikan tiga perubahan masuk.
- Manual (butuh user): daftar email → kode → onboarding; login password; login Google;
  reload halaman tetap login; Keluar kembali ke `/login`.

## Yang diserahkan ke builder

- Susunan persis elemen dalam kartu dan jarak antar blok.
- Teks mikrocopy Indonesia (judul langkah kode, label tombol kirim ulang).
- Jumlah dan bentuk pesan error yang dipetakan.
