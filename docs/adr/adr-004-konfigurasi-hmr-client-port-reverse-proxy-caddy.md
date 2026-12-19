# ADR-004: Konfigurasi HMR Client Port untuk Reverse Proxy Caddy

**Tanggal:** 2026-10-14  
**Status:** Digantikan oleh adr-007-alokasi-port-non-generik-dev-dan-hmr-caddy.md

## Konteks

Di lingkungan pengembangan berbasis kontainer Docker, Vite dev server mendengarkan port internal `5173`, sedangkan peramban pengguna mengakses aplikasi frontend melalui reverse proxy Caddy pada port `80`. Tanpa penyesuaian port klien HMR, skrip Vite di peramban mencoba membuka koneksi WebSocket HMR langsung ke port `5173` yang tidak diekspos ke luar jaringan proxy sehingga pemuatan ulang modul gagal.

## Alternatif

1. Mengekspos port `5173` kontainer frontend langsung ke host di luar reverse proxy Caddy: memecah jalur akses tunggal dan memicu masalah lintas origin pada pemanggilan API maupun socket.
2. Menyetel opsi `server.hmr.clientPort` pada `vite.config.ts` mengarah ke port `80` milik Caddy (terpilih).

## Keputusan

Mengonfigurasi `server.hmr.clientPort: 80` bersama `host: '0.0.0.0'`, `port: 5173`, `strictPort: true`, dan `watch.usePolling: true` di dalam `vite.config.ts`.

## Konsekuensi

Peramban menyambungkan koneksi WebSocket HMR melalui reverse proxy Caddy di port `80` tanpa melewati batas jaringan lintas port. Sebagai konsekuensi, pengembangan lokal selalu mengasumsikan reverse proxy melayani lalu lintas frontend melalui port `80`.

## Status Implementasi

Terimplementasi pada `vite.config.ts` baris 13-23 dengan nilai `hmr.clientPort: 80`, selaras dengan pemetaan port `80:80` layanan Caddy pada orkestrasi root.
