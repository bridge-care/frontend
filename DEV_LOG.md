# Log Pengembangan Frontend (DEV_LOG)

## 2026-12-19 - Migrasi Bun, Token Desain, Klien API Tahan Evolusi, dan Router Tujuh Peran

- Migrasi package manager dan eksekusi skrip ke Bun melalui `bun.lock`, serta penghapusan `package-lock.json`.
- Pembaruan paket React 19, Vite, Vitest, TypeScript, Tailwind CSS v4, TanStack Query v5, React Router DOM v7, Zustand v5, Lucide React, dan Playwright tanpa kerentanan pada pemeriksaan `bun audit`.
- Penggantian tautan CDN Google Fonts pada `index.html` dengan bundel font lokal `@fontsource-variable/inter`.
- Penambahan token warna semantik Tailwind v4 (`danger`, `warning`, `success`, `info`, `surface-border-strong`, `radius-card`) beserta primitif formulir `Select`, `Textarea`, `DatePicker`, `ErrorState`, pengurutan dan paginasi kursor pada `DataTable`, ekstraksi hook unggah berkas `useFileUpload`, dan kelengkapan 19 status siklus hidup pada `StatusBadge`.
- Perombakan klien API berbasis memori dengan single-flight silent refresh ke `POST /api/v1/auth/refresh`, parsing amplop galat `ApiError`, header W3C `traceparent` dan `X-Request-ID`, dukungan `Idempotency-Key`, penanganan `Retry-After` pada status 429 dan percobaan ulang terbatas untuk 503/504, serta skrip validasi tipe OpenAPI dari `OPENAPI_SPEC_SOURCE`.
- Pemecahan kerangka aplikasi menjadi `router.tsx`, `AppShell`, `MobileNavDrawer`, `ErrorBoundary`, `ProtectedRoute`, `RoleGuard` tujuh peran (`PATIENT`, `DOCTOR`, `NURSE`, `PHYSIOTHERAPIST`, `AMBULANCE_DRIVER`, `DISPATCHER`, `ADMIN`), dan halaman beranda `DashboardPage` berbasis data API nyata tanpa data tiruan statis.
