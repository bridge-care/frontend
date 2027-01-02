# Catatan Perubahan Frontend (Changelog)

Seluruh perubahan relevan pada repositori Frontend Bridge Care didokumentasikan di berkas ini.

## [Unreleased]

## [0.2.0] - 2027-01-02

### Perlu disiapkan
- Gunakan backend v0.2.0. Alamat bawaannya kini `http://127.0.0.1:28488`.
- Kunci publik Midtrans diberikan saat membangun image produksi.

### Diubah
- Status pembayaran mengikuti jawaban server, termasuk status refund.
- Tagihan ambulans muncul sendiri setelah terbit.

### Diperbaiki
- Halaman tidak lagi kosong saat aplikasi dibuka lewat Docker Compose.
- Pesan konsultasi yang gagal terkirim tidak hilang dan dapat dikirim ulang.

### Keamanan
- Berkas `.env` lokal tidak lagi masuk ke image.

## [0.1.0] - 2026-12-31

Rilis pertama antarmuka web Bridge Care.

### Ditambahkan
- Komponen `ErrorBoundary.tsx` untuk penanganan galat runtime komponen antarmuka dengan opsi pemulihan sesi.
- Komponen `FileUpload.tsx` dengan dukungan drag-and-drop, validasi ukuran berkas 5MB, pengecekan MIME type, dan integrasi endpoint unggah backend.
- Injeksi otomatis header `X-Request-ID` dan penanganan batas multipart pada klien HTTP (`src/lib/apiClient.ts`).
- Inisialisasi spesifikasi sistem desain visual dan panduan antarmuka (`docs/UI_GUIDELINES.md`).
- Dokumen pemetaan pengelolaan status aplikasi (`docs/STATE_MANAGEMENT_MAP.md`).
- Dokumen pemetaan batas modul fitur (`docs/MODULE_BOUNDARY_MAP.md`).
- Registri token desain komponen antarmuka (`docs/registry/COMPONENT_TOKENS.md`).
- Dokumen ADR, Known Issues, dan Glosarium teknis frontend.
- Inisialisasi aplikasi SPA berbasis Vite, React 19, dan TypeScript Strict Mode.
- Konfigurasi token Tailwind CSS sesuai registri desain sistem.
- Implementasi pustaka komponen antarmuka terstandarisasi (`Button`, `Input`, `StatusBadge`, `Modal`, `DataTable`, `StatCard`, `Skeleton`, `EmptyState`).
- Konfigurasi klien HTTP (`apiClient`) dan QueryClient TanStack Query v5.
- Konfigurasi state store global Zustand (`authStore`, `uiStore`).
- Konfigurasi dev environment kontainer Docker dan integrasi HMR reverse proxy Caddy.
- Setup pengujian unit dan cakupan kode berbasis Vitest.
- Penambahan pustaka pendukung simulasi aksi pengujian `@testing-library/user-event`.
- Konfigurasi linter kode ESLint v9 Flat Config (`eslint.config.js`).
- Konfigurasi pemformat kode Prettier (`.prettierrc`) dan proteksi dokumen markdown (`.prettierignore`).
- Dokumen panduan referensi perintah CLI operasional frontend pada `docs/CLI_CHEATSHEET.md`.
- Halaman autentikasi `LoginPage.tsx` dan `RegisterPage.tsx` disertai formulir pendaftaran multi-peran pasien dan tenaga medis.
- Komponen pembungkus otorisasi rute `ProtectedRoute.tsx` dan `RoleGuard.tsx`.
- Komponen antarmuka katalog tindakan medis `ServiceCatalogPage.tsx` dan direktori tenaga medis terverifikasi `ProviderDirectory.tsx`.
- Wizard reservasi home care `SlotBookingWizard.tsx` disertai integrasi timer hitung mundur kunci slot 15 menit.
- Dialog pembayaran transaksi `PaymentModal.tsx` terintegrasi Midtrans Snap serta tombol simulator callback webhook lokal.
- Komponen riwayat reservasi dan tagihan `BillingHistoryPage.tsx` terintegrasi dengan tabel data dan `PaymentStatusIndicator.tsx`.
- Navigasi dan pembatasan halaman untuk tujuh peran pengguna, beserta dashboard ringkasan per peran.
- Pendaftaran nakes dua tahap dengan unggah STR/SIP, serta halaman profil dan rekam medis dasar.
- Konsol kunjungan paramedis dan formulir ringkasan tindakan medis.
- Ruang telekonsultasi dengan video WebRTC, obrolan WebSocket, pengelolaan jadwal dokter, dan resep elektronik.
- Permintaan ambulans darurat, pelacakan armada pada peta Leaflet, radar dispatcher, dan konsol pengemudi.
- Konsol admin untuk verifikasi nakes, katalog, armada, metrik operasional, jejak audit, ledger, dan refund manual.
- Tipe TypeScript yang dihasilkan dari kontrak OpenAPI backend dan diperiksa di CI.
- Uji e2e Playwright untuk autentikasi, reservasi, telekonsultasi, dan ambulans, serta ambang cakupan uji.


### Diubah
- Pengelola paket dan runtime pengembangan berpindah ke Bun.
- Port pengembangan lokal dipindahkan ke `127.0.0.1:28481`.
- Migrasi engine Tailwind CSS ke versi 4 berbasis CSS-first direktif `@theme` dan plugin `@tailwindcss/vite`.

### Dihapus
- Eliminasi berkas konfigurasi usang `postcss.config.js` dan `tailwind.config.ts`.
- Pencopotan dependensi `postcss` dan `autoprefixer`.

### Keamanan
- Token akses hanya disimpan di memori dan diperbarui lewat cookie HTTP-only.
- Dokumen unggahan dibuka lewat permintaan terautentikasi, dan tautan pembayaran dibatasi ke domain Midtrans.
- Kerentanan `minimatch` pada perkakas pengembangan ditutup.
