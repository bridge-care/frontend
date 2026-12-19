import type { AmbulanceFleetStatus } from '@/features/ambulance/types';
import type { ServiceCatalogItem } from '@/features/booking/types';
import { apiClient } from '@/lib/apiClient';
import type { CursorResult, PaginatedResult } from '@/types';
import type {
  AdminCreateFleetPayload,
  AdminProviderItem,
  AdminUpdateFleetPayload,
  AdminUpsertServicePayload,
  AuditLogRecord,
  LedgerEntryItem,
  OperationalMetrics,
  ProcessRefundPayload,
  ProcessRefundResponse,
  VerifyProviderPayload,
} from './types';

export function listAdminProviders(params: {
  verification_status?: string;
  role?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedResult<AdminProviderItem>> {
  const q = new URLSearchParams();
  if (params.verification_status) {
    q.set('verification_status', params.verification_status);
  }
  if (params.role) q.set('role', params.role);
  if (params.page) q.set('page', String(params.page));
  if (params.limit) q.set('limit', String(params.limit));
  const qs = q.toString();
  return apiClient.getPaginated<AdminProviderItem>(
    qs ? `/api/v1/admin/providers?${qs}` : '/api/v1/admin/providers'
  );
}

export function verifyAdminProvider(
  providerId: string,
  payload: VerifyProviderPayload
): Promise<AdminProviderItem> {
  return apiClient.patch<AdminProviderItem>(
    `/api/v1/admin/providers/${encodeURIComponent(providerId)}/verify`,
    payload
  );
}

export function listAdminServices(): Promise<ServiceCatalogItem[]> {
  return apiClient.get<ServiceCatalogItem[]>('/api/v1/admin/services');
}

export function createAdminService(
  payload: AdminUpsertServicePayload
): Promise<ServiceCatalogItem> {
  return apiClient.post<ServiceCatalogItem>('/api/v1/admin/services', payload);
}

export function updateAdminService(
  id: string,
  payload: AdminUpsertServicePayload
): Promise<ServiceCatalogItem> {
  return apiClient.put<ServiceCatalogItem>(
    `/api/v1/admin/services/${encodeURIComponent(id)}`,
    payload
  );
}

export function deactivateAdminService(id: string): Promise<unknown> {
  return apiClient.delete(`/api/v1/admin/services/${encodeURIComponent(id)}`);
}

export function listAdminFleets(): Promise<AmbulanceFleetStatus[]> {
  return apiClient.get<AmbulanceFleetStatus[]>('/api/v1/admin/fleets');
}

export function createAdminFleet(
  payload: AdminCreateFleetPayload
): Promise<AmbulanceFleetStatus> {
  return apiClient.post<AmbulanceFleetStatus>('/api/v1/admin/fleets', payload);
}

export function updateAdminFleet(
  id: string,
  payload: AdminUpdateFleetPayload
): Promise<AmbulanceFleetStatus> {
  return apiClient.put<AmbulanceFleetStatus>(
    `/api/v1/admin/fleets/${encodeURIComponent(id)}`,
    payload
  );
}

export function deactivateAdminFleet(id: string): Promise<unknown> {
  return apiClient.delete(`/api/v1/admin/fleets/${encodeURIComponent(id)}`);
}

export function listLedgerEntries(params: {
  order_id?: string;
  entry_type?: string;
  cursor?: string;
  limit?: number;
}): Promise<CursorResult<LedgerEntryItem>> {
  const q = new URLSearchParams();
  if (params.order_id) q.set('order_id', params.order_id);
  if (params.entry_type) q.set('entry_type', params.entry_type);
  if (params.cursor) q.set('cursor', params.cursor);
  if (params.limit) q.set('limit', String(params.limit));
  const qs = q.toString();
  return apiClient.getCursor<LedgerEntryItem>(
    qs ? `/api/v1/admin/ledger-entries?${qs}` : '/api/v1/admin/ledger-entries'
  );
}

export function processManualRefund(
  payload: ProcessRefundPayload,
  idempotencyKey?: string
): Promise<ProcessRefundResponse> {
  return apiClient.post<ProcessRefundResponse>('/api/v1/admin/refunds', payload, {
    idempotencyKey,
  });
}

export function getOperationalMetrics(): Promise<OperationalMetrics> {
  return apiClient.get<OperationalMetrics>('/api/v1/admin/metrics');
}

export function listAuditLogs(params: {
  entity_type?: string;
  cursor?: string;
  limit?: number;
}): Promise<CursorResult<AuditLogRecord>> {
  const q = new URLSearchParams();
  if (params.entity_type) q.set('entity_type', params.entity_type);
  if (params.cursor) q.set('cursor', params.cursor);
  if (params.limit) q.set('limit', String(params.limit));
  const qs = q.toString();
  return apiClient.getCursor<AuditLogRecord>(
    qs ? `/api/v1/admin/audit-logs?${qs}` : '/api/v1/admin/audit-logs'
  );
}
