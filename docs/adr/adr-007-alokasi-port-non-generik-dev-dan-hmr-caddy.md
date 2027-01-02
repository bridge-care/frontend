# ADR-007: Alokasi Port Non-Generik Server Pengembangan dan Proxy HMR

**Tanggal:** 2026-12-19  
**Status:** Diterima. Target proxy pada keputusan di bawah bersifat historis; target sekarang adalah `http://127.0.0.1:28488` di host dan `http://caddy:80` di Compose.

## Konteks

`adr-004` mengikat server pengembangan Vite ke port `5173`, `server.hmr.clientPort: 80`, dan mengarahkan klien API bawaan ke `http://localhost/api`. Konfigurasi tersebut memicu bentrok dengan port generik host saat pengembangan mode hybrid serta memutus koneksi WebSocket Hot Module Replacement maupun pemanggilan API ketika reverse proxy Caddy dipindahkan ke `127.0.0.1:28488` atau ketika antarmuka dijalankan langsung di host pada `127.0.0.1:28481`.

## Alternatif

1. Mempertahankan `port: 5173` serta `hmr.clientPort: 80` dan meminta setiap pengembang mengubah konfigurasi manual sesuai lingkungan: membebani lingkungan lokal dengan risiko penyimpangan antarpengembang dan memutus koneksi mode hybrid host.
2. Mengganti seluruh port secara statis hanya ke `28488`: memutus mode kontainer Compose saat reverse proxy Caddy meneruskan permintaan ke `frontend:5173` di jaringan internal Docker.
3. Membaca `VITE_DEV_HOST`, `VITE_DEV_PORT`, `VITE_HMR_CLIENT_PORT`, dan `VITE_PROXY_TARGET` secara dinamis dengan penerusan proxy `/api`, `/ws`, serta `/uploads` di Vite, serta menetapkan fallback relatif `'/api'` (terpilih).

## Keputusan

Menggantikan `adr-004-konfigurasi-hmr-client-port-reverse-proxy-caddy.md` dengan ketentuan berikut:

1. Menetapkan nilai bawaan host pada `vite.config.ts` dan `.env.example` ke `127.0.0.1:28481` (`VITE_DEV_HOST=127.0.0.1`, `VITE_DEV_PORT=28481`, `VITE_HMR_CLIENT_PORT=28481`), sambil membiarkan image `Dockerfile` dan layanan Compose menimpanya ke `0.0.0.0:5173` beserta `VITE_HMR_CLIENT_PORT=28488`.
2. Menambahkan aturan `server.proxy` pada `vite.config.ts` untuk jalur `/api`, `/ws` (dukungan WebSocket), serta `/uploads` menuju `VITE_PROXY_TARGET` (bawaan `http://127.0.0.1:28480` di host dan `http://backend:8080` di Compose).
3. Menetapkan fallback `BASE_URL` pada klien HTTP menjadi `'/api'` sehingga mode hybrid (`127.0.0.1:28481`) dan mode Compose via Caddy (`127.0.0.1:28488`) bekerja seragam tanpa kesalahan origin atau port mati.

## Konsekuensi

Pengembang dapat menjalankan server pengembangan Vite langsung di host tanpa menabrak port `5173` maupun `80`, sementara komunikasi API, unggahan berkas, serta WebSocket berjalan konsisten pada mode hybrid maupun kontainer Compose penuh. Konsekuensinya, berkas `.env` lokal lama perlu diselaraskan bila masih memuat URL lama `http://localhost/api` atau port `80`.

## Status Implementasi

Diterapkan pada `.env.example`, `Dockerfile`, `vite.config.ts`, `src/lib/apiClient.ts`, dan `docs/CLI_CHEATSHEET.md`, serta menandai `adr-004` berstatus digantikan oleh dokumen ini.
