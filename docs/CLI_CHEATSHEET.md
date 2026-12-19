# Panduan Perintah Baris Perintah (CLI Cheatsheet) Frontend

Dokumen ini memuat kumpulan perintah operasional yang digunakan untuk pengembangan antarmuka React 19 SPA pada repositori frontend Bridge Care memakai Bun.

---

## 1. Menjalankan Aplikasi di Lingkungan Lokal

### A. Menjalankan Server Pengembangan (Vite HMR)
Server pengembangan lokal membaca `VITE_DEV_HOST` dan `VITE_DEV_PORT` (bawaan `http://127.0.0.1:28481`) dengan penerusan proxy `/api`, `/ws`, `/uploads`, dan `/swagger` (khusus dev) menuju `VITE_PROXY_TARGET` (bawaan `http://127.0.0.1:28480`):
```bash
bun run dev
```

### B. Pratinjau Hasil Kompilasi Produksi Secara Lokal
```bash
bun run preview
```

---

## 2. Pengujian, Kontrak OpenAPI, dan Validasi Kode

### A. Menjalankan Seluruh Unit Test (Vitest)
```bash
bun run test
```

### B. Menjalankan Pengujian Disertai Analisis Cakupan Kode
Ambang batas cakupan V8 terkunci pada `lines: 80`, `statements: 80`, `functions: 80`, dan `branches: 75`:
```bash
bun run test:coverage
```

### C. Menjalankan Pengujian Antarmuka End-to-End (Playwright)
Pastikan layanan backend lokal aktif pada `VITE_PROXY_TARGET` (bawaan `http://127.0.0.1:28480`). Playwright memakai `PLAYWRIGHT_BASE_URL` (bawaan dari `VITE_DEV_HOST` dan `VITE_DEV_PORT`, yaitu `http://127.0.0.1:28481`):
```bash
bun run test:e2e
```

### D. Pembangkitan & Pemeriksaan Tipe OpenAPI
```bash
bun run api:types
bun run api:types:check
```

---

## 3. Analisis Kualitas Kode & Pemformatan

### A. Menjalankan Linter (ESLint v9 Flat Config)
```bash
bun run lint
```

### B. Perbaikan Kesalahan Linter Otomatis
```bash
bun run lint:fix
```

### C. Memeriksa Kepatuhan Format Kode (Prettier Check)
```bash
bun run format:check
```

### D. Menjalankan Pemformatan Kode Otomatis (Prettier Write)
```bash
bun run format
```

---

## 4. Kompilasi Bundle Produksi

```bash
bun run build
```

---

## 5. Manajemen Dependensi & Audit

### A. Memasang Dependensi Sesuai Lockfile
```bash
bun install --frozen-lockfile
```

### B. Memeriksa Kerentanan Dependensi
```bash
bun audit
```

### C. Memasang Dependensi Runtime atau Pengembangan Baru
```bash
bun add <nama-paket>
bun add -d <nama-paket>
```
