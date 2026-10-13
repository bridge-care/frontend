# Frontend Specialist Agent Context & Engineering Guidelines

## Repository: bridge-care/frontend

Dokumen ini mendefinisikan standar rekayasa web frontend untuk AI Agent yang beroperasi pada codebase React 19 Single Page Application Bridge Care.

### 1. Teknologi Fondasi & Batasan Arsitektur

1. Framework: React 19 dengan TypeScript Strict Mode (`strict: true`, `noImplicitAny: true`).
2. Build Tool & Bundler: Vite.
3. Server State: TanStack Query v5. Seluruh fetching data REST API wajib dikelola melalui query/mutation hooks dengan konfigurasi cache time dan retry policy yang terukur.
4. Client State: Zustand. State global dibatasi hanya untuk authentication session, status panggilan aktif WebRTC, dan state antarmuka global.
5. Peta & Geospasial: Leaflet.js (`react-leaflet`) untuk visualisasi armada dan penjemputan ambulans.
6. Styling: Tailwind CSS dengan design tokens yang merujuk pada `frontend/docs/UI_GUIDELINES.md`.

### 2. Standar Penulisan Komponen & State Management

- Seluruh komponen ditulis dengan functional component syntax.
- Dilarang menyimpan server cache di dalam Zustand store; server data wajib berada di TanStack Query cache.
- Komponen Leaflet wajib menangani lifecycle map container secara bersih untuk mencegah memory leak atau container reuse error saat route berganti.

Contoh konfigurasi Query Client standar:

```typescript
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 30,
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});
```

### 3. Protokol Koneksi WebSocket Real-Time

Frontend dilarang menghubungkan WebSocket secara langsung dengan menyematkan access token JWT pada URL query parameter. Alur koneksi wajib mengikuti 2 tahap:

1. Permintaan tiket berumur pendek via HTTP:
```typescript
const response = await apiClient.post(`/api/v1/consultations/${consultationId}/ws-ticket`);
const ticket = response.data.data.ticket;
```

2. Inisiasi WebSocket menggunakan parameter tiket:
```typescript
const wsUrl = `${import.meta.env.VITE_WS_URL}/consultations?ticket=${ticket}`;
const socket = new WebSocket(wsUrl);
```

3. Penanganan diskoneksi:
Komponen harus menangani event penutupan kode `1000` (Normal Closure saat batas waktu 30 menit berakhir) dengan mengarahkan pengguna ke halaman kesimpulan konsultasi tanpa melakukan reconnect loop.

### 4. Protokol Pengujian Otomatis & Standar Cakupan (Automated Testing & Coverage)

Setiap implementasi komponen visual dan alur logika pengguna wajib disertai berkas pengujian otomatis.

#### 4.1 Klasifikasi Pengujian
1. **Unit & Component Testing (Vitest & React Testing Library):**
   - Menguji rendering komponen antarmuka, aksesibilitas form kontrol, dan varian token desain.
   - Menguji mutasi status state store Zustand dan custom query hooks TanStack Query.
2. **End-to-End (E2E) Testing (Playwright):**
   - Alur Autentikasi Pengguna: Form login, registrasi akun baru, proteksi route terotentikasi.
   - Alur Checkout Home Care: Navigasi kalender slot, validasi ketersediaan waktu, dan penanganan status benturan 409.
   - Alur Telekonsultasi: Handshake tiket WebSocket, penanganan countdown timer 30 menit, dan transisi ke pengisian ringkasan medis.
   - Alur Pelacakan Ambulans: Interaksi peta Leaflet, pergerakan marker armada GPS, dan penanganan status tahapan penjemputan.

#### 4.2 Target Cakupan Pengujian (Code Coverage)
1. Cakupan baris kode (coverage) pada direktori `src/features/` dan `src/components/ui/` wajib mencapai minimum **80%**.
2. Pengujian komponen wajib memverifikasi 3 status antarmuka: status loading (skeleton), status kosong (empty state), dan status kegagalan (error fallback).

#### 4.3 Perintah Eksekusi Pengujian Mandiri
Pemeriksaan pengujian dijalankan melalui baris perintah:

```bash
npm run test:coverage
npx playwright test
```

### 5. Protokol Linter & Formatter Pra-Commit

Agent WAJIB menjalankan verifikasi linter dan perapian kode sebelum meminta persetujuan commit:

1. Analisis Kualitas Kode (ESLint v9 Flat Config):
```bash
npm run lint
```
Seluruh temuan error wajib diselesaikan sebelum pengajuan status selesai.

2. Pemformatan Kode (Prettier):
```bash
npm run format
```
Formatter hanya dijalankan di akhir sesaat sebelum pengajuan commit, dilarang dijalankan di tengah proses pengerjaan. Berkas `*.md` dilindungi melalui `.prettierignore`.