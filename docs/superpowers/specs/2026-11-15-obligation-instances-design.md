# Kewajiban Multi-Instance + Pos "Lainnya" — Design

Tanggal: 2026-11-15
Status: disetujui arahnya (user memilih **Opsi 3** lewat perbandingan visual)
Ukuran: perubahan kecil (model data mock + 2 layar + test)

## Intent

Satu preset kewajiban harus bisa dipakai lebih dari sekali. Kasus nyata: dua
cicilan (motor + rumah), atau transport dipecah menjadi transport harian dan
perawatan kendaraan. Selain itu pengguna butuh pos di luar 8 preset.

Hari ini `Obligation.id` **adalah** id preset, jadi dua "Cicilan" mustahil
disimpan. Perubahan intinya: pisahkan identitas baris (instance) dari identitas
preset.

## Keputusan yang sudah diambil

**Opsi 3 — chip tetap toggle, duplikat lewat tombol ＋ di baris.**
Alternatif yang ditolak: Opsi 1 (tap chip selalu menambah baris baru). Opsi 1
lebih cepat tapi salah tap langsung membuat baris ekstra; Opsi 3 menjaga
perilaku chip yang sudah dikenal dan membuat duplikat sebagai tindakan sadar.

**Semantik chip (toggle bertumpuk):**
- preset belum punya baris → tap menambah baris pertama
- preset sudah punya N baris → tap menghapus **baris terakhir** dari preset itu
- menghapus baris tertentu (termasuk yang sudah diganti nama) → tombol ✕ di baris
- chip menampilkan `×N` saat N > 1 supaya jumlahnya terbaca

**Penamaan baris duplikat: disalin apa adanya, tanpa nomor urut.**
`duplicateObligation` menyalin `label` + `amountCents` dari baris sumber dan
hanya mengganti `id`. Baris baru disisipkan **tepat di bawah baris sumber** dan
editornya langsung terbuka, supaya pengguna langsung diajak menamainya sendiri.

Konsekuensi yang diterima: dua baris bisa tampil identik ("Cicilan" dua kali)
sampai pengguna mengganti namanya. Identitas tetap aman karena `id` unik, jadi
React key, rename, ubah nominal, dan hapus tidak pernah tertukar. Mitigasi:
hint di atas daftar berbunyi "Buka pos untuk mengubah, menduplikat, atau
menghapus", dan baris hasil duplikat langsung terbuka agar segera dinamai.

**Pos "Lainnya":** chip `+ Lainnya` (ikon `Plus`) menambah baris dengan
`presetId: null`, ikon jatuh ke `ReceiptText`.

## Goals

- Dua baris atau lebih dengan preset sama, masing-masing dengan nama & nominal
  sendiri, tersimpan dan tampil benar di langkah 3, ringkasan langkah 5, dan home.
- Pos kustom bisa dibuat, dinamai, diberi nominal, diduplikat, dan dihapus.
- Perilaku mock auth/onboarding lain tidak berubah.

## Non-goals

- Tidak menyentuh `convex/**` (belum ada), `app.json`, atau `.env`.
- Tidak menambah token warna/spasi/font, komponen baru di luar
  `src/components/ui`, atau library ikon baru.
- Tidak menambah pengelompokan/urutan khusus (baris tetap urut sesuai input).
- Tidak ada batas jumlah baris atau preset.

## Anti-goals

- Tap chip menghapus **semua** baris preset sekaligus (kehilangan data senyap).
- Nominal bukan integer sen, atau label kosong memaksa nama teknis ("null").
- Ikon baris hilang karena `presetId` tidak dipetakan.
- ID baris tidak unik sehingga rename/nominal mengenai baris yang salah.

## Model data (`src/mocks/types.ts`)

```ts
export type Obligation = {
  id: string;              // instance unik, mis. "obl_7"
  presetId: string | null; // null = pos kustom ("Lainnya")
  label: string;
  amountCents: Cents;
};

export type ObligationPreset = {
  id: string;
  label: string;
  amountCents: Cents;
};
```

`ObligationPreset` tidak lagi alias `Obligation`. `OBLIGATION_PRESETS` tidak
berubah isinya.

## Store (`src/mocks/MockConvexStore.ts`)

| Aksi | Perilaku |
|---|---|
| `toggleObligation(preset)` | tambah baris pertama, atau hapus baris terakhir grup preset itu |
| `duplicateObligation(id): string \| null` | klon baris (label + nominal sama, id baru), disisipkan tepat setelah sumber |
| `addCustomObligation(): string` | baris `presetId: null`, label `""`, nominal 0 |
| `removeObligation(id)` | hapus satu baris berdasarkan id (no-op kalau tidak ada) |
| `renameObligation`, `setObligationAmount` | tetap, sekarang memakai id instance |

Semua nominal tetap divalidasi integer (`assertCents`) dan ≥ 0.

`MockConvexProvider` meneruskan aksi baru; `presetIcon` menerima
`string | null` dan jatuh ke `ReceiptText`.

## UI

- `Chip` (`src/components/ui`): prop baru `count?: number` → menampilkan `×N`
  (tabular, warna teks chip) hanya saat N > 1. Tidak ada token baru.
- Langkah 3: chip membaca jumlah baris per preset (`selected` + `count`), chip
  `+ Lainnya`, dan ✕ memanggil `removeObligation(id)` sehingga baris hasil klon
  bisa dihapus tanpa mengubah baris lain.
- Tombol duplikat ada **di dalam editor baris** (`Button variant="secondary"`
  berlabel "Duplikat pos ini"), bukan di baris ringkas. Alasannya: baris ringkas
  hanya punya ruang untuk ⌄ + ✕, dan nama panjang akan terpotong kalau ditambah
  tombol ketiga.
- Setelah duplikat: editor baris sumber menutup, editor baris baru terbuka.
- Home & langkah 5: ikon dibaca dari `obligation.presetId`.

## Risiko yang diterima

1. **Baris bisa tampil identik** ("Cicilan" dua kali) sampai dinamai. Tidak
   berbahaya secara data (`id` unik), tapi bisa terlihat seperti duplikasi bug di
   home. Mitigasi: baris hasil duplikat langsung terbuka + hint "Buka pos untuk
   mengubah, menduplikat, atau menghapus".
2. **Pembaca layar** akan membaca dua label aksesibilitas yang sama ("Hapus
   Cicilan"). Diterima untuk MVP; bisa diperbaiki nanti dengan menyebutkan
   nominal di label aksesibilitas.
3. **Duplikat pos kustom yang masih kosong** menghasilkan dua baris tanpa nama
   sampai diisi. Diterima karena editor baris baru langsung terbuka.

## Test (`__tests__/mock-store.test.ts`)

Tambah: dua baris preset sama (id unik, label sama-sama disalin, nominal
independen), toggle menghapus hanya baris terakhir, `removeObligation` per id,
duplikat menyalin label+nominal apa adanya dan disisipkan tepat setelah sumber,
baris kustom `presetId: null` + nominal 0, semua penolakan float tetap berlaku.
Test lama disesuaikan bila memakai `toggleObligation` untuk menghapus.

## Verifikasi

`npm run verify` (guard design + `node --test` + `tsc --noEmit`),
`npx expo export --platform web`, lalu cek manual di `npx expo start`:
tambah Cicilan 3×, ganti nama, duplikat, hapus salah satu, tambah "Lainnya".
