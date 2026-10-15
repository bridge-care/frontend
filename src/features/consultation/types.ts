export interface ICEServerConfig {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export interface ConsultationDetail {
  id: string;
  consultationCode: string;
  patientId: string;
  doctorId: string;
  doctorName?: string;
  patientName?: string;
  scheduledStart?: string;
  actualStartedAt?: string;
  actualEndedAt?: string;
  maxDurationSeconds: number;
  remainingSeconds?: number;
  price: number;
  status:
    | 'PENDING_PAYMENT'
    | 'PAID_WAITING_DOCTOR'
    | 'ACTIVE'
    | 'CONSULTATION_ENDED'
    | 'SUMMARY_FILED'
    | 'EXPIRED';
  medicalSummary?: string;
  prescriptionData?: PrescriptionData;
}

export interface ChatMessage {
  id: string;
  consultationId: string;
  senderId: string;
  senderName?: string;
  messageType: 'TEXT' | 'IMAGE' | 'DOCUMENT';
  content: string;
  fileUrl?: string;
  sentAt: string;
}

export interface WebRTCSignalData {
  consultation_id: string;
  type: 'OFFER' | 'ANSWER' | 'CANDIDATE';
  sdp?: string;
  candidate?: RTCIceCandidateInit;
}

export interface PrescriptionItem {
  name: string;
  dosage: string;
  quantity: number;
}

export interface PrescriptionData {
  medicines: PrescriptionItem[];
}
