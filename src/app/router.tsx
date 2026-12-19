import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { RoleGuard } from '@/features/auth/RoleGuard';
import { ServiceCatalogPage } from '@/features/booking/ServiceCatalogPage';
import { ProviderDirectory } from '@/features/booking/ProviderDirectory';
import { BillingHistoryPage } from '@/features/payment/BillingHistoryPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { AppShell } from './AppShell';
import { NotFoundPage, RouteNoticePage } from './RoutePlaceholders';
import {
  BookingRouteView,
  ConsultationRoomRouteView,
  ConsultationRouteView,
  LoginRouteView,
  PrescriptionRouteView,
  RegisterRouteView,
} from './RouteViews';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'catalog', element: <ServiceCatalogPage /> },
      { path: 'providers', element: <ProviderDirectory /> },
      { path: 'auth/login', element: <LoginRouteView /> },
      {
        path: 'auth/register',
        element: <Navigate to="/auth/register/patient" replace />,
      },
      {
        path: 'auth/register/patient',
        element: <RegisterRouteView initialMode="PATIENT" />,
      },
      {
        path: 'auth/register/provider',
        element: <RegisterRouteView initialMode="PROVIDER" />,
      },
      {
        path: 'profile',
        element: (
          <ProtectedRoute>
            <RouteNoticePage
              title="Profil & Rekam Medis"
              description="Halaman pembaruan biodata dan kredensial aktif."
            />
          </ProtectedRoute>
        ),
      },
      {
        path: 'booking',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['PATIENT']}>
              <BookingRouteView />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'billing',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['PATIENT']}>
              <BillingHistoryPage />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'provider/orders',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['NURSE', 'PHYSIOTHERAPIST', 'DOCTOR']}>
              <RouteNoticePage
                title="Konsol Kunjungan Tenaga Medis"
                description="Daftar kunjungan home care terkonfirmasi."
              />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'consultation',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['PATIENT', 'DOCTOR']}>
              <ConsultationRouteView />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'consultation/:id/room',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['PATIENT', 'DOCTOR']}>
              <ConsultationRoomRouteView />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'consultation/:id/summary',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['PATIENT', 'DOCTOR']}>
              <RouteNoticePage
                title="Ringkasan Telekonsultasi"
                description="Ringkasan diagnosa dan resep elektronik sesi."
              />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'consultation/:id/prescription',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['DOCTOR']}>
              <PrescriptionRouteView />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'ambulance/request',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['PATIENT']}>
              <RouteNoticePage
                title="Panggilan Ambulans Darurat"
                description="Pengajuan penjemputan ambulans gawat darurat."
              />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'ambulance/tracking/:id',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['PATIENT']}>
              <RouteNoticePage
                title="Pelacakan Ambulans"
                description="Pemantauan lokasi armada ambulans secara langsung."
              />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'ambulance/radar',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['DISPATCHER', 'ADMIN']}>
              <RouteNoticePage
                title="Radar Armada Ambulans"
                description="Pemantauan posisi seluruh unit ambulans aktif."
              />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'ambulance/driver',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['AMBULANCE_DRIVER']}>
              <RouteNoticePage
                title="Konsol Pengemudi Ambulans"
                description="Pengelolaan penjemputan dan telemetri GPS armada."
              />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['ADMIN']}>
              <RouteNoticePage
                title="Konsol Administrasi Platform"
                description="Ringkasan metrik operasional dan kontrol admin."
              />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/providers',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['ADMIN']}>
              <RouteNoticePage
                title="Verifikasi Tenaga Medis"
                description="Peninjauan dokumen STR dan SIP mitra medis."
              />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/catalog',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['ADMIN']}>
              <RouteNoticePage
                title="Manajemen Katalog Layanan"
                description="Pengelolaan tarif dan daftar tindakan home care."
              />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/fleets',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['ADMIN']}>
              <RouteNoticePage
                title="Manajemen Armada Ambulans"
                description="Pengelolaan unit kendaraan dan pengemudi ambulans."
              />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/finance',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['ADMIN']}>
              <RouteNoticePage
                title="Ledger Finansial & Refund"
                description="Audit mutasi saldo dan pemrosesan refund manual."
              />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
