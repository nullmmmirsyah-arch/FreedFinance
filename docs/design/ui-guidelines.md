# FreedFinance UI Guidelines & Design System

Dokumen ini adalah *Source of Truth* (sumber kebenaran utama) untuk seluruh elemen visual, desain antarmuka, dan pengalaman pengguna (UX) di dalam aplikasi FreedFinance. 
Setiap pengembang (manusia maupun AI Agent) WAJIB mematuhi panduan ini saat membuat atau mengubah komponen UI.

## 1. Konsep Utama & "Vibe"
FreedFinance adalah aplikasi keuangan personal dan keluarga yang berfokus pada **"Uang Bebas Pakai"**.
- **Emosi yang dituju:** Tenang, aman, ramah keluarga, dan tidak menghakimi.
- **Tujuan Desain:** Menurunkan kecemasan finansial (*financial anxiety*) pengguna. Kita tidak menakut-nakuti pengguna dengan angka merah yang besar, melainkan memandu mereka lewat ikon dan warna yang menenangkan, baik di siang hari (Light Mode) maupun malam hari (Dark Mode).

## 2. Styling Framework (Source of Truth)
- **Framework:** NativeWind (Tailwind CSS untuk Expo React Native).
- **Konfigurasi Utama:** `tailwind.config.js` dan `src/constants/theme.ts`.
- **Dukungan Dark Mode:** Menggunakan selector `dark:` atau class-based dark mode NativeWind.
- **ATURAN KERAS (HARD RULE):** Dilarang keras melakukan *hardcode* nilai piksel atau kode hex warna langsung di dalam komponen (misal: `style={{ backgroundColor: '#2E8B57' }}`). Selalu gunakan *utility classes* dari Tailwind (misal: `className="bg-primary dark:bg-primary-dark"` atau semantic CSS variables).

---

## 3. Design Tokens (Variabel Desain)

### A. Palet Warna (Color Palette) — Light Mode vs Calming Dark Mode

Prinsip Dark Mode FreedFinance: **Anti-Silau, Lembut, dan Bebas Ketegangan Visual.** 
Hindari hitam pekat murni (`#000000`) karena menciptakan *harsh contrast* yang melelahkan mata dan meningkatkan tensi pengguna saat memeriksa keuangan malam hari.

| Token Key | Kelas Tailwind | Light Mode | Dark Mode (Calming) | Filosofi & Penggunaan |
| :--- | :--- | :--- | :--- | :--- |
| **`background`** | `bg-background` / `dark:bg-background-dark` | `#FFFFFF` (Putih Bersih) | `#0F172A` (Velvety Slate 900) | Memberikan kedalaman tanpa *pitch black* yang kaku. |
| **`surface` / `card`** | `bg-surface` / `dark:bg-surface-dark` | `#F4F6F5` / `#FFFFFF` | `#1E293B` (Deep Slate 800) | Kontainer kartu transaksi & tabungan dengan kontras sejuk. |
| **`surface-elevated`**| `bg-surface-elevated` / `dark:bg-surface-elevated-dark`| `#FFFFFF` (Shadow) | `#283548` (Slate Blue container) | Modal, dropdown, dan floating sheets. |
| **`border`** | `border-border` / `dark:border-border-dark` | `#E2E8F0` (Border Slate) | `#334155` (Muted Slate 700) | Garis pemisah halus tanpa distraksi. |
| **`primary`** | `bg-primary` / `dark:bg-primary-dark` | `#4E7C59` (Deep Sage) | `#529E72` / `#6EE7B7` (Luminous Soft Mint) | Aksen ketenangan & tombol utama; terlihat segar di latar gelap. |
| **`primary-container`**| `bg-primary-container` / `dark:bg-primary-container-dark`| `#EBF4EE` (Soft Sage) | `#193325` (Deep Pine Container) | Latar badge "Aman untuk dipakai" dan highlight kartu. |
| **`accent`** | `bg-accent` / `dark:bg-accent-dark` | `#FFF6E0` (Warm Cream) | `#FDE68A` / `#F6C870` (Soft Amber Honey) | Latar ikon kategori keluarga dan belanja, ramah & hangat. |
| **`accent-container`**| `bg-accent-container` / `dark:bg-accent-container-dark`| `#FFFBF0` | `#332815` (Deep Warm Bronze) | Latar ikon kategori dalam Dark Mode. |
| **`foreground` (Text)**| `text-foreground` / `dark:text-foreground-dark`| `#1E293B` (Deep Slate) | `#F8FAFC` (Soft Off-White) | Keterbacaan optimal tanpa efek *glare* putih menusuk. |
| **`muted` (Text)** | `text-muted` / `dark:text-muted-dark` | `#64748B` (Slate Muted) | `#94A3B8` (Cool Silver Slate) | Tanggal, catatan, dan label sekunder. |
| **`safe` / `success`**| `bg-success` / `dark:bg-success-dark` | `#4E7C59` | `#86EFAC` (Pastel Mint) | Status anggaran aman & saldo cukup. |
| **`warning` / `alert`**| `bg-danger-subtle` / `dark:bg-danger-subtle-dark`| `#E88D72` (Soft Coral) | `#FB923C` / `#F87171` (Muted Terracotta) | Perhatian lembut **tanpa merah agresif**. |

---

### B. Tipografi (Typography)
- **Font Family Utama:** *Inter* atau *Nunito* (Sans-serif bersih, ramah, dan keterbacaan tinggi di berbagai ukuran).
- **Hierarki Text:** 
  - Display: 32px (Bold)
  - Heading: 24px (SemiBold)
  - Body: 16px (Regular)
  - Caption: 13px (Medium)
- **ATURAN FINANSIAL (Tabular Figures):** Wajib menggunakan varian `tabular-nums` pada setiap angka nominal mata uang (`Rp 4.350.000`), baik pada Light Mode maupun Dark Mode, sehingga angka selalu rata secara vertikal.

---

### C. Bentuk & Spasi (Border Radius & Spacing)
- **Border Radius:** *Soft Rounded* (`rounded-xl` untuk button: 12px, `rounded-2xl` untuk cards: 16px).
- **Dark Mode Elevation & Glow:** Pada Dark Mode, hindari *box-shadow* hitam pekat (karena tidak tampak pada latar gelap). Gunakan *subtle border* (`border border-slate-700/60`) atau *ambient border glow* bernuansa sage lembut (`border-emerald-500/30`) pada kartu sorotan.
- **Spacing:** Skala Tailwind standar (`p-4`, `m-2`, `gap-3`, `gap-4`).

---

### D. Ikonografi (Iconography)
- **Library Resmi:** `lucide-react-native`.
- **Stroke:** Konsisten `2.0` hingga `2.5`.
- **Warna Ikon Dark Mode:** Ikon di dalam kartu transaksi menggunakan aksen amber atau sage lembut yang ditaruh di dalam lingkaran kontainer bertone redup (`bg-[#332815]` atau `bg-[#193325]`), menjaga kenyamanan mata di malam hari.

---

## 4. Anatomi Komponen Inti dalam Dark Mode

### A. Kartu "Uang Bebas Pakai" (Dark Mode)
- **Latar:** `bg-slate-800` (`#1E293B`) dengan border sage halus (`border-emerald-500/30`).
- **Badge Status:** `bg-emerald-950/70 border border-emerald-500/40 text-emerald-300`, bertuliskan *"Aman untuk dipakai"*.
- **Nominal Saldo:** `text-slate-50 tabular-nums font-bold text-2xl`.

### B. Transaction Card (Dark Mode)
- **Latar:** `bg-slate-800/90 rounded-2xl p-4`.
- **Sisi Kiri:** Lingkaran kategori `bg-amber-950/50` dengan ikon Lucide berwarna warm amber.
- **Sisi Tengah:** Nama transaksi `text-slate-100 font-semibold`, tanggal `text-slate-400 text-xs`.
- **Sisi Kanan:** Nominal `text-slate-200 tabular-nums`.

### C. Primary Button (Dark Mode)
- **Latar:** Luminous Mint Sage `bg-[#529E72]` atau `bg-emerald-600 active:bg-emerald-700`.
- **Teks:** `text-white font-medium rounded-xl py-3 px-5`.

---

## 5. Panduan Tailwind Configuration (`tailwind.config.js` Snippet)

```javascript
module.exports = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: {
          DEFAULT: '#FFFFFF',
          dark: '#0F172A',
        },
        surface: {
          DEFAULT: '#F4F6F5',
          dark: '#1E293B',
          elevated: '#283548',
        },
        primary: {
          DEFAULT: '#4E7C59',
          dark: '#529E72',
          light: '#6EE7B7',
          container: '#EBF4EE',
          'container-dark': '#193325',
        },
        accent: {
          DEFAULT: '#FFF6E0',
          dark: '#FDE68A',
          container: '#FFFBF0',
          'container-dark': '#332815',
        },
        muted: {
          DEFAULT: '#64748B',
          dark: '#94A3B8',
        },
        foreground: {
          DEFAULT: '#1E293B',
          dark: '#F8FAFC',
        },
        alert: {
          DEFAULT: '#E88D72',
          dark: '#FB923C',
        }
      }
    }
  }
}
```
