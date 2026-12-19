import { createBrowserRouter, Navigate } from 'react-router-dom';
import { CatalogManagementView } from '@/features/admin/CatalogManagementView';
import { FinancialAuditLedger } from '@/features/admin/FinancialAuditLedger';
import { FleetManagementView } from '@/features/admin/FleetManagementView';
import { OperationsMetricsDashboard } from '@/features/admin/OperationsMetricsDashboard';
import { ProviderApprovalTable } from '@/features/admin/ProviderApprovalTable';
import { DispatcherRadarConsole } from '@/features/ambulance/DispatcherRadarConsole';
import { DriverCompanionConsole } from '@/features/ambulance/DriverCompanionConsole';
import { EmergencyRequestPage } from '@/features/ambulance/EmergencyRequestPage';
import { ProfileMedicalRecordPage } from '@/features/auth/ProfileMedicalRecordPage';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { RoleGuard } from '@/features/auth/RoleGuard';
import { ProviderDirectory } from '@/features/booking/ProviderDirectory';
import { ProviderOrderConsole } from '@/features/booking/ProviderOrderConsole';
import { ServiceCatalogPage } from '@/features/booking/ServiceCatalogPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { BillingHistoryPage } from '@/features/payment/BillingHistoryPage';
import { AppShell } from './AppShell';
import { NotFoundPage } from './RoutePlaceholders';
import {
  AmbulanceTrackingRouteView,
  BookingRouteView,
  ConsultationRoomRouteView,
  ConsultationRouteView,
  ConsultationSummaryRouteView,
  LoginRouteView,
  PrescriptionRouteView,
  RegisterPatientRouteView,
  RegisterProviderRouteView,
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
        element: <RegisterPatientRouteView />,
      },
      {
        path: 'auth/register/provider',
        element: <RegisterProviderRouteView />,
      },
      {
        path: 'profile',
        element: (
          <ProtectedRoute>
            <ProfileMedicalRecordPage />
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
              <ProviderOrderConsole />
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
              <ConsultationSummaryRouteView />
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
              <EmergencyRequestPage />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'ambulance/tracking/:id',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['PATIENT']}>
              <AmbulanceTrackingRouteView />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'ambulance/radar',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['DISPATCHER', 'ADMIN']}>
              <DispatcherRadarConsole />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'ambulance/driver',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['AMBULANCE_DRIVER']}>
              <DriverCompanionConsole />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['ADMIN']}>
              <OperationsMetricsDashboard />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/providers',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['ADMIN']}>
              <ProviderApprovalTable />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/catalog',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['ADMIN']}>
              <CatalogManagementView />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/fleets',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['ADMIN']}>
              <FleetManagementView />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/finance',
        element: (
          <ProtectedRoute>
            <RoleGuard allowedRoles={['ADMIN']}>
              <FinancialAuditLedger />
            </RoleGuard>
          </ProtectedRoute>
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
