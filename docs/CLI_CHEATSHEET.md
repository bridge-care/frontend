# Panduan Perintah Baris Perintah (CLI Cheatsheet) Frontend

Dokumen ini memuat kumpulan perintah operasional yang digunakan untuk pengembangan antarmuka React 19 SPA pada repositori frontend Bridge Care.

---

## 1. Menjalankan Aplikasi di Lingkungan Lokal

### A. Menjalankan Server Pengembangan (Vite HMR)
```bash
npm run dev
```

### B. Pratinjau Hasil Kompilasi Produksi Secara Lokal
```bash
npm run preview
```

---

## 2. Pengujian dan Validasi Kode

### A. Menjalankan Seluruh Unit Test (Vitest)
```bash
npm run test
```

### B. Menjalankan Pengujian Disertai Analisis Cakupan Kode
```bash
npm run test:coverage
```

### C. Menjalankan Pengujian Alur Antarmuka End-to-End (Playwright)
```bash
npx playwright test
```

---

## 3. Analisis Kualitas Kode & Pemformatan (Linting & Formatting)

### A. Menjalankan Analisis Statis Linter (ESLint v9 Flat Config)
```bash
npm run lint
```

### B. Perbaikan Kesalahan Linter Otomatis
```bash
npm run lint:fix
```

### C. Memeriksa Kepatuhan Format Kode (Prettier Check)
```bash
npm run format:check
```

### D. Menjalankan Pemformatan Kode Otomatis (Prettier Write)
```bash
npm run format
```

---

## 4. Kompilasi dan Build Bundle Produksi

### A. Validasi Tipe Data TypeScript dan Kompilasi Vite
```bash
npm run build
```

---

## 5. Manajemen Dependensi Modul Frontend

### A. Memasang Seluruh Dependensi Proyek
```bash
npm install
```

### B. Memasang Dependensi Runtime Baru
```bash
npm install <nama-paket>
```

### C. Memasang Dependensi Khusus Pengembangan (DevDependencies)
```bash
npm install -D <nama-paket>
```
