import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { AmbulanceTrackingPage } from '@/features/ambulance/AmbulanceTrackingPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPatientPage } from '@/features/auth/RegisterPatientPage';
import { RegisterProviderPage } from '@/features/auth/RegisterProviderPage';
import { SlotBookingWizard } from '@/features/booking/SlotBookingWizard';
import { ConsultationRoom } from '@/features/consultation/ConsultationRoom';
import { ConsultationSummaryView } from '@/features/consultation/ConsultationSummaryView';
import { DoctorConsultationSchedule } from '@/features/consultation/DoctorConsultationSchedule';
import { MedicalPrescriptionForm } from '@/features/consultation/MedicalPrescriptionForm';
import { PaymentModal } from '@/features/payment/PaymentModal';
import {
  toPaymentModalItemFromBooking,
  type PaymentModalItem,
} from '@/features/payment/types';
import { isSafeRelativeRedirectPath, isValidUuid } from '@/lib/safeUrl';
import { NotFoundPage } from './RoutePlaceholders';

export function LoginRouteView() {
  const navigate = useNavigate();
  const location = useLocation();
  const rawFromPath = (location.state as { from?: { pathname?: string } } | null)?.from
    ?.pathname;
  const fromPath = isSafeRelativeRedirectPath(rawFromPath)
    ? (rawFromPath as string)
    : '/';
  return (
    <div className="py-6">
      <LoginPage
        onSuccess={() => navigate(fromPath, { replace: true })}
        onSwitchToRegister={() => navigate('/auth/register/patient')}
        onSwitchToProviderRegister={() => navigate('/auth/register/provider')}
      />
    </div>
  );
}

export function RegisterPatientRouteView() {
  const navigate = useNavigate();
  return (
    <div className="py-6">
      <RegisterPatientPage
        onSuccess={() => navigate('/auth/login')}
        onSwitchToLogin={() => navigate('/auth/login')}
        onSwitchToProvider={() => navigate('/auth/register/provider')}
      />
    </div>
  );
}

export function RegisterProviderRouteView() {
  const navigate = useNavigate();
  return (
    <div className="py-6">
      <RegisterProviderPage
        onSuccess={(hasUploadedSession) =>
          navigate(hasUploadedSession ? '/profile' : '/auth/login')
        }
        onGoToProfile={() => navigate('/profile')}
        onSwitchToLogin={() => navigate('/auth/login')}
        onSwitchToPatient={() => navigate('/auth/register/patient')}
      />
    </div>
  );
}

export function BookingRouteView() {
  const queryClient = useQueryClient();
  const [activePayment, setActivePayment] = useState<PaymentModalItem | null>(null);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  return (
    <>
      <SlotBookingWizard
        onBookingSuccess={(res) => {
          setActivePayment(toPaymentModalItemFromBooking(res));
          setIsPaymentOpen(true);
        }}
      />
      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        payment={activePayment}
        onPaymentSettled={() => {
          void queryClient.invalidateQueries({ queryKey: ['providerSlots'] });
          void queryClient.invalidateQueries({ queryKey: ['myPayments'] });
        }}
      />
    </>
  );
}

export function ConsultationRouteView() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activePayment, setActivePayment] = useState<PaymentModalItem | null>(null);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  return (
    <>
      <DoctorConsultationSchedule
        onJoinRoom={(id) => navigate(`/consultation/${id}/room`)}
        onOpenSummary={(id) => navigate(`/consultation/${id}/summary`)}
        onOpenPrescription={(id) => navigate(`/consultation/${id}/prescription`)}
        onInitiatePayment={(details) => {
          setActivePayment({
            order_id: details.orderId,
            reference_code: details.consultationId,
            total_amount: details.amount,
            snap_token: details.snapToken,
            redirect_url: details.redirectUrl,
            service_type: 'CONSULTATION',
            initial_status: 'PENDING_PAYMENT',
          });
          setIsPaymentOpen(true);
        }}
      />
      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        payment={activePayment}
        onPaymentSettled={() => {
          void queryClient.invalidateQueries({ queryKey: ['myConsultations'] });
          void queryClient.invalidateQueries({ queryKey: ['myPayments'] });
        }}
      />
    </>
  );
}

export function ConsultationRoomRouteView() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  if (!isValidUuid(id)) {
    return <NotFoundPage />;
  }
  return (
    <ConsultationRoom
      consultationId={id}
      onLeaveRoom={() => navigate('/consultation')}
      onOpenPrescriptionForm={() => navigate(`/consultation/${id}/prescription`)}
      onOpenSummary={() => navigate(`/consultation/${id}/summary`)}
    />
  );
}

export function ConsultationSummaryRouteView() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  if (!isValidUuid(id)) {
    return <NotFoundPage />;
  }
  return (
    <ConsultationSummaryView
      consultationId={id}
      onBack={() => navigate('/consultation')}
      onOpenPrescriptionForm={() => navigate(`/consultation/${id}/prescription`)}
    />
  );
}

export function PrescriptionRouteView() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  if (!isValidUuid(id)) {
    return <NotFoundPage />;
  }
  return (
    <MedicalPrescriptionForm
      consultationId={id}
      onSuccess={() => navigate(`/consultation/${id}/summary`)}
      onCancel={() => navigate('/consultation')}
    />
  );
}

export function AmbulanceTrackingRouteView() {
  const { id = '' } = useParams();
  if (!isValidUuid(id)) {
    return <NotFoundPage />;
  }
  return <AmbulanceTrackingPage requestId={id} />;
}
