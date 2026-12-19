export type UserRole =
  | 'PATIENT'
  | 'DOCTOR'
  | 'NURSE'
  | 'PHYSIOTHERAPIST'
  | 'AMBULANCE_DRIVER'
  | 'DISPATCHER'
  | 'ADMIN';

export type SystemStatus =
  | 'CREATED'
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'IN_TRANSIT'
  | 'IN_SERVICE'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REQUIRES_REFUND'
  | 'REFUNDED'
  | 'PAID_WAITING_DOCTOR'
  | 'ACTIVE'
  | 'CONSULTATION_ENDED'
  | 'SUMMARY_FILED'
  | 'SEARCHING_FLEET'
  | 'FLEET_ASSIGNED'
  | 'EN_ROUTE_PICKUP'
  | 'ON_SCENE'
  | 'EN_ROUTE_HOSPITAL'
  | 'ARRIVED_HOSPITAL'
  | 'NO_FLEET_AVAILABLE'
  | 'AVAILABLE'
  | 'ASSIGNED'
  | 'DISPATCHED'
  | 'MAINTENANCE'
  | 'OFF_DUTY'
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED'
  | 'SETTLEMENT'
  | 'CAPTURE'
  | 'DENY'
  | 'CANCEL'
  | 'EXPIRE'
  | 'REFUND'
  | 'CHARGEBACK';

export interface UserProfile {
  id: string;
  provider_id?: string | null;
  email: string;
  full_name: string;
  role: UserRole;
  is_verified: boolean;
}

export interface ApiMeta {
  timestamp: string;
  request_id: string;
}

export interface PaginationMeta extends ApiMeta {
  page: number;
  limit: number;
  total_records: number;
  total_pages: number;
}

export interface CursorMeta extends ApiMeta {
  limit: number;
  next_cursor: string;
  has_more: boolean;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface CursorResult<T> {
  data: T[];
  meta: CursorMeta;
}

export interface ApiErrorIssue {
  field: string;
  issue: string;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorIssue[] | Record<string, unknown> | null;
  };
  meta?: ApiMeta;
}
