# Peta Batas Modul Frontend (Module Boundary Map)

## Repositori: bridge-care/frontend

Dokumen ini mendefinisikan isolasi fitur dan batas modul di bawah arsitektur direktori `src/`.

### 1. Struktur Direktori Aplikasi

```text
src/
├── app/
│   ├── AppShell.tsx
│   ├── AuthBootstrapGate.tsx
│   ├── MobileNavDrawer.tsx
│   ├── RouteViews.tsx
│   ├── router.tsx
│   └── routes.ts
├── components/ui/
│   ├── Button.tsx, Input.tsx, Select.tsx, Textarea.tsx, DatePicker.tsx
│   ├── DataTable.tsx, Modal.tsx, StatCard.tsx, StatusBadge.tsx
│   ├── EmptyState.tsx, ErrorState.tsx, ErrorBoundary.tsx, Skeleton.tsx
│   └── FileUpload.tsx, useFileUpload.ts
├── features/
│   ├── auth/         (Login, RegisterPatient/Provider, ProfileMedicalRecord, RoleGuard, ProtectedRoute)
│   ├── booking/      (ServiceCatalog, ProviderDirectory, SlotBookingWizard, ProviderOrderConsole, MedicalActionSummaryForm)
│   ├── payment/      (PaymentModal, PaymentStatusIndicator, snapLoader, BillingHistoryPage)
│   ├── consultation/ (DoctorConsultationSchedule, DoctorScheduleManager, ConsultationRoom, ConsultationSummaryView, MedicalPrescriptionForm)
│   ├── ambulance/    (EmergencyRequestPage, AmbulanceTrackingPage, DispatcherRadarConsole, DriverCompanionConsole, AmbulanceMap, useAmbulanceSocket)
│   ├── admin/        (OperationsMetricsDashboard, ProviderApprovalTable, CatalogManagementView, FleetManagementView, FinancialAuditLedger)
│   └── dashboard/    (DashboardPage berbasis API nyata)
├── lib/
│   ├── apiClient.ts
│   ├── correlation.ts
│   ├── idempotency.ts
│   └── queryClient.ts
├── stores/
│   ├── authStore.ts
│   └── uiStore.ts
└── types/
    ├── index.ts
    └── openapi.generated.ts
```

### 2. Aturan Batas Dependensi Antar-Modul
1. Modul fitur dilarang mengimpor komponen privat milik modul fitur lain secara langsung.
2. Komponen bersama lintas fitur wajib ditempatkan di `src/components/ui/`.
3. Klien HTTP (`apiClient`), header korelasi (`X-Request-ID`, `traceparent`), idempotensi (`Idempotency-Key`), dan konfigurasi `queryClient` diisolasi di `src/lib/`.
4. Seluruh tipe entitas bersama didefinisikan di `src/types/index.ts`, sementara tipe OpenAPI tervalidasi disimpan pada `src/types/openapi.generated.ts`.
5. Kode sumber `src/` dan artefak kompilasi produksi `dist/` dilarang memiliki ketergantungan pada rute `/swagger/*` atau tautan CDN font eksternal.
