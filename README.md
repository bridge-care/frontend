# Bridge Care Frontend

Antarmuka web Single Page Application (SPA) Bridge Care untuk layanan home care paramedis, telekonsultasi dokter, pengiriman unit ambulans darurat, pembayaran Midtrans, serta konsol operasional administrasi.

## Arsitektur Singkat

- **Kerangka UI:** React 19 dengan TypeScript Strict Mode dan Vite.
- **Routing & Peran:** React Router DOM v7 dengan pembatasan rute untuk 7 peran (`PATIENT`, `DOCTOR`, `NURSE`, `PHYSIOTHERAPIST`, `AMBULANCE_DRIVER`, `DISPATCHER`, `ADMIN`).
- **Pengelolaan Data:** TanStack Query v5 untuk server state dan Zustand v5 di memori untuk sesi login, antarmuka global, dan status panggilan aktif.
- **Keamanan Sesi & Klien HTTP:** Token akses disimpan di memori aplikasi dengan silent refresh melalui cookie HTTP-only (`/api/v1/auth/refresh`), dilengkapi header `X-Request-ID`, `traceparent`, dan `Idempotency-Key`.
- **Styling & Tipografi:** Tailwind CSS v4 dengan skala token desain semantik dan font lokal `@fontsource-variable/inter`.

## Prasyarat

- Bun `1.4.0` atau lebih baru.
- Tujuh layanan backend Bridge Care berjalan di belakang Caddy (bawaan `http://127.0.0.1:28488`). Jalankan Docker Compose atau kind dari [repositori workspace](https://github.com/bridge-care/workspace).

## Modul Aplikasi Aktif

1. **Autentikasi & Profil Medis (`features/auth`):** Masuk/keluar sesi memori, registrasi pasien dan nakes dua tahap (STR/SIP), pembaruan profil.
2. **Home Care (`features/booking`):** Katalog layanan, direktori nakes berfilter, pemilihan slot 60/120 menit, konsol kunjungan dan tanda vital.
3. **Pembayaran (`features/payment`):** Integrasi Midtrans `snap.js` dengan fallback `redirect_url`, polling status, dan riwayat tagihan lintas layanan.
4. **Telekonsultasi (`features/consultation`):** Ruang video WebRTC, obrolan WebSocket bertiket 30 detik, jadwal hybrid dokter, dan resep elektronik.
5. **Logistik Ambulans (`features/ambulance`):** Peta Leaflet poligon DKI Jakarta, pelacakan langsung, radar dispatcher, dan konsol pengemudi GPS.
6. **Administrasi (`features/admin`):** Metrik operasional, log audit kursor, verifikasi STR/SIP, manajemen katalog dan armada, serta ledger dan refund manual.

## Instalasi & Menjalankan Lokal

1. Salin berkas contoh variabel lingkungan dan sesuaikan nilai yang dibutuhkan:

```bash
cp .env.example .env
```

2. Pasang dependensi proyek secara deterministik:

```bash
bun install --frozen-lockfile
```

3. Jika backend berjalan di Docker Compose, jalankan Vite di host dan buka `http://127.0.0.1:28481`. Compose mengizinkan origin itu; Vite meneruskan `/api`, `/ws`, dan `/swagger` ke `VITE_PROXY_TARGET`:

```bash
bun run dev
```

Jika memakai kind, buka langsung URL yang dicetak `kind-up`. WebSocket di kind menolak origin Vite di host. Kontainer frontend di Compose memakai `VITE_PROXY_TARGET=http://caddy:80`.

## Perintah Pengujian, Validasi & Build

Pengujian unit dan komponen mengunci ambang cakupan V8 minimal `80%` untuk lines, statements, dan functions serta `75%` untuk branches.

E2E memerlukan akun hasil seed dan `MIDTRANS_SERVER_KEY` yang sama dengan `.env` workspace, tanpa awalan `VITE_`. Ikuti [panduan Playwright](docs/CLI_CHEATSHEET.md#c-menjalankan-pengujian-antarmuka-end-to-end-playwright) untuk menjalankan tes tanpa memasukkan rahasia ke riwayat shell.

```bash
bun run lint
bun run format:check
bun run api:types:check
bun run test:coverage
bun run build
```

## Repositori Terkait & Kontrak API

- Spesifikasi kontrak layanan: `openapi.yaml` pada repositori backend [bridge-care/backend](https://github.com/bridge-care/backend).
- Orkestrasi kontainer dan layanan penunjang: [bridge-care/workspace](https://github.com/bridge-care/workspace).
