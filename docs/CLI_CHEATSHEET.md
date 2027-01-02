# Panduan Perintah Baris Perintah (CLI Cheatsheet) Frontend

Dokumen ini memuat kumpulan perintah operasional yang digunakan untuk pengembangan antarmuka React 19 SPA pada repositori frontend Bridge Care memakai Bun.

---

## 1. Menjalankan Aplikasi di Lingkungan Lokal

### A. Menjalankan Server Pengembangan (Vite HMR)

Jalankan Vite di host hanya jika backend berjalan di Docker Compose. Compose mengizinkan origin bawaan `http://127.0.0.1:28481`. Vite meneruskan `/api`, `/ws`, dan `/swagger` ke `VITE_PROXY_TARGET` (bawaan `http://127.0.0.1:28488`). Kontainer frontend di Compose memakai `http://caddy:80`.

Jika memakai kind, buka langsung URL yang dicetak `kind-up`. WebSocket di kind menolak origin Vite di host.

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

Siapkan akun dan data uji dengan [panduan data awal di workspace](https://github.com/bridge-care/workspace/blob/main/docs/CLI_CHEATSHEET.md#data-awal-di-docker-compose). Saat diminta, masukkan kata sandi `USER_DEFAULT_PASSWORD` yang dipakai saat seed identity. Seed ulang tidak mengganti kata sandi akun lama.

Playwright perlu `MIDTRANS_SERVER_KEY` yang sama dengan `.env` workspace. Gunakan nama itu tanpa awalan `VITE_`. Jalankan perintah berikut di Bash dari direktori `frontend/`. Bun membaca `../.env` (atau berkas yang ditunjuk `PLAYWRIGHT_ENV_FILE`), sehingga nilai kunci dan kata sandi tidak masuk riwayat shell.

Untuk menguji melalui Caddy, isi `PLAYWRIGHT_BASE_URL` dan `VITE_PROXY_TARGET` dengan URL Caddy. Tanpa pengaturan itu, Playwright membuka Vite di `http://127.0.0.1:28481` dan helper E2E mengirim permintaan API langsung ke `http://127.0.0.1:28488`.

```bash
(
  IFS= read -rsp 'Kata sandi akun uji: ' PLAYWRIGHT_USER_PASSWORD || exit 1
  printf '\n'
  export PLAYWRIGHT_USER_PASSWORD
  env -u MIDTRANS_SERVER_KEY bun --env-file="${PLAYWRIGHT_ENV_FILE:-../.env}" run test:e2e
)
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
