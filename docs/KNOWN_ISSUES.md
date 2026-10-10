# Masalah Diketahui & Catatan Frontend (Known Issues)

## ISSUE-F01: Memory Leak pada Lifecycle Peta Leaflet.js
- **Deskripsi:** Pergantian route pada React Router dapat menyebabkan kontainer DOM peta Leaflet tertinggal di memori jika metode pembersihan tidak dipanggil.
- **Solusi:** Hook atau komponen peta wajib memanggil `map.remove()` pada callback unmount `useEffect`.

## ISSUE-F02: Perilaku Reconnect Loop saat Penutupan Sesi Normal
- **Deskripsi:** Algoritma auto-reconnect WebSocket dapat memicu loop permintaan tiket jika tidak membedakan kode penutupan normal (1000) dari gangguan jaringan.
- **Solusi:** Logika klien WebSocket dilarang melakukan reconnect jika event penutupan membawa kode `1000` (batas waktu 30 menit tercapai).
