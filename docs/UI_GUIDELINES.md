# UI Guidelines, Design System, & Dynamic Component Architecture

## Repository: bridge-care/frontend

Dokumen ini mendefinisikan spesifikasi sistem desain visual, standardisasi token antarmuka, serta arsitektur komponen dinamis yang dapat digunakan ulang (reusable) di seluruh modul platform Bridge Care.

---

### 1. Fondasi Token Desain & Standardisasi Visual

Seluruh komponen visual wajib mengacu secara ketat pada skala token global di bawah ini untuk mencegah inkonsistensi rendering visual antar modul.

#### 1.1 Palet Warna Semantik

| Token Name | Hex Code | Peruntukan Fungsional |
|---|---|---|
| `color-primary-50` | `#EFF6FF` | Background aksen, hover tint |
| `color-primary-100` | `#DBEAFE` | Border aktif, badge background |
| `color-primary-500` | `#3B82F6` | Elemen interaktif sekunder, fokus border |
| `color-primary-600` | `#2563EB` | Warna primer aksi utama, tombol default |
| `color-primary-700` | `#1D4ED8` | State hover/pressed aksi primer |
| `color-surface-bg` | `#F8FAFC` | Latar kanvas aplikasi global (Slate 50) |
| `color-surface-card` | `#FFFFFF` | Latar kontainer, panel, modal |
| `color-surface-border`| `#E2E8F0` | Border standar panel, divider, kartu (Slate 200) |
| `color-surface-border-strong`| `#CBD5E1` | Border penegasan input dan dropzone (Slate 300) |
| `color-surface-muted` | `#F1F5F9` | Latar tabel header, input disabled (Slate 100) |
| `color-text-main` | `#0F172A` | Teks judul, label utama, body copy (Slate 900) |
| `color-text-muted` | `#64748B` | Subtitle, placeholder, metadata (Slate 500) |
| `color-success-50`..`900` | `#ECFDF5` - `#064E3B` | Sukses, terkonfirmasi, armada tersedia |
| `color-warning-50`..`900` | `#FFFBEB` - `#78350F` | Pending payment, soft-lock timer |
| `color-danger-50`..`900` | `#FEF2F2` - `#7F1D1D` | Emergency dispatch, refund required, error |
| `color-info-50`..`900` | `#F0F9FF` - `#0C4A6E` | Active consultation, running state |

#### 1.2 Skala Tipografi & Line Height

Font keluarga tunggal lokal (`@fontsource-variable/inter`): `'Inter Variable'`, `'Inter'`, `-apple-system`, `BlinkMacSystemFont`, `sans-serif`.

| Kategori | Ukuran (`rem` / `px`) | Weight | Line Height | Tracking |
|---|---|---|---|---|
| `heading-page` | `1.75rem` (28px) | 700 (`Bold`) | `2.25rem` (36px) | `-0.02em` |
| `heading-section`| `1.25rem` (20px) | 600 (`SemiBold`)| `1.75rem` (28px) | `-0.01em` |
| `heading-card` | `1.00rem` (16px) | 600 (`SemiBold`)| `1.50rem` (24px) | `0em` |
| `body-base` | `0.875rem` (14px) | 400 (`Regular`) | `1.25rem` (20px) | `0em` |
| `body-medium` | `0.875rem` (14px) | 500 (`Medium`) | `1.25rem` (20px) | `0em` |
| `caption` | `0.75rem` (12px) | 500 (`Medium`) | `1.00rem` (16px) | `0.01em` |

#### 1.3 Standardisasi Dimensi, Spacing, & Radius

Untuk memastikan homogenitas total pada seluruh antarmuka:
- Tinggi Komponen Kontrol Interaktif (Button, Input, Select, DatePicker):
  - Ukuran `sm`: Tinggi tetap `32px` (`h-8`), padding horizontal `12px` (`px-3`), font `12px` (`text-xs`).
  - Ukuran `md` (Default): Tinggi tetap `40px` (`h-10`), padding horizontal `16px` (`px-4`), font `14px` (`text-sm`).
  - Ukuran `lg`: Tinggi tetap `48px` (`h-12`), padding horizontal `20px` (`px-5`), font `16px` (`text-base`).
- Border Radius Seragam:
  - Elemen Kontrol Form, Badge, & Tombol: `6px` (`rounded-control`).
  - Panel Kontainer, Tabel, & Modal Dialog: `8px` (`rounded-container`).
  - Kartu Konten & Area Unggahan: `10px` (`rounded-card`).
- Box Shadow Standar:
  - Card & Base Surface: `0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)` (`shadow-sm`).
  - Modal, Dialog, & Popover: `0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)` (`shadow-lg`).

---

### 2. Standar Komponen Dasar Terpadu

Semua modul dilarang keras mengimplementasikan tombol, input, atau kartu kustom mandiri. Seluruh variasi tampilan ditangani lewat varian terpusat.

#### 2.1 Tombol Terstandarisasi (`Button`)

Semua varian tombol memiliki dimensi tinggi, ketebalan teks, transisi mikro (`transition-colors duration-150`), dan ring fokus aksesibilitas yang seragam (`focus:outline-none focus:ring-2 focus:ring-offset-2`).

```typescript
type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}
```

Aturan visual per varian:
- `primary`: Background `#2563EB`, text putih, border transparan. Hover `#1D4ED8`. Ring fokus `#2563EB`.
- `secondary`: Background `#F1F5F9`, text `#0F172A`, border transparan. Hover `#E2E8F0`. Ring fokus `#64748B`.
- `outline`: Background transparan, text `#0F172A`, border `#E2E8F0`. Hover `#F8FAFC`. Ring fokus `#2563EB`.
- `danger`: Background `#DC2626`, text putih, border transparan. Hover `#B91C1C`. Ring fokus `#DC2626`.
- `ghost`: Background transparan, text `#64748B`, border transparan. Hover `#F1F5F9`. Ring fokus `#64748B`.

#### 2.2 Kontrol Form Seragam (`Input`, `Select`, `Textarea`, `DatePicker`)

Seluruh elemen input wajib memiliki tampilan identik: border `#E2E8F0`, latar `#FFFFFF`, teks `#0F172A`, placeholder `#64748B`. State invalid/error selalu mengubah border menjadi `#DC2626` dan memunculkan ring fokus error `#DC2626`.

```typescript
interface FormFieldProps {
  label?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  id: string;
}
```

Struktur visual form field:
1. Label di atas kontrol: Ukuran `14px`, weight `500`, warna `#0F172A`, penanda asterisk merah jika `required`.
2. Kotak kontrol input: Tinggi terstandarisasi (`32px`, `40px`, atau `48px`).
3. Keterangan bantuan atau pesan kesalahan: Ukuran `12px`, diletakkan tepat di bawah kontrol dengan margin atas `4px`. Teks error berwarna `#DC2626`.

---

### 3. Arsitektur Komponen Dinamis & Reusable Antar Modul

Komponen di tingkat ini dirancang berbasis generic TypeScript dan compound pattern agar satu implementasi komponen dapat melayani seluruh modul (Home Care, Telekonsultasi, Logistik Ambulans, Finansial).

#### 3.1 Generic Data Table (`DataTable<T>`)

Komponen tabel dinamis yang menangani rendering data, pengurutan, pagination, empty state, dan skeleton loading tanpa memerlukan duplikasi markup tabel pada masing-masing domain.

```typescript
interface ColumnDef<T> {
  header: string;
  accessorKey?: keyof T;
  cell?: (item: T) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
  width?: string;
  sortable?: boolean;
  sortValue?: (item: T) => string | number;
}

interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  isLoading?: boolean;
  totalItems?: number;
  currentPage?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  cursorPagination?: {
    hasMore: boolean;
    hasPrev: boolean;
    isLoading?: boolean;
    onNext: () => void;
    onPrev: () => void;
  };
  emptyMessage?: string;
  onRowClick?: (item: T) => void;
  ariaLabel?: string;
}
```

Standardisasi visual tabel:
- Header baris: Background `#F1F5F9`, border bawah `#E2E8F0`, tinggi baris `44px`, teks `12px` font-weight `600` warna `#475569`.
- Body baris: Background `#FFFFFF`, border bawah `#E2E8F0`, tinggi baris `52px`, teks `14px` warna `#0F172A`. Hover baris `#F8FAFC`.

#### 3.2 Dynamic Status Badge (`StatusBadge`)

Komponen badge semantik dinamis yang menerjemahkan status domain backend menjadi tampilan visual yang konsisten secara otomatis.

```typescript
type SystemStatus =
  | 'CREATED'
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'IN_TRANSIT'
  | 'IN_SERVICE'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REQUIRES_REFUND'
  | 'REFUNDED'
  | 'PAID_WAITING_DOCTOR'
  | 'ACTIVE'
  | 'CONSULTATION_ENDED'
  | 'SUMMARY_FILED'
  | 'SEARCHING_FLEET'
  | 'FLEET_ASSIGNED'
  | 'EN_ROUTE_PICKUP'
  | 'ON_SCENE'
  | 'EN_ROUTE_HOSPITAL'
  | 'ARRIVED_HOSPITAL'
  | 'NO_FLEET_AVAILABLE'
  | 'AVAILABLE'
  | 'ASSIGNED'
  | 'DISPATCHED'
  | 'MAINTENANCE'
  | 'OFF_DUTY'
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED'
  | 'SETTLEMENT'
  | 'CAPTURE'
  | 'DENY'
  | 'CANCEL'
  | 'EXPIRE'
  | 'REFUND'
  | 'CHARGEBACK';

interface StatusBadgeProps {
  status: SystemStatus;
  customLabel?: string;
}
```

Pemetaan gaya status visual terpusat memakai skala token `warning-*`, `success-*`, `info-*`, `danger-*`, dan `surface-muted`:
- Status Peringatan (`PENDING`, `PENDING_PAYMENT`, `SEARCHING_FLEET`, `PAID_WAITING_DOCTOR`, `MAINTENANCE`).
- Status Sukses / Tersedia (`CONFIRMED`, `COMPLETED`, `AVAILABLE`, `VERIFIED`, `SETTLEMENT`, `CAPTURE`, `SUMMARY_FILED`, `ARRIVED_HOSPITAL`).
- Status Operasi / Berjalan (`IN_TRANSIT`, `IN_SERVICE`, `FLEET_ASSIGNED`, `ASSIGNED`, `DISPATCHED`, `ACTIVE`, `EN_ROUTE_PICKUP`, `ON_SCENE`, `EN_ROUTE_HOSPITAL`).
- Status Netral (`CREATED`, `CONSULTATION_ENDED`, `OFF_DUTY`, `REFUNDED`, `REFUND`).
- Status Kegagalan / Kritis (`REQUIRES_REFUND`, `CANCELLED`, `CANCEL`, `EXPIRED`, `EXPIRE`, `NO_FLEET_AVAILABLE`, `REJECTED`, `DENY`, `CHARGEBACK`).

Dimensi badge terstandarisasi: tinggi `24px`, padding horizontal `8px`, radius `6px`, font `12px`, font-weight `500`.

#### 3.3 Dynamic Modal Dialog (`Modal`)

Modal seragam dengan animasi backdrop fade, panel zoom transition, kontrol keyboard escape, dan penanganan scroll lock terpusat.

```typescript
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
}
```

Standardisasi modal:
- Backdrop: Background `rgba(15, 23, 42, 0.5)` dengan filter `backdrop-blur-sm`.
- Container: Background `#FFFFFF`, radius `8px`, shadow `shadow-lg`, border `#E2E8F0`.
- Header: Padding `20px` (`p-5`), border bawah `#E2E8F0`, judul berukuran `18px` font-weight `600`.
- Body: Padding `20px` (`p-5`), max-height `calc(85vh - 140px)` dengan overflow auto vertikal.
- Footer: Padding `16px 20px`, latar `#F8FAFC`, border atas `#E2E8F0`, penataan tombol rapat kanan (`flex justify-end gap-3`).

#### 3.4 Metric Summary Card (`StatCard`)

Komponen kartu metrik operasional untuk dashboard paramedis, dokter, logistik ambulans, dan auditor.

```typescript
interface StatCardProps {
  title: string;
  value: string | number;
  subValue?: string;
  trend?: {
    value: string;
    direction: 'up' | 'down' | 'neutral';
  };
  icon: React.ReactNode;
}
```

Standardisasi kartu:
- Background `#FFFFFF`, padding `20px`, radius `8px`, border `#E2E8F0`, shadow `shadow-sm`.
- Icon container: Kotak berdimensi `44px` x `44px`, radius `6px`, latar `#EFF6FF`, warna icon `#2563EB`.

---

### 4. Pola Status Antarmuka (Feedback & Layout States)

Seluruh modul wajib menangani 4 status siklus data secara seragam tanpa menggunakan layout kustom ad-hoc.

#### 4.1 Skeleton Loader Kontainer

Saat data asynchronous sedang dimuat (TanStack Query status `isLoading`), dilarang menggunakan spinner fullscreen berputar jika konteksnya adalah tabel atau kartu. Gunakan block skeleton abu-abu terstandarisasi dengan animasi pulsasi:

```html
<div class="animate-pulse bg-slate-200 rounded-md"></div>
```

Warna dasar skeleton wajib bernilai Slate 200 (`#E2E8F0`) dengan radius `6px`.

#### 4.2 Empty State Seragam

Jika array data bernilai kosong, tampilkan komponen `EmptyState` dengan spesifikasi:
- Kontainer tinggi minimal `280px`, flexbox centered vertikal dan horizontal.
- Ikon representasi berukuran `48px` x `48px` dengan warna `#94A3B8`.
- Teks judul kosong berukuran `16px` font-weight `600` warna `#0F172A`.
- Teks deskripsi berukuran `14px` warna `#64748B`, margin atas `4px`.
- Tombol aksi opsional diletakkan dengan margin atas `16px`.

#### 4.3 Error State & Komponen Fallback

Ketika terjadi kegagalan transmisi API:
- Tampilkan blok error berlatar `#FEF2F2`, border `#FECACA`, radius `8px`, padding `16px`.
- Teks pesan error berukuran `14px` font-weight `500` warna `#991B1B`.
- Tombol retry sekunder menggunakan varian `outline` dengan warna teks danger `#DC2626`.

---

### 5. Standardisasi Tampilan Khusus Modul Medis

Meskipun modul memiliki alur kerja berbeda, komponen visual khusus tetap memakai token dasar yang identik.

#### 5.1 Telekonsultasi Session Countdown

Bar navigasi atas pada ruang telekonsultasi WebRTC menggunakan timer terstandarisasi:
- Container tinggi `36px`, padding horizontal `12px`, radius `6px`, border `1px solid`.
- Waktu normal (> 5 menit): Background `#F1F5F9`, border `#E2E8F0`, teks `#0F172A`, font monospace.
- Peringatan sesi (<= 5 menit): Background `#FEF3C7`, border `#FDE68A`, teks `#92400E`.
- Sesi kritis (<= 1 menit): Background `#FEE2E2`, border `#FECACA`, teks `#DC2626` dengan animasi ping pada indikator waktu.

#### 5.2 Kontainer Peta Geospasial (Leaflet.js)

Kontainer peta pelacakan ambulans dan alamat pasien:
- Border luar `#E2E8F0`, radius `8px`, overflow terpotong (`overflow-hidden`).
- Stylesheet `leaflet/dist/leaflet.css` dibundel secara lokal melalui Vite tanpa tautan CDN.
- Label HTML pada marker `L.divIcon` wajib melewati fungsi escaping karakter HTML sebelum dirender.
- Lifecycle peta dikelola secara imperatif dengan pemanggilan `map.remove()` pada pembersihan `useEffect` saat komponen unmount.
- Floating control overlay: Seluruh panel kontrol di atas peta wajib memiliki latar `#FFFFFF` dengan opacity 95%, border `#E2E8F0`, shadow `shadow-md`, dan radius `6px`.