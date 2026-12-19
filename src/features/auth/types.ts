import type { UserProfile, UserRole } from '@/types';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: UserProfile;
}

export interface RegisterPatientPayload {
  email: string;
  password: string;
  full_name: string;
  phone_number: string;
  date_of_birth?: string | null;
  gender?: 'MALE' | 'FEMALE' | null;
  address_line?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  medical_notes?: string | null;
  blood_type?: string | null;
  allergies?: string | null;
  chronic_conditions?: string | null;
}

export interface RegisterProviderPayload {
  email: string;
  password: string;
  full_name: string;
  phone_number: string;
  role: 'DOCTOR' | 'NURSE' | 'PHYSIOTHERAPIST';
  str_number: string;
  sip_number: string;
  specialization: string;
  hourly_rate: number;
  bio?: string | null;
}

export interface RegisterResponse {
  user_id: string;
  provider_id?: string | null;
  email: string;
  full_name: string;
  role: string;
  created_at: string;
}

export interface PatientProfileData {
  date_of_birth?: string | null;
  gender?: 'MALE' | 'FEMALE' | null;
  address_line?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  medical_notes?: string | null;
  blood_type?: string | null;
  allergies?: string | null;
  chronic_conditions?: string | null;
}

export interface ProviderProfileData {
  id: string;
  str_number: string;
  sip_number?: string | null;
  str_document_url?: string | null;
  sip_document_url?: string | null;
  specialization: string;
  hourly_rate: number;
  bio?: string | null;
  rating: number;
  total_reviews: number;
  is_verified: boolean;
  verification_status: 'PENDING' | 'VERIFIED' | 'REJECTED';
}

export interface MeProfileResponse {
  id: string;
  email: string;
  full_name: string;
  phone_number: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  profile?: PatientProfileData | null;
  provider?: ProviderProfileData | null;
}

export interface UpdateProfilePayload extends PatientProfileData {
  full_name?: string | null;
  phone_number?: string | null;
  specialization?: string | null;
  hourly_rate?: number | null;
  bio?: string | null;
  str_document_url?: string | null;
  sip_document_url?: string | null;
}

export interface UploadedDocumentResult {
  id: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  url: string;
}
