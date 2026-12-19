# ADR-003: Resolusi Peer Dependency React 19 via Overrides NPM

**Tanggal:** 2026-10-14  
**Status:** Digantikan oleh adr-008-migrasi-bun-dan-klien-tahan-evolusi.md

## Konteks

Pada saat inisiasi aplikasi frontend berbasis React 19, ekosistem pustaka peta `react-leaflet` masih mengunci rentang peer dependency pada React 18 sehingga proses instalasi paket bawaan NPM gagal akibat konflik resolusi versi.

## Alternatif

1. Menurunkan versi aplikasi ke React 18: menghilangkan fitur React 19 yang dibutuhkan pada fondasi proyek.
2. Mewajibkan flag `--legacy-peer-deps` pada setiap perintah instalasi NPM: mengabaikan seluruh pemeriksaan peer dependency secara global dan berisiko menyembunyikan ketidakcocokan paket lain.
3. Mendeklarasikan blok `overrides` pada `package.json` khusus untuk dependensi `react-leaflet` (terpilih).

## Keputusan

Menetapkan blok `overrides` pada `package.json` untuk mengikat resolusi `react` dan `react-dom` milik `react-leaflet` langsung ke instance `$react` dan `$react-dom` proyek lokal.

## Konsekuensi

Instalasi dependensi via `npm install` berjalan normal di lingkungan React 19 tanpa perlu mematikan pemeriksaan peer dependency secara menyeluruh. Sebagai konsekuensi, perilaku komponen peta setelah pembaruan versi pustaka tetap perlu dipastikan kompatibel secara fungsional terhadap React 19.

## Status Implementasi

Blok `overrides` tetap dipertahankan pada `package.json` baris 53-58 sebagai pengaman resolusi paket, sementara versi dependensi di `package.json` baris 24 sudah memakai `react-leaflet` `^5.0.0` yang mendukung React 19.
