import { apiClient } from '@/lib/apiClient';
import type { PaginatedResult } from '@/types';
import type {
  AmbulanceFleetStatus,
  AmbulanceRequestDetail,
  AmbulanceRequestItem,
  AmbulanceUpdateStatusResponse,
  CreateAmbulancePayload,
  CreateAmbulanceResponse,
} from './types';

export interface ListAmbulanceRequestsParams {
  status?: string;
  page?: number;
  limit?: number;
}

export function createAmbulanceRequest(
  payload: CreateAmbulancePayload,
  idempotencyKey?: string
): Promise<CreateAmbulanceResponse> {
  return apiClient.post<CreateAmbulanceResponse>('/api/v1/ambulance/requests', payload, {
    idempotencyKey,
  });
}

export function listAmbulanceRequests(
  params: ListAmbulanceRequestsParams = {}
): Promise<PaginatedResult<AmbulanceRequestItem>> {
  const query = new URLSearchParams();
  if (params.status) query.set('status', params.status);
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return apiClient.getPaginated<AmbulanceRequestItem>(
    qs ? `/api/v1/ambulance/requests?${qs}` : '/api/v1/ambulance/requests'
  );
}

export function getAmbulanceRequestDetail(id: string): Promise<AmbulanceRequestDetail> {
  return apiClient.get<AmbulanceRequestDetail>(
    `/api/v1/ambulance/requests/${encodeURIComponent(id)}`
  );
}

export function updateAmbulanceStatus(
  id: string,
  status: string
): Promise<AmbulanceUpdateStatusResponse> {
  return apiClient.patch<AmbulanceUpdateStatusResponse>(
    `/api/v1/ambulance/requests/${encodeURIComponent(id)}/status`,
    { status }
  );
}

export function listAmbulanceFleets(): Promise<AmbulanceFleetStatus[]> {
  return apiClient.get<AmbulanceFleetStatus[]>('/api/v1/ambulance/fleets');
}

export function submitDriverLocation(
  latitude: number,
  longitude: number
): Promise<{ recorded: boolean; recorded_at: string }> {
  return apiClient.post<{ recorded: boolean; recorded_at: string }>(
    '/api/v1/ambulance/driver/location',
    { latitude, longitude }
  );
}

export function requestAmbulanceWsTicket(
  requestId?: string
): Promise<{ ticket: string; ws_endpoint?: string; expires_in_seconds?: number }> {
  return apiClient.post<{
    ticket: string;
    ws_endpoint?: string;
    expires_in_seconds?: number;
  }>('/api/v1/ambulance/ws-ticket', requestId ? { request_id: requestId } : {});
}
