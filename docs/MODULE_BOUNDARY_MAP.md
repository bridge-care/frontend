# Peta Batas Modul Frontend (Module Boundary Map)

## Repositori: bridge-care/frontend

Dokumen ini mendefinisikan isolasi fitur dan batas modul di bawah arsitektur direktori `src/`.

### 1. Struktur Direktori Fitur
Setiap fitur diisolasi di bawah `src/features/<feature-name>/`:

```text
src/features/
├── auth/
│   ├── components/
│   ├── hooks/
│   └── services/
├── booking/
│   ├── components/
│   ├── hooks/
│   └── services/
├── consultation/
│   ├── components/
│   ├── hooks/
│   └── services/
├── ambulance/
│   ├── components/
│   ├── hooks/
│   └── services/
└── dashboard/
    ├── components/
    └── hooks/
```

### 2. Aturan Batas Dependensi Antar-Modul
1. Modul fitur dilarang mengimpor komponen privat milik modul fitur lain secara langsung.
2. Komponen bersama yang digunakan lintas fitur wajib ditempatkan di `src/components/ui/` (`Button`, `Input`, `Modal`, `DataTable`, `StatusBadge`).
3. Klien HTTP (`apiClient`) dan konfigurasi WebSocket diisolasi di `src/lib/`.
4. Seluruh tipe data entitas bersama didefinisikan di `src/types/`.
