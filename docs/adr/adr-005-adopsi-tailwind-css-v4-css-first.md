# ADR-005: Adopsi Tailwind CSS v4 CSS-First

**Tanggal:** 2026-10-14  
**Status:** Diterima

## Konteks

Konfigurasi Tailwind CSS versi sebelumnya memerlukan rantai prosesor PostCSS serta dua berkas konfigurasi terpisah (`tailwind.config.ts` dan `postcss.config.js`), sehingga menambah dependensi build dan memisahkan deklarasi token desain dari berkas CSS utama.

## Alternatif

1. Tetap bertahan pada Tailwind CSS v3 dengan `postcss.config.js` dan `tailwind.config.ts`: memelihara dependensi tambahan dan pemisahan konfigurasi token di JavaScript.
2. Bermigrasi ke Tailwind CSS v4 dengan integrasi plugin Vite langsung dan deklarasi token berbasis CSS (terpilih).

## Keputusan

Mengadopsi Tailwind CSS v4 menggunakan plugin `@tailwindcss/vite` pada `vite.config.ts` serta mendeklarasikan seluruh token desain sistem langsung di dalam blok `@theme` pada `src/index.css`, sekaligus meniadakan berkas `tailwind.config.ts` dan `postcss.config.js`.

## Konsekuensi

Kompilasi CSS terintegrasi langsung di pipeline Vite dengan dependensi build yang lebih ringkas serta token warna, font, dan radius dapat dibaca dari satu berkas CSS. Sebagai konsekuensi, seluruh penyesuaian tema baru wajib mengikuti sintaks CSS-first Tailwind v4 di `src/index.css`.

## Status Implementasi

Terimplementasi penuh pada `package.json` (`tailwindcss` `^4.0.0` dan `@tailwindcss/vite` `^4.0.0`), `vite.config.ts` (plugin `tailwindcss()`), serta `src/index.css` (`@import 'tailwindcss'` dan blok `@theme`); berkas `tailwind.config.ts` dan `postcss.config.js` tidak digunakan lagi.
