export interface ICEServerConfig {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export interface PrescriptionItem {
  name: string;
  dosage: string;
  quantity: number;
}

export interface PrescriptionData {
  medicines: PrescriptionItem[];
}

export interface ConsultationDetail {
  id: string;
  consultation_code: string;
  patient_id: string;
  doctor_id: string;
  scheduled_start?: string | null;
  actual_started_at?: string | null;
  actual_ended_at?: string | null;
  max_duration_seconds: number;
  price: number;
  status:
    | 'PENDING_PAYMENT'
    | 'PAID_WAITING_DOCTOR'
    | 'ACTIVE'
    | 'CONSULTATION_ENDED'
    | 'SUMMARY_FILED'
    | 'EXPIRED'
    | 'REQUIRES_REFUND'
    | 'REFUNDED'
    | 'CANCELLED';
  medical_summary?: string | null;
  prescription_data?: PrescriptionData | null;
  created_at?: string;
  updated_at?: string;
}

export interface ChatMessagePayload {
  file_url?: string;
  [key: string]: unknown;
}

export interface ChatMessage {
  id: string;
  consultation_id: string;
  sender_id: string;
  message_type: 'TEXT' | 'IMAGE' | 'DOCUMENT' | string;
  content: string;
  payload?: ChatMessagePayload | null;
  sent_at: string;
}

export interface WebRTCSignalData {
  consultation_id: string;
  type: 'OFFER' | 'ANSWER' | 'CANDIDATE';
  sdp?: string;
  candidate?: RTCIceCandidateInit;
}

export interface DoctorScheduleItem {
  id: string;
  doctor_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  max_quota: number;
  is_active: boolean;
  booked_count: number;
  remaining_quota: number;
}

export interface UpsertScheduleInput {
  day_of_week: number;
  start_time: string;
  end_time: string;
  max_quota: number;
  is_active: boolean;
}

export interface CreateConsultationPayload {
  doctor_id: string;
  scheduled_start?: string | null;
}

export interface CreateConsultationResult {
  consultation_id: string;
  consultation_code: string;
  status: string;
  price: number;
  payment_details: {
    order_id: string;
    snap_token: string;
    redirect_url: string;
  };
}
