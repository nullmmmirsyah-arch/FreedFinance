# Kewajiban Editable Inline — Design

Tanggal: 2026-11-12
Status: menunggu approval
Scope: `src/app/onboarding.tsx`, `src/app/home.tsx`, `src/mocks/MockConvexStore.ts`, `src/mocks/types.ts` (jika perlu), `__tests__/mock-store.test.ts`

## Intent

Preset chip hanya jalan cepat. User harus bisa memilih chip lalu **mengubah nama
dan nominal** kewajiban itu, tanpa meninggalkan langkah 3 dan tanpa modal.
Header Uang Bebas harus ikut berubah saat nominal diedit.

## Goals

1. Chip preset tetap ada dan tetap toggle (pilih/batal).
2. Setelah dipilih, kewajiban tampil sebagai kartu editable: nama (teks) dan
   nominal (amount, integer sen).
3. Tombol hapus per kartu (selain toggle chip).
4. Uang Bebas di header dan ringkasan langsung mengikuti editan.
5. Nama kosong tidak merusak tampilan; daftar memakai fallback "Kewajiban".

## Non-goals

- Tidak ada item kustom di luar preset (model sudah mendukung, UI belum).
- Tidak ada modal/sheet, tidak ada primitif UI baru.
- Tidak ada perubahan pada langkah 1, 2, 4–6 selain sumber data yang sama.
- Tidak ada persistensi; tetap state memori.

## Anti-goals

- Nominal negatif atau float masuk ke store.
- Mengedit nama membuat chip lain ikut berubah (identitas tetap `id` preset).
- Layout kartu yang mendorong tombol Lanjut keluar layar tanpa bisa di-scroll.
- Menambah komponen primitif baru di luar `src/components/ui`.

## Approach yang dipilih

**A. Kartu editable di bawah chip.** Alternatif yang ditolak: modal editor
(butuh primitif baru, dua langkah per edit) dan chip yang berubah jadi field
(grid berantakan saat item > 2).

## Kontrak store (tambahan)

```ts
renameObligation(id: string, label: string): void;
setObligationAmount(id: string, cents: Cents): void;
```

- `renameObligation`: `label.trim()` disimpan apa adanya (boleh kosong); id yang
  tidak ada → no-op tanpa emit.
- `setObligationAmount`: `assertCents` (integer, `RangeError`), lalu tolak
  negatif dengan `RangeError`; id tidak ada → no-op tanpa emit.
- `toggleObligation` tidak berubah.

## UX langkah 3

- Grid `Chip` tetap di atas.
- Di bawahnya, satu `Card` per kewajiban terpilih:
  - header baris: label saat ini (atau "Kewajiban") + `IconButton` hapus (`X`,
    tone neutral, `accessibilityLabel` menyebut nama item);
  - `Input` teks label "Nama kewajiban";
  - `Input variant="amount"` label "Nominal bulanan".
- Di bawah daftar: baris total kewajiban (`tabular`).
- Tidak ada kartu terpilih → caption "Belum ada kewajiban dipilih."
- `onChangeText`/`onValueChange` memanggil aksi store; tidak ada state lokal
  duplikat.

## Testing

Tambah di `__tests__/mock-store.test.ts`:

- rename menyimpan label ter-trim dan mempertahankan id/nominal;
- rename ke string kosong diizinkan (UI yang memberi fallback);
- amount baru memperbarui total free spending;
- amount float dan negatif melempar `RangeError`;
- id tidak dikenal tidak mengubah snapshot.

`npm run verify` tetap harus hijau. Verifikasi visual langkah 3 manual
(`npx expo start`), karena tidak ada browser tool di sesi ini.

## Keputusan builder

- Susunan visual kartu (stacked, bukan side-by-side) demi keyboard mobile.
- Fallback nama "Kewajiban" hanya di layer tampilan; store menyimpan string apa
  adanya.
- Tombol hapus memakai `IconButton` + ikon `X`; tidak ada konfirmasi (aksi
  reversibel: chip bisa dipilih lagi).
