import type { BookingCreatedResult } from '@/features/booking/types';

export type PaymentServiceType = 'BOOKING' | 'CONSULTATION' | 'AMBULANCE';

export interface PaymentRecord {
  id: string;
  order_id: string;
  booking_id?: string | null;
  consultation_id?: string | null;
  ambulance_request_id?: string | null;
  gross_amount: number | string;
  currency: string;
  payment_type?: string | null;
  transaction_status: string;
  payment_token?: string | null;
  redirect_url?: string | null;
  settlement_time?: string | null;
  expiry_time: string;
  patient_id: string;
  service_type: PaymentServiceType;
  target_status: string;
  created_at: string;
}

export interface PaymentModalItem {
  order_id: string;
  reference_code: string;
  total_amount: number;
  snap_token: string;
  redirect_url: string;
  service_type?: PaymentServiceType;
  initial_status?: string;
  transaction_status?: string;
  expiry_time?: string;
}

export function toPaymentModalItemFromBooking(
  booking: BookingCreatedResult
): PaymentModalItem {
  return {
    order_id: booking.payment_details.order_id,
    reference_code: booking.booking_code,
    total_amount: booking.total_price,
    snap_token: booking.payment_details.snap_token,
    redirect_url: booking.payment_details.redirect_url,
    service_type: 'BOOKING',
    initial_status: booking.status || 'PENDING_PAYMENT',
    transaction_status: 'PENDING',
    expiry_time: booking.lock_expires_at,
  };
}
