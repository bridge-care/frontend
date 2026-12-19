import { apiClient } from '@/lib/apiClient';
import type { PaginatedResult } from '@/types';
import type {
  ActionSummaryRecord,
  BookingCreatedResult,
  BookingStatusTransition,
  CreateBookingPayload,
  CreateBookingSummaryPayload,
  HomeCareBookingRecord,
  ProviderItem,
  ProviderSlotsResponse,
  ServiceCatalogItem,
} from './types';

export interface ListProvidersParams {
  role?: string;
  specialization?: string;
  page?: number;
  limit?: number;
}

export interface ListBookingsParams {
  status?: string;
  page?: number;
  limit?: number;
}

export function listServices(): Promise<ServiceCatalogItem[]> {
  return apiClient.get<ServiceCatalogItem[]>('/api/v1/services');
}

export function listProviders(
  params: ListProvidersParams = {}
): Promise<PaginatedResult<ProviderItem>> {
  const query = new URLSearchParams();
  if (params.role) query.set('role', params.role);
  if (params.specialization) query.set('specialization', params.specialization);
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return apiClient.getPaginated<ProviderItem>(
    qs ? `/api/v1/providers?${qs}` : '/api/v1/providers'
  );
}

export function getProviderSlots(
  providerId: string,
  date: string
): Promise<ProviderSlotsResponse> {
  return apiClient.get<ProviderSlotsResponse>(
    `/api/v1/providers/${encodeURIComponent(providerId)}/slots?date=${encodeURIComponent(date)}`
  );
}

export function createBooking(
  payload: CreateBookingPayload,
  idempotencyKey: string
): Promise<BookingCreatedResult> {
  return apiClient.post<BookingCreatedResult>('/api/v1/bookings', payload, {
    idempotencyKey,
  });
}

export function listBookings(
  params: ListBookingsParams = {}
): Promise<PaginatedResult<HomeCareBookingRecord>> {
  const query = new URLSearchParams();
  if (params.status) query.set('status', params.status);
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return apiClient.getPaginated<HomeCareBookingRecord>(
    qs ? `/api/v1/bookings?${qs}` : '/api/v1/bookings'
  );
}

export function updateBookingStatus(
  bookingId: string,
  status: BookingStatusTransition
): Promise<unknown> {
  return apiClient.patch(`/api/v1/bookings/${encodeURIComponent(bookingId)}/status`, {
    status,
  });
}

export function createBookingSummary(
  bookingId: string,
  payload: CreateBookingSummaryPayload
): Promise<ActionSummaryRecord> {
  return apiClient.post<ActionSummaryRecord>(
    `/api/v1/bookings/${encodeURIComponent(bookingId)}/summary`,
    payload
  );
}
