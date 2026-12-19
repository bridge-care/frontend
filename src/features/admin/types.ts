export interface AdminProviderItem {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone_number: string;
  role: string;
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
  verified_at?: string | null;
  rejection_reason?: string | null;
  created_at: string;
}

export interface VerifyProviderPayload {
  status: 'VERIFIED' | 'REJECTED';
  rejection_reason?: string | null;
}

export interface AdminUpsertServicePayload {
  service_name: string;
  category: string;
  description: string;
  base_rate: number;
  is_active: boolean;
}

export interface AdminCreateFleetPayload {
  vehicle_plate_number: string;
  model_name: string;
  driver_id: string;
  operational_status: 'AVAILABLE' | 'MAINTENANCE' | 'OFF_DUTY';
  latitude?: number | null;
  longitude?: number | null;
}

export interface AdminUpdateFleetPayload {
  vehicle_plate_number?: string;
  model_name?: string;
  driver_id?: string;
  operational_status?: 'AVAILABLE' | 'MAINTENANCE' | 'OFF_DUTY';
  is_active?: boolean;
}

export interface LedgerEntryItem {
  id: string;
  payment_id?: string | null;
  order_id: string;
  entry_type: 'DEBIT' | 'CREDIT';
  amount: number | string;
  balance_after: number | string;
  reason_code: string;
  description?: string | null;
  created_at: string;
}

export interface ProcessRefundPayload {
  order_id: string;
  reason: string;
}

export interface ProcessRefundResponse {
  order_id: string;
  refund_status: string;
  refunded_amount: number | string;
  processed_at: string;
}

export interface OperationalMetrics {
  active_bookings: number;
  active_consultations: number;
  active_ambulance_requests: number;
  pending_provider_verifications: number;
  requires_refund_count: number;
  available_fleets: number;
  dispatched_fleets: number;
  ledger_balance: number | string;
}

export interface AuditLogRecord {
  id: string;
  user_id?: string | null;
  actor_name: string;
  user_role: string;
  action: string;
  description: string;
  entity_type: string;
  entity_id: string;
  created_at: string;
}
