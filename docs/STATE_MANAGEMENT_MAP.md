# Peta Pengelolaan State Frontend (State Management Map)

## Repositori: bridge-care/frontend

Dokumen ini mendefinisikan pembagian tanggung jawab pengelolaan data antara Server State dan Client State pada aplikasi React 19 SPA.

### 1. Server State (TanStack Query v5)
Seluruh data yang berasal dari REST API dikelola melalui kueri dan mutasi TanStack Query:
- **Katalog Layanan & Direktori Tenaga Kesehatan:** Daftar layanan medis, dokter, perawat, dan fisioterapis (`staleTime: 5 menit`).
- **Riwayat Transaksi & Detail Pesanan:** Data status pembayaran, status panggilan ambulans, dan daftar reservasi home care.
- **Pesan Chat Telekonsultasi, Telemetri Ambulans & Metrik Admin:** Riwayat percakapan sebelum sinkronisasi WebSocket, daftar armada dan permintaan ambulans, ledger finansial, log audit kursor, serta metrik operasional.
- **Peta Waktu Nyata Ambulans (`useAmbulanceSocket`):** Posisi armada terbaru, status perjalanan, dan informasi tagihan pasca-layanan diterima melalui WebSocket `/ws/ambulance?ticket=...` (tiket sekali pakai 30 detik) dan menyegarkan kueri terkait lewat `queryClient.invalidateQueries`.
- **Kebijakan Cache & Retry Terkendali:**
  - `staleTime`: 300.000 ms (5 menit)
  - `gcTime`: 1.800.000 ms (30 menit)
  - `retry`: Tidak mengulang status HTTP `400`, `401`, `403`, `404`, `409`, `422`; maksimal 2 kali untuk gangguan jaringan, `429` (menghormati `Retry-After`), dan `503`/`504`.
  - `refetchOnWindowFocus`: `false`

### 2. Client State (Zustand di Memori)
Zustand hanya digunakan untuk status sesi transient dan antarmuka lokal:
- **Auth Session Store (`useAuthStore`):** Menyimpan `accessToken`, `user`, `isAuthenticated`, dan `isBootstrapping` murni di memori aplikasi tanpa `localStorage` atau `sessionStorage`. Sesi dipulihkan saat boot dan diperbarui saat HTTP 401 lewat single-flight silent refresh ke `POST /api/v1/auth/refresh` berbasis cookie HTTP-only.
- **UI Modal & Drawer Store (`useUiStore`):** Mengatur visibilitas `MobileNavDrawer` dan modal aktif.
- **Idempotency Key Manager (`useIdempotentMutation`):** Menyimpan pasangan fingerprint payload dan kunci UUID `Idempotency-Key` selama siklus mutasi kritis hingga permintaan berhasil atau payload berubah.

### 3. Batasan Arsitektural
- Dilarang menduplikasi respons daftar REST API dari TanStack Query ke dalam Zustand store.
- Mutasi data di sisi server wajib memanggil `queryClient.invalidateQueries` untuk memuat ulang data terkini.
- `queryClient` berlangganan pada perubahan `useAuthStore` dan memanggil `queryClient.clear()` setiap kali sesi berakhir atau pengguna berganti akun, sementara pembaruan token senyap mempertahankan cache aktif.
- Seluruh `queryKey` data privat menyertakan identitas pengguna (`user.id`) agar cache tidak tercampur lintas akun.
