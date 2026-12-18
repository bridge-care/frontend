# ADR-006: Adopsi ESLint v9 Flat Config dan Prettier Independen

**Tanggal:** 2026-10-14  
**Status:** Diterima

## Konteks

Proyek TypeScript React membutuhkan penegakan standar kualitas kode statis sekaligus pemformatan sintaksis yang konsisten. Menjalankan aturan gaya penulisan di ESLint secara bersamaan dengan Prettier berisiko memicu aturan yang saling bertentangan, sementara pemformatan otomatis terhadap berkas Markdown dapat merusak tata letak dokumentasi.

## Alternatif

1. Mengandalkan aturan gaya di ESLint tanpa Prettier: menimbulkan perbedaan format antar editor pengembang dan menambah beban pemeliharaan aturan gaya.
2. Menjalankan Prettier melalui plugin `eslint-plugin-prettier` pada seluruh berkas tanpa pengecualian Markdown: memperlambat linter dan berpotensi mengubah struktur tabel atau daftar di dokumen Markdown.
3. Memisahkan ESLint v9 Flat Config untuk analisis kode dari Prettier mandiri untuk pemformatan berkas kode saja (terpilih).

## Keputusan

Mengonfigurasi ESLint v9 Flat Config pada `eslint.config.js` disertai `eslint-config-prettier` guna menonaktifkan aturan pemformatan yang bertabrakan dengan Prettier. Prettier dijalankan secara terpisah untuk pemformatan berkas kode menjelang pengajuan commit dan wajib mengabaikan berkas `*.md` melalui `.prettierignore`.

## Konsekuensi

Analisis kualitas TypeScript dan React Hooks berjalan bebas konflik gaya penulisan, sedangkan struktur dokumen Markdown terlindungi dari pemformatan ulang otomatis. Sebagai konsekuensi, pengembang wajib menjalankan pemeriksaan linter dan pemformatan sebagai dua perintah terpisah sebelum commit.

## Status Implementasi

Terimplementasi pada `eslint.config.js`, `.prettierrc`, `.prettierignore` (memuat entri `*.md` pada baris 4), serta skrip `lint`, `lint:fix`, `format`, dan `format:check` di dalam `package.json`.
