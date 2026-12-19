import { apiClient } from '@/lib/apiClient';
import type {
  LoginPayload,
  LoginResponse,
  MeProfileResponse,
  RegisterPatientPayload,
  RegisterProviderPayload,
  RegisterResponse,
  UpdateProfilePayload,
  UploadedDocumentResult,
} from './types';

export function loginUser(payload: LoginPayload): Promise<LoginResponse> {
  return apiClient.post<LoginResponse>('/api/v1/auth/login', payload, {
    skipAuthRefresh: true,
  });
}

export function logoutUser(): Promise<unknown> {
  return apiClient.post('/api/v1/auth/logout', undefined, {
    skipAuthRefresh: true,
  });
}

export function registerPatient(
  payload: RegisterPatientPayload
): Promise<RegisterResponse> {
  return apiClient.post<RegisterResponse>('/api/v1/auth/register/patient', payload, {
    skipAuthRefresh: true,
  });
}

export function registerProvider(
  payload: RegisterProviderPayload
): Promise<RegisterResponse> {
  return apiClient.post<RegisterResponse>('/api/v1/auth/register/provider', payload, {
    skipAuthRefresh: true,
  });
}

export function fetchMyProfile(): Promise<MeProfileResponse> {
  return apiClient.get<MeProfileResponse>('/api/v1/auth/me');
}

export function updateMyProfile(
  payload: UpdateProfilePayload
): Promise<MeProfileResponse> {
  return apiClient.put<MeProfileResponse>('/api/v1/auth/profile', payload);
}

export function uploadMedicalDocument(file: File): Promise<UploadedDocumentResult> {
  const formData = new FormData();
  formData.append('file', file);
  return apiClient.post<UploadedDocumentResult>('/api/v1/uploads/documents', formData);
}
