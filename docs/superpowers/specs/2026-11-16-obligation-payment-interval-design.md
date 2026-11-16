# Ritme Pembayaran Kewajiban — Design

Tanggal: 2026-11-16
Status: menunggu persetujuan
Ukuran: perubahan kecil (model data mock + math + 1 komponen UI + 3 layar + test)

## Intent

Kewajiban tidak selalu dibayar bulanan. Pajak kendaraan tahunan, iuran sekolah
per 3 bulan, atau ART yang dibayar per 2 pekan semuanya memotong uang bebas tiap
bulan, tapi hari ini aplikasi hanya punya satu arti: "nominal per bulan"
(`Obligation.amountCents` dijumlah langsung oleh `sumObligations`).

Perubahan intinya: setiap kewajiban punya **ritme** (satuan + interval) dan
nominal yang diketik adalah **nominal per pembayaran**, bukan per bulan. Uang
bebas bulanan memakai **ekuivalen bulanan** yang dirata-ratakan.

## Keputusan yang sudah diambil

**Rata-rata, bukan jatuh tempo.** Kewajiban tahunan Rp 1.200.000 memotong uang
bebas Rp 100.000 tiap bulan. Alternatif "hanya di bulan jatuh tempo" ditolak
karena angka beranda jadi naik-turun dan butuh konsep bulan berjalan + tanggal
jatuh tempo.

**Dua field, bukan satu daftar ritme.** Satuan: `pekan | bulan | tahun` (harian
dicabut atas permintaan user — kewajiban harian tidak lazim dan belanja harian
bukan kewajiban). Interval: bilangan bulat **1–12** yang diketik, jadi "tiap 2
pekan", "tiap 3 bulan", "tiap 2 tahun" semuanya tercakup.

**Pembulatan: ke atas, per pos.** Ekuivalen bulanan pekanan tidak pernah bulat
(Rp 30.000/pekan × 52/12 = Rp 130.000 tepat, tapi Rp 10.000/pekan = Rp 43.333,33).
Nominal asli tetap integer utuh; hanya ekuivalen bulanan yang dibulatkan, ke atas,
lalu dijumlah. Konsekuensi: total bisa lebih tinggi maksimal 1 sen per pos
non-bulanan — disengaja supaya kewajiban tidak pernah ditaksir terlalu rendah.

**Konvensi setahun dipatok:** 52 pekan, 12 bulan, 1 tahun. Ditulis di kode dan
di `DESIGN.md` supaya tidak jadi mitos.

## Goals

- Tiap kewajiban bisa disetel satuan + interval 1–12, nominal = per pembayaran.
- Uang bebas (langkah 3, langkah 4, langkah 5, home) memakai ekuivalen bulanan.
- Baris kewajiban menampilkan nominal per pembayaran **dan** "≈ Rp X / bln".
- Semua perhitungan deterministik, integer sen, dan diuji.

## Non-goals

- Tidak ada satuan harian.
- Tidak ada tanggal jatuh tempo, pengingat, atau kalender arus kas per bulan.
- Tidak ada frekuensi untuk pemasukan atau tabungan.
- Tidak menyentuh `convex/**` (belum ada), `app.json`, `.env`, atau event auth.
- Tidak ada token warna/spasi/font baru dan tidak ada library baru.
- Tidak mengonversi nominal saat satuan diubah.

## Anti-goals

- Interval di-clamp diam-diam (0 jadi 1, 13 jadi 12) — harus error jelas.
- Nominal dikonversi otomatis saat satuan berubah (Rp 300.000/bln → Rp 3.600.000/thn
  akan mengejutkan kalau user cuma ingin ganti ritme).
- Ekuivalen bulanan disimpan sebagai float atau dibulatkan di lapisan tampilan.
- Total beranda diberi label seolah itu yang dibayar bulan ini.

## Model data (`src/mocks/types.ts`)

```ts
export type ObligationUnit = "week" | "month" | "year";

export type Obligation = {
  id: string;
  presetId: string | null;
  label: string;
  amountCents: Cents;          // nominal PER PEMBAYARAN
  intervalUnit: ObligationUnit; // default "month"
  intervalCount: number;        // 1..12, default 1
};
```

`ObligationPreset` **tidak berubah**: `amountCents` preset tetap nominal bulanan
dan ritme default tetap bulanan, jadi perilaku chip yang sudah dikenal tidak
berubah sampai user membuka editor.

## Math (`src/mocks/onboardingMath.ts`)

```ts
const PAYMENTS_PER_YEAR = { week: 52, month: 12, year: 1 };

// ceil(amount * paymentsPerYear(unit) / (12 * intervalCount))
export function monthlyEquivalentCents(o: Obligation): Cents;
export function sumObligations(list: Obligation[]): Cents; // jumlah ekuivalen bulanan
```

- `monthlyEquivalentCents` memvalidasi: `amountCents` integer ≥ 0, `intervalCount`
  integer 1–12, `intervalUnit` salah satu dari tiga nilai. Pelanggaran → `RangeError`.
- `sumObligations` menjumlah ekuivalen **per pos** (bukan membulatkan total),
  sehingga angka tiap baris selalu menjumlah tepat ke total.
- Semua operasi tetap di integer sen: pembilang maksimum ~1e12 × 52 = 5.2e13,
  masih di bawah `Number.MAX_SAFE_INTEGER`.
- `calculateFreeSpending` tidak berubah bentuk: pemasukan − `sumObligations` − tabungan.

## Store (`src/mocks/MockConvexStore.ts`)

| Aksi | Perilaku |
|---|---|
| `toggleObligation(preset)` | baris baru: `intervalUnit: "month"`, `intervalCount: 1` |
| `addCustomObligation()` | default ritme yang sama |
| `duplicateObligation(id)` | menyalin label, nominal, **dan ritme** |
| `setObligationInterval(id, unit, count)` | baru; `RangeError` untuk unit asing, count non-integer, count < 1, count > 12; unknown id = no-op tanpa notify |
| `removeObligation`, `renameObligation`, `setObligationAmount` | tidak berubah |

## UI

### Komponen baru `src/components/ui/PaymentIntervalField.tsx`

Dipakai di editor baris langkah 3. Isi:

```
Ritme pembayaran
[        2        ]        ← Input (number-pad, hint "1–12")
( Pekan )  Bulan   Tahun   ← Chip row, tone subtle, selected
≈ Rp 65.000 / bulan
```

- Teks input disimpan lokal (`useState`) karena user harus boleh mengosongkan
  kolom saat mengetik; store hanya menerima nilai valid 1–12. Isian kosong /
  0 / >12 menampilkan `error` di `Input` dan **tidak** memanggil store.
- Baris "≈" memakai `monthlyEquivalentCents` + `formatIDR`.
- Diekspor dari `src/components/ui/index.ts` dan ditambahkan ke
  `src/app/styleguide.tsx` (pola living style guide yang sudah ada).

### Pengganti label ritme

Helper kecil di `onboardingMath.ts` atau `constants`:

```ts
intervalLabel(o)          // count 1: "pekan" | "bln" | "tahun"; count > 1: "2 pekan" | "3 bln" | "2 tahun"
```

### Langkah 3 (`src/app/onboarding.tsx`)

- Judul: "Pilih kewajiban rutin" (kata "bulanan" dicabut), caption menyebut ritme
  bebas dan bahwa tahunan dihitung rata per bulan.
- Chip preset: `meta` menjadi `formatIDRCompact(amount) + " /bln"` supaya jelas
  nominal preset adalah nominal bulanan.
- Baris ringkas: `Rp 30.000 / 2 pekan` + `≈ Rp 65.000 / bln` (baris "≈" disembunyikan
  hanya untuk ritme bulanan interval 1 supaya tidak redundan).
- Editor baris: `Input` nominal berlabel "Nominal per pembayaran", lalu
  `PaymentIntervalField`.
- Kartu total: label "Cadangan bulanan" (bukan "Total Kewajiban" saja), dengan
  caption "Kewajiban tahunan/per beberapa bulan sudah dirata-ratakan ke bulanan."

### Langkah 5 (`src/app/onboarding.tsx`)

- "N Kewajiban Bulanan" → "N Kewajiban · cadangan bulanan" (atau teks serupa
  yang tidak menyiratkan semua dibayar bulan ini).

### Home (`src/app/home.tsx`)

- Badge total kewajiban tetap `sumObligations` (sekarang ekuivalen bulanan),
  diberi label kecil "cadangan bulanan".
- Tiap baris: nominal per pembayaran + baris "≈ Rp X / bln".

## Test

`__tests__/onboarding-math.test.ts`

- default bulanan/1 menghasilkan ekuivalen = nominal (kompatibel dengan angka lama).
- bulan/3: Rp 900.000 → Rp 300.000.
- tahun/1: Rp 1.200.000 → Rp 100.000; tahun/2 → Rp 50.000.
- pekan/1: Rp 30.000 → Rp 130.000; pekan/2: Rp 30.000 → Rp 65.000.
- pembulatan ke atas: 100 sen/pekan → 434 sen (52/12 × 100 = 433,33).
- penjumlahan per pos: pekanan + bulanan + tahunan = total yang bisa dihitung tangan.
- uang bebas memakai ekuivalen bulanan (kewajiban tahunan tidak dihitung penuh).
- tolak: interval 0, 13, 1.5, unit asing, nominal float/negatif.

`__tests__/mock-store.test.ts`

- baris preset & kustom lahir dengan ritme bulanan/1.
- duplikat menyalin ritme.
- `setObligationInterval` mengubah baris yang benar dan menolak nilai tak valid.
- `setObligationInterval` unknown id = no-op tanpa notify.

## Risiko yang diterima

1. **Total "cadangan bulanan" ≠ uang yang keluar bulan ini.** Mitigasi: label
   eksplisit "cadangan bulanan" + baris "≈" per pos.
2. **Pembulatan ke atas** membuat total sedikit lebih tinggi (maks 1 sen/pos
   non-bulanan). Diterima demi keamanan.
3. **"Tahun" interval > 1** jarang dipakai tapi sah dan gratis secara kode.
4. **Batas 12** membatasi "tiap 18 bulan" (pajak 5-tahunan tidak terwakili).
   Kalau nanti dibutuhkan, cukup naikkan batas di satu konstanta.

## Verifikasi

`npm run verify` (guard design + `node --test` + `tsc --noEmit`),
`npx expo export --platform web`, lalu cek manual di `npx expo start`:
setel satu pos jadi tiap 2 pekan dan satu jadi tahunan, cek angka "≈" dan uang
bebas berubah konsisten.
