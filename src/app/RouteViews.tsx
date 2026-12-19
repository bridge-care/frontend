import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import {
  SlotBookingWizard,
  type BookingCreatedResult,
} from '@/features/booking/SlotBookingWizard';
import { PaymentModal } from '@/features/payment/PaymentModal';
import { DoctorConsultationSchedule } from '@/features/consultation/DoctorConsultationSchedule';
import { ConsultationRoom } from '@/features/consultation/ConsultationRoom';
import { MedicalPrescriptionForm } from '@/features/consultation/MedicalPrescriptionForm';

export function LoginRouteView() {
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/';
  return (
    <div className="py-6">
      <LoginPage
        onSuccess={() => navigate(fromPath, { replace: true })}
        onSwitchToRegister={() => navigate('/auth/register/patient')}
      />
    </div>
  );
}

export function RegisterRouteView({
  initialMode,
}: {
  initialMode: 'PATIENT' | 'PROVIDER';
}) {
  const navigate = useNavigate();
  return (
    <div className="py-6">
      <RegisterPage
        key={initialMode}
        initialRoleType={initialMode}
        onSuccess={() => navigate('/auth/login')}
        onSwitchToLogin={() => navigate('/auth/login')}
      />
    </div>
  );
}

export function BookingRouteView() {
  const [activeBooking, setActiveBooking] = useState<BookingCreatedResult | null>(null);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  return (
    <>
      <SlotBookingWizard
        onBookingSuccess={(res) => {
          setActiveBooking(res);
          setIsPaymentOpen(true);
        }}
      />
      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        booking={activeBooking}
      />
    </>
  );
}

export function ConsultationRouteView() {
  const navigate = useNavigate();
  const [activeBooking, setActiveBooking] = useState<BookingCreatedResult | null>(null);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  return (
    <>
      <DoctorConsultationSchedule
        onJoinRoom={(id) => navigate(`/consultation/${id}/room`)}
        onInitiatePayment={(details) => {
          setActiveBooking({
            booking_id: details.consultationId,
            booking_code: details.orderId,
            status: 'PENDING_PAYMENT',
            total_price: details.amount,
            lock_expires_at: '',
            payment_details: {
              order_id: details.orderId,
              snap_token: details.snapToken,
              redirect_url: '',
            },
          });
          setIsPaymentOpen(true);
        }}
      />
      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        booking={activeBooking}
      />
    </>
  );
}

export function ConsultationRoomRouteView() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  return (
    <ConsultationRoom
      consultationId={id}
      onLeaveRoom={() => navigate('/consultation')}
      onOpenPrescriptionForm={() => navigate(`/consultation/${id}/prescription`)}
    />
  );
}

export function PrescriptionRouteView() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  return (
    <MedicalPrescriptionForm
      consultationId={id}
      onSuccess={() => navigate('/consultation')}
      onCancel={() => navigate('/consultation')}
    />
  );
}
