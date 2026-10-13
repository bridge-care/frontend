export type UserRole =
  'PATIENT' | 'NURSE' | 'PHYSIOTHERAPIST' | 'DOCTOR' | 'DISPATCHER' | 'ADMIN';

export type SystemStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'IN_TRANSIT'
  | 'IN_SERVICE'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REQUIRES_REFUND'
  | 'SEARCHING_FLEET'
  | 'FLEET_ASSIGNED'
  | 'AVAILABLE'
  | 'ASSIGNED';

export interface UserProfile {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  message: string;
  statusCode: number;
  details?: unknown;
}
