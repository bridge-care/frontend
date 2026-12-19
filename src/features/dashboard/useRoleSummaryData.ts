import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import type { UserProfile } from '@/types';

export interface BookingSummaryRow {
  id: string;
  booking_code: string;
  service_address: string;
  total_price: number;
  status: string;
}

export interface ConsultationSummaryRow {
  id: string;
  consultation_code: string;
  status: string;
  price: number;
}

export interface AmbulanceSummaryRow {
  id: string;
  request_code: string;
  pickup_address: string;
  status: string;
  total_fare: number;
}

export interface FleetSummaryRow {
  id: string;
  vehicle_plate_number: string;
  operational_status: string;
}

export interface AdminMetricsSummary {
  active_bookings: number;
  active_consultations: number;
  active_ambulance_requests: number;
  pending_provider_verifications: number;
  requires_refund_count: number;
  available_fleets: number;
  dispatched_fleets: number;
  ledger_balance: number;
}

export function useRoleSummaryData(user: UserProfile) {
  const isClinical =
    user.role === 'PATIENT' ||
    user.role === 'DOCTOR' ||
    user.role === 'NURSE' ||
    user.role === 'PHYSIOTHERAPIST';
  const hasConsultation = user.role === 'PATIENT' || user.role === 'DOCTOR';
  const hasAmbulanceRequests =
    user.role === 'PATIENT' ||
    user.role === 'AMBULANCE_DRIVER' ||
    user.role === 'DISPATCHER';

  const bookingsQuery = useQuery({
    queryKey: ['dashboardBookings', user.id, user.role],
    enabled: isClinical,
    queryFn: () => apiClient.getPaginated<BookingSummaryRow>('/api/v1/bookings?limit=5'),
  });

  const consultationsQuery = useQuery({
    queryKey: ['dashboardConsultations', user.id, user.role],
    enabled: hasConsultation,
    queryFn: () => apiClient.get<ConsultationSummaryRow[]>('/api/v1/consultations'),
  });

  const ambulanceQuery = useQuery({
    queryKey: ['dashboardAmbulanceRequests', user.id, user.role],
    enabled: hasAmbulanceRequests,
    queryFn: () =>
      apiClient.getPaginated<AmbulanceSummaryRow>('/api/v1/ambulance/requests?limit=5'),
  });

  const fleetsQuery = useQuery({
    queryKey: ['dashboardFleets', user.role],
    enabled: user.role === 'DISPATCHER',
    queryFn: () => apiClient.get<FleetSummaryRow[]>('/api/v1/ambulance/fleets'),
  });

  const adminQuery = useQuery({
    queryKey: ['dashboardAdminMetrics', user.id],
    enabled: user.role === 'ADMIN',
    queryFn: () => apiClient.get<AdminMetricsSummary>('/api/v1/admin/metrics'),
  });

  const primaryError =
    bookingsQuery.error ||
    consultationsQuery.error ||
    ambulanceQuery.error ||
    fleetsQuery.error ||
    adminQuery.error;

  const retryAll = () => {
    if (isClinical) void bookingsQuery.refetch();
    if (hasConsultation) void consultationsQuery.refetch();
    if (hasAmbulanceRequests) void ambulanceQuery.refetch();
    if (user.role === 'DISPATCHER') void fleetsQuery.refetch();
    if (user.role === 'ADMIN') void adminQuery.refetch();
  };

  return {
    isClinical,
    bookingsQuery,
    ambulanceQuery,
    fleetsQuery,
    adminQuery,
    primaryError,
    retryAll,
  };
}
