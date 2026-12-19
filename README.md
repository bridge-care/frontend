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
- Layanan backend Bridge Care berjalan secara lokal (bawaan `http://127.0.0.1:28480`) atau melalui kontainer Docker Compose.

## Instalasi & Menjalankan Lokal

1. Salin berkas contoh variabel lingkungan dan sesuaikan nilai yang dibutuhkan:

```bash
cp .env.example .env
```

2. Pasang dependensi proyek secara deterministik:

```bash
bun install --frozen-lockfile
```

3. Jalankan server pengembangan lokal (bawaan pada `http://127.0.0.1:28481` dengan penerusan proxy `/api`, `/ws`, dan `/uploads` ke `VITE_PROXY_TARGET`):

```bash
bun run dev
```

## Perintah Pengujian, Validasi & Build

```bash
bun run lint
bun run format:check
bun run api:types:check
bun run test:coverage
bun run build
bunx playwright test
```

## Repositori Terkait & Kontrak API

- Spesifikasi kontrak layanan: `openapi.yaml` pada repositori backend [bridge-care/backend](https://github.com/bridge-care/backend).
- Orkestrasi kontainer dan layanan penunjang: [bridge-care/workspace](https://github.com/bridge-care/workspace).

## Lisensi

Hak cipta dilindungi oleh Bridge Care Engineering (Proprietary).
