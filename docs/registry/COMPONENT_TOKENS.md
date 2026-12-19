# Registri Token Komponen Antarmuka (Component Tokens)

## Repositori: bridge-care/frontend

Dokumen ini mendefinisikan token visual komponen antarmuka yang terikat langsung dengan konfigurasi `@theme` Tailwind CSS v4 pada `src/index.css`.

### 1. Token Warna Semantik
| Token | Nilai Hex | Penggunaan |
| :--- | :--- | :--- |
| `primary-50` | `#EFF6FF` | Latar aksen halus dan menu aktif |
| `primary-100` | `#DBEAFE` | Border aktif, indikator badge |
| `primary-300`..`500` | `#93C5FD` - `#3B82F6` | Elemen interaktif sekunder dan ring fokus |
| `primary-600` | `#2563EB` | Tombol aksi primer, tautan utama |
| `primary-700`..`950` | `#1D4ED8` - `#172554` | State hover aksi primer dan teks aksen |
| `secondary-50`..`900` | `#F0FDFA` - `#134E4A` | Latar dan teks komponen sekunder |
| `danger-50`..`900` | `#FEF2F2` - `#7F1D1D` | Galat, darurat ambulans, status gagal |
| `warning-50`..`900` | `#FFFBEB` - `#78350F` | Pembayaran tertunda, timer kunci slot |
| `success-50`..`900` | `#ECFDF5` - `#064E3B` | Terkonfirmasi, selesai, terverifikasi |
| `info-50`..`900` | `#F0F9FF` - `#0C4A6E` | Sesi aktif dan perjalanan armada |
| `surface-bg` | `#F8FAFC` | Latar kanvas utama aplikasi |
| `surface-card` | `#FFFFFF` | Latar kontainer kartu, tabel, dan modal |
| `surface-border` | `#E2E8F0` | Garis batas standar komponen |
| `surface-border-strong` | `#CBD5E1` | Garis batas penegasan dan area dropzone |
| `surface-muted` | `#F1F5F9` | Latar header tabel dan input nonaktif |
| `text-main` | `#0F172A` | Teks judul, label, dan isi utama |
| `text-muted` | `#64748B` | Subtitle, placeholder, dan metadata |

### 2. Tipografi & Radius
- **Font:** `'Inter Variable', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif` (dibundel lokal via `@fontsource-variable/inter`).
- **Radius:** `radius-control` (`6px`), `radius-container` (`8px`), `radius-card` (`10px`).

### 3. Standar Dimensi Komponen Kontrol
- **Ukuran Kecil (`sm`):** Tinggi 32px (`h-8`), padding horizontal 12px (`px-3`), font 12px (`text-xs`), radius 6px.
- **Ukuran Standar (`md`):** Tinggi 40px (`h-10`), padding horizontal 16px (`px-4`), font 14px (`text-sm`), radius 6px.
- **Ukuran Besar (`lg`):** Tinggi 48px (`h-12`), padding horizontal 20px (`px-5`), font 16px (`text-base`), radius 6px.
