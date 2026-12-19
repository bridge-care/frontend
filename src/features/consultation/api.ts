import { apiClient } from '@/lib/apiClient';
import type {
  ChatMessage,
  ConsultationDetail,
  CreateConsultationPayload,
  CreateConsultationResult,
  DoctorScheduleItem,
  ICEServerConfig,
  PrescriptionData,
  UpsertScheduleInput,
} from './types';

export function listMyConsultations(): Promise<ConsultationDetail[]> {
  return apiClient.get<ConsultationDetail[]>('/api/v1/consultations');
}

export function getConsultationById(id: string): Promise<ConsultationDetail> {
  return apiClient.get<ConsultationDetail>(
    `/api/v1/consultations/${encodeURIComponent(id)}`
  );
}

export function listConsultationMessages(id: string): Promise<ChatMessage[]> {
  return apiClient.get<ChatMessage[]>(
    `/api/v1/consultations/${encodeURIComponent(id)}/messages`
  );
}

export function createConsultation(
  payload: CreateConsultationPayload,
  idempotencyKey?: string
): Promise<CreateConsultationResult> {
  return apiClient.post<CreateConsultationResult>('/api/v1/consultations', payload, {
    idempotencyKey,
  });
}

export function endConsultationEarly(id: string): Promise<unknown> {
  return apiClient.post(`/api/v1/consultations/${encodeURIComponent(id)}/end`);
}

export function fileConsultationSummary(
  id: string,
  payload: {
    medical_summary: string;
    prescription_data: PrescriptionData | null;
  }
): Promise<unknown> {
  return apiClient.post(
    `/api/v1/consultations/${encodeURIComponent(id)}/summary`,
    payload
  );
}

export function getDoctorSchedules(
  doctorId: string,
  date?: string
): Promise<DoctorScheduleItem[]> {
  const qs = date ? `?date=${encodeURIComponent(date)}` : '';
  return apiClient.get<DoctorScheduleItem[]>(
    `/api/v1/doctors/${encodeURIComponent(doctorId)}/schedules${qs}`
  );
}

export function upsertMyDoctorSchedules(
  schedules: UpsertScheduleInput[]
): Promise<DoctorScheduleItem[]> {
  return apiClient.put<DoctorScheduleItem[]>('/api/v1/doctors/me/schedules', {
    schedules,
  });
}

export function getIceServers(consultationId: string): Promise<ICEServerConfig[]> {
  return apiClient.get<ICEServerConfig[]>(
    `/api/v1/consultations/${encodeURIComponent(consultationId)}/ice-servers`
  );
}

export function requestConsultationWsTicket(
  consultationId: string
): Promise<{ ticket: string; ws_endpoint?: string; expires_in_seconds?: number }> {
  return apiClient.post<{
    ticket: string;
    ws_endpoint?: string;
    expires_in_seconds?: number;
  }>(`/api/v1/consultations/${encodeURIComponent(consultationId)}/ws-ticket`);
}
