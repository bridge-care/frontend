# ADR-008: Migrasi Bun, Aset Font Lokal, dan Klien HTTP Tahan Evolusi

**Tanggal:** 2026-12-19  
**Status:** Diterima

## Konteks

Fondasi awal frontend masih mengandalkan `package-lock.json` NPM, image Docker Node.js, tautan CDN eksternal Google Fonts pada `index.html`, blok `overrides` pada `package.json` untuk resolusi peer `react-leaflet` (`adr-003`), serta klien HTTP sederhana yang membaca `access_token` dari `localStorage` tanpa rotasi sesi otomatis maupun header korelasi dan idempotensi. Pola tersebut rentan terhadap serangan XSS pada token sesi, memperlambat instalasi dependensi, bergantung pada jaringan luar untuk tipografi, dan menyulitkan penelusuran galat lintas layanan.

## Alternatif

1. Mempertahankan NPM dan `package-lock.json` dengan penambahan skrip pembungkus manual: menjaga kompatibilitas bawaan Node, namun instalasi lebih lambat dan tetap terpisah dari runtime Bun yang sudah tersedia di host.
2. Menyimpan token autentikasi pada `sessionStorage` dengan refresh manual di tiap komponen: mengurangi persistensi lintas tab, tetapi tetap rentan dibaca skrip peramban serta menimbulkan duplikasi penanganan HTTP 401.
3. Bermigrasi penuh ke Bun (`bun.lock`), membundel `@fontsource-variable/inter` secara lokal, melepas `overrides` lama setelah `react-leaflet` v5 mendukung React 19 secara langsung, dan membangun `apiClient` berbasis memori Zustand dengan single-flight silent refresh serta header evolusi (terpilih).

## Keputusan

1. Mengganti `package-lock.json` dengan `bun.lock`, memigrasi seluruh skrip `package.json` serta `Dockerfile` ke `oven/bun:1-alpine`, dan menyertakan `@fontsource-variable/inter` langsung pada bundle aplikasi tanpa tautan CDN eksternal.
2. Melepas blok `overrides` pada `package.json` karena `react-leaflet` `^5.0.0` mendeklarasikan dukungan React 19 secara langsung, sekaligus menandai `adr-003` digantikan oleh dokumen ini.
3. Memindahkan penyimpanan `access_token` sepenuhnya ke memori aplikasi Zustand (tanpa `localStorage`) serta menjalankan single-flight silent refresh melalui cookie HTTP-only `POST /api/v1/auth/refresh` saat boot dan saat respons HTTP 401.
4. Menambahkan pembangkitan `X-Request-ID`, W3C `traceparent`, dukungan `Idempotency-Key` pada mutasi kritis, penanganan terkendali untuk HTTP `429` (`Retry-After`) dan `503`/`504`, serta pembangkitan tipe TypeScript dari kontrak OpenAPI via `openapi-typescript`.

## Konsekuensi

Instalasi dependensi dan validasi berjalan seragam lewat Bun, token sesi terhindar dari penyimpanan web peramban, dan aplikasi tidak bergantung pada CDN font luar maupun rute `/swagger/*` saat produksi. Konsekuensinya, proses boot aplikasi menunggu verifikasi silent refresh sekali di awal, dan `vitest` tetap berjalan pada versi `4.x` dengan `jsdom` `29.x` agar selaras dengan mesin Node 20 dan Bun 1.4.

## Status Implementasi

Diterapkan pada `package.json`, `bun.lock`, `Dockerfile`, `index.html`, `src/main.tsx`, `src/stores/authStore.ts`, `src/lib/apiClient.ts`, `src/lib/correlation.ts`, `src/lib/idempotency.ts`, dan `scripts/generate-openapi-types.mjs`, serta menandai `adr-003` berstatus digantikan oleh dokumen ini.
