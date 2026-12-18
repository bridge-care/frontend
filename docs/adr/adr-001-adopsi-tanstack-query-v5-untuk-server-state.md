# ADR-001: Adopsi TanStack Query v5 untuk Server State

**Tanggal:** 2026-10-10  
**Status:** Diterima

## Konteks

Aplikasi antarmuka Bridge Care membutuhkan pengelolaan caching data server, pencegahan race condition saat permintaan jaringan tumpang tindih, dan mekanisme invalidasi data terstruktur untuk seluruh interaksi REST API tanpa menumpuk logika sinkronisasi manual di dalam komponen UI.

## Alternatif

1. Pemanggilan `fetch` atau `apiClient` manual dengan `useState` dan `useEffect` di tiap komponen: menambah duplikasi pengelolaan status loading, galat, serta cache lintas halaman.
2. Menyatukan data server ke dalam global store klien seperti Zustand: memaksa tim menulis ulang logika staleness, retry, dan pembatalan kueri secara manual.
3. Menggunakan `@tanstack/react-query` v5 khusus untuk server state dan menjaga Zustand eksklusif untuk client state (terpilih).

## Keputusan

Mengadopsi `@tanstack/react-query` v5 sebagai pengelola server state di seluruh aplikasi dengan konfigurasi `QueryClient` terpusat (`staleTime` 5 menit, `gcTime` 30 menit, `retry: 2`, dan `refetchOnWindowFocus: false`), sehingga komunikasi REST API tidak lagi dikelola lewat cache manual pada komponen presentasional.

## Konsekuensi

Komponen antarmuka memperoleh sinkronisasi ulang data, deduplikasi permintaan, serta pengisian ulang cache secara konsisten setelah mutasi. Sebagai konsekuensi, pengembang perlu memisahkan batas tanggung jawab antara server state di TanStack Query dan client state UI di Zustand, serta menyiapkan wrapper hook khusus apabila ingin menyeragamkan kunci kueri di kemudian hari.

## Status Implementasi

Paket `@tanstack/react-query` `^5.66.0` terpasang pada `package.json`, `queryClient` terkonfigurasi di `src/lib/queryClient.ts`, dan `QueryClientProvider` aktif membungkus aplikasi pada `src/main.tsx`. Catatan kondisi kode saat ini: komponen fitur (`src/features/booking/ServiceCatalogPage.tsx`, `src/features/booking/ProviderDirectory.tsx`, `src/features/payment/BillingHistoryPage.tsx`, `src/features/consultation/ConsultationRoom.tsx`, dan `src/features/consultation/MedicalPrescriptionForm.tsx`) memanggil `useQuery` dan `useMutation` langsung dengan `apiClient`, belum seluruhnya dibungkus ke dalam hook kustom terpisah.
