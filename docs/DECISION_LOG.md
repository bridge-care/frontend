# Log Keputusan Arsitektur Frontend (ADR)

## ADR-F01: Adopsi TanStack Query v5 untuk Server State
- **Status:** Diterima
- **Konteks:** Menghindari kerumitan manual caching, race conditions, dan invalidasi data antarmuka REST API.
- **Keputusan:** Seluruh komunikasi REST API dibungkus melalui kueri kustom TanStack Query v5 dengan isolasi cache time terukur.
- **Konsekuensi:** Komponen UI tidak melakukan `fetch` langsung, melainkan menggunakan hook kustom.

## ADR-F02: Penanganan Koneksi WebSocket via Single-Use Ticket
- **Status:** Diterima
- **Konteks:** Mencegah kebocoran token JWT pada parameter URL koneksi WebSocket browser.
- **Keputusan:** Implementasi alur pertukaran tiket berumur pendek (30 detik) melalui REST endpoint sebelum inisiasi socket dilakukan.
- **Konsekuensi:** Frontend mengeksekusi dua alur jaringan sebelum koneksi real-time terbentuk.
