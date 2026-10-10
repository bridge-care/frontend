# Peta Pengelolaan State Frontend (State Management Map)

## Repositori: bridge-care/frontend

Dokumen ini mendefinisikan pembagian tanggung jawab pengelolaan data antara Server State dan Client State pada aplikasi React 19 SPA.

### 1. Server State (TanStack Query v5)
Seluruh data yang berasal dari REST API dikelola melalui kueri dan mutasi TanStack Query:
- **Katalog Penyedia Layanan:** Caching daftar dokter, perawat, fisioterapis (`staleTime: 5 menit`).
- **Riwayat Transaksi & Detail Pesanan:** Data status pembayaran, status armada ambulans, status pemesanan.
- **Pesan Chat Telekonsultasi:** Riwayat pesan teks sesi aktif sebelum upgrade ke WebSocket.
- **Kebijakan Cache Global:**
  - `staleTime`: 300.000 ms (5 menit)
  - `gcTime`: 1.800.000 ms (30 menit)
  - `retry`: 2 kali
  - `refetchOnWindowFocus`: false

### 2. Client State (Zustand)
Zustand hanya digunakan untuk status antarmuka lokal dan sesi transient:
- **Auth Session Store:** Menyimpan profil pengguna aktif dan status login di memori aplikasi.
- **WebRTC Active Stream Store:** Menyimpan instance `MediaStream` lokal/remote dan status koneksi peer.
- **UI Modal & Drawer Store:** Mengatur visibilitas dialog, toast notifikasi, dan drawer navigasi.
- **Ambulance Tracking UI Store:** Menyimpan fokus koordinat viewport peta dan mode pelacakan kendaraan.

### 3. Batasan Arsitektural
- Dilarang menduplikasi data hasil panggilan REST API dari TanStack Query ke dalam Zustand store.
- Mutasi data di sisi server wajib memicu pembatalan kueri (`queryClient.invalidateQueries`) untuk memuat data terkini.
