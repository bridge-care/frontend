# Masalah Diketahui & Catatan Frontend (Known Issues)

## ISSUE-F01: Memory Leak pada Lifecycle Peta Leaflet.js
- **Status:** Selesai
- **Deskripsi:** Pergantian rute pada React Router dapat menyebabkan kontainer DOM peta Leaflet tertinggal di memori jika pembersihan tidak dipanggil.
- **Penyelesaian:** Komponen `AmbulanceMap` menyimpan referensi peta pada `useRef` dengan dependensi `useEffect` kosong dan memanggil `map.remove()` saat unmount, diverifikasi melalui unit test `AmbulanceMap.test.tsx`.

## ISSUE-F02: Reconnect Loop saat Penutupan Sesi Telekonsultasi Normal
- **Status:** Selesai
- **Deskripsi:** Algoritma auto-reconnect WebSocket dapat memicu loop permintaan tiket jika tidak membedakan penutupan normal kode `1000` dari gangguan jaringan.
- **Penyelesaian:** Hook WebSocket telekonsultasi menghentikan sambungan ulang saat menerima kode `1000` atau sinyal terminasi, memicu peralihan langsung ke ringkasan konsultasi, dan membatasi sambungan ulang berjeda eksponensial khusus untuk putus jaringan abnormal.

## ISSUE-F04: Simulator Webhook Midtrans Terisolasi pada Mode Pengembangan
- **Status:** Aktif sesuai rancangan (opt-in)
- **Deskripsi:** Endpoint callback Midtrans pada backend mewajibkan verifikasi tanda tangan hash SHA-512 memakai `MIDTRANS_SERVER_KEY` sisi server.
- **Penyelesaian:** Kunci rahasia gateway tidak pernah disisipkan ke variabel publik frontend. Middleware simulator lokal Vite hanya terdaftar ketika `ENABLE_DEV_WEBHOOK_SIMULATOR=true` pada host loopback, mewajibkan header `Origin` lokal dan `Content-Type: application/json`, membatasi payload maksimal 64KB, serta hanya menerima kunci sandbox berawalan `SB-Mid-server-`. Bundel produksi disajikan oleh tahap `production` berbasis `caddy:2.8-alpine` non-root tanpa simulator.

## ISSUE-F05: Input ID Pengemudi Berbasis UUID pada Manajemen Armada
- **Status:** Terbuka (menunggu endpoint daftar pengguna per peran di backend)
- **Deskripsi:** API backend belum menyediakan endpoint untuk mencari pengguna berdasarkan peran `AMBULANCE_DRIVER`, sehingga form tambah/ubah armada pada konsol admin belum dapat menampilkan daftar seluruh pengemudi secara langsung dari server.
- **Penanganan Sementara:** `FleetFormModal` menerapkan validasi pola UUID pada kolom `driver_id` serta menyediakan pilihan cepat dari pengemudi yang sudah terhubung pada armada terdaftar (`GET /api/v1/admin/fleets`).
