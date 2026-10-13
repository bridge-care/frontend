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

## ADR-F03: Resolusi Peer Dependency React 19 via Overrides NPM
- **Status:** Diterima
- **Konteks:** Ekosistem pustaka geospasial `react-leaflet` mengunci peer dependency pada `react@^18.0.0` sehingga instalasi default gagal pada React 19.
- **Keputusan:** Mendefinisikan blok `overrides` pada manifest `package.json` untuk mengikat dependensi `react-leaflet` ke instance React 19 lokal.
- **Konsekuensi:** Pustaka berjalan tanpa benturan resolusi paket NPM.

## ADR-F04: Konfigurasi HMR Client Port untuk Reverse Proxy Caddy
- **Status:** Diterima
- **Konteks:** Vite dev server di dalam kontainer Docker berjalan di port 5173 sementara akses pengguna melewati reverse proxy Caddy di port 80.
- **Keputusan:** Menetapkan opsi `hmr: { clientPort: 80 }` pada `vite.config.ts`.
- **Konsekuensi:** Browser menyambungkan WebSocket HMR langsung ke port 80 proxy tanpa kegagalan koneksi lintas port.

## ADR-F05: Adopsi Tailwind CSS v4 CSS-First
- **Status:** Diterima
- **Konteks:** Mengeliminasi rantai prosesor PostCSS dan berkas konfigurasi ganda (`tailwind.config.ts`, `postcss.config.js`).
- **Keputusan:** Migrasi ke Tailwind CSS v4 dengan plugin `@tailwindcss/vite` dan deklarasi token visual langsung pada blok `@theme` di `src/index.css`.
- **Konsekuensi:** Kompilasi bundle lebih cepat dan dependensi `postcss`/`autoprefixer` berhasil dipangkas.

## ADR-F06: Adopsi ESLint v9 Flat Config dan Prettier Independen
- **Status:** Diterima
- **Konteks:** Menjaga konsistensi gaya kode, mendeteksi potensi kesalahan sintaksis, serta memisahkan tanggung jawab antara analisis kualitas kode dan pemformatan visual.
- **Keputusan:** Mengonfigurasi ESLint v9 Flat Config (`eslint.config.js`) dengan konfigurasi `eslint-config-prettier` untuk menonaktifkan aturan pemformatan yang bertabrakan. Prettier dikonfigurasi secara mandiri dengan proteksi berkas markdown (`*.md`) pada `.prettierignore`.
- **Konsekuensi:** Analisis kode bebas konflik gaya penulisan, struktur markdown terlindungi dari perusakan format otomatis, dan pemformatan dieksekusi sebelum pengajuan commit.

