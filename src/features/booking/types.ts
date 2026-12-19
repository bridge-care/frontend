export interface ServiceCatalogItem {
  id: string;
  service_name: string;
  category: string;
  description: string;
  base_rate: number;
  is_active: boolean;
}

export interface ProviderItem {
  provider_id: string;
  role: string;
  full_name: string;
  specialization: string;
  str_number: string;
  hourly_rate: number;
  bio?: string | null;
  rating: number;
  total_reviews: number;
  is_verified: boolean;
}

export interface SlotWindow {
  start_time: string;
  end_time: string;
  is_available: boolean;
}

export interface ProviderSlotsResponse {
  provider_id: string;
  date: string;
  slots: SlotWindow[];
}

export interface PaymentDetailsSummary {
  order_id: string;
  snap_token: string;
  redirect_url: string;
}

export interface CreateBookingPayload {
  healthcare_provider_id: string;
  service_id?: string | null;
  start_time: string;
  end_time: string;
  service_address: string;
  service_latitude: number;
  service_longitude: number;
}

export interface BookingCreatedResult {
  booking_id: string;
  booking_code: string;
  status: string;
  total_price: number;
  lock_expires_at: string;
  payment_details: PaymentDetailsSummary;
}

export interface ActionSummaryRecord {
  id: string;
  booking_id: string;
  healthcare_provider_id: string;
  blood_pressure: string;
  heart_rate_bpm: number;
  temperature_celsius: number;
  oxygen_saturation?: number | null;
  clinical_notes: string;
  recommendations?: string | null;
  recorded_at: string;
}

export interface HomeCareBookingRecord {
  id: string;
  booking_code: string;
  patient_id: string;
  healthcare_provider_id: string;
  service_id?: string | null;
  start_time: string;
  end_time: string;
  service_address: string;
  service_latitude?: number;
  service_longitude?: number;
  base_price: number;
  total_price: number;
  status: string;
  action_summary?: ActionSummaryRecord | null;
  created_at: string;
  updated_at: string;
}

export interface CreateBookingSummaryPayload {
  blood_pressure: string;
  heart_rate_bpm: number;
  temperature_celsius: number;
  oxygen_saturation?: number | null;
  clinical_notes: string;
  recommendations?: string | null;
}

export type BookingStatusTransition =
  'IN_TRANSIT' | 'IN_SERVICE' | 'COMPLETED' | 'CANCELLED';
