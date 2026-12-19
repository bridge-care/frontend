# Masalah Diketahui & Catatan Frontend (Known Issues)

## ISSUE-F01: Memory Leak pada Lifecycle Peta Leaflet.js
- **Status:** Terbuka (dijadwalkan pada implementasi modul ambulans Leaflet)
- **Deskripsi:** Pergantian rute pada React Router dapat menyebabkan kontainer DOM peta Leaflet tertinggal di memori jika pembersihan tidak dipanggil.
- **Solusi:** Hook atau komponen peta wajib memanggil `map.remove()` pada pembersihan `useEffect`.

## ISSUE-F02: Reconnect Loop saat Penutupan Sesi Telekonsultasi Normal
- **Status:** Selesai
- **Deskripsi:** Algoritma auto-reconnect WebSocket dapat memicu loop permintaan tiket jika tidak membedakan penutupan normal kode `1000` dari gangguan jaringan.
- **Penyelesaian:** Hook WebSocket telekonsultasi menghentikan sambungan ulang saat menerima kode `1000` atau sinyal terminasi, memicu peralihan langsung ke ringkasan konsultasi, dan membatasi sambungan ulang berjeda eksponensial khusus untuk putus jaringan abnormal.

## ISSUE-F04: Simulator Webhook Midtrans Terisolasi pada Mode Pengembangan
- **Status:** Aktif sesuai rancangan
- **Deskripsi:** Endpoint callback Midtrans pada backend mewajibkan verifikasi tanda tangan hash SHA-512 memakai `MIDTRANS_SERVER_KEY` sisi server.
- **Penyelesaian:** Kunci rahasia gateway tidak pernah disisipkan ke variabel publik frontend. Simulator lokal pada modal pembayaran hanya aktif saat `import.meta.env.DEV` melalui middleware pengembangan lokal Vite dan disingkirkan dari bundel produksi.
