import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CreditCard, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Modal } from '@/components/ui/Modal';
import type { BookingCreatedResult } from '@/features/booking/types';
import { isSafeMidtransRedirectUrl } from '@/lib/safeUrl';
import { DevWebhookSimulator } from './DevWebhookSimulator';
import { PaymentSummaryBox } from './PaymentSummaryBox';
import { loadMidtransSnap } from './snapLoader';
import { toPaymentModalItemFromBooking, type PaymentModalItem } from './types';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment?: PaymentModalItem | null;
  booking?: BookingCreatedResult | null;
  onPaymentSettled?: () => void;
}

export function PaymentModal({
  isOpen,
  onClose,
  payment,
  booking,
  onPaymentSettled,
}: PaymentModalProps) {
  const queryClient = useQueryClient();
  const [isProcessing, setIsProcessing] = useState(false);
  const [overrideStatus, setOverrideStatus] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [correlationId, setCorrelationId] = useState<string | undefined>();

  const item: PaymentModalItem | null =
    payment ?? (booking ? toPaymentModalItemFromBooking(booking) : null);

  if (!item) {
    return null;
  }

  const activeStatus = overrideStatus || item.initial_status || 'PENDING_PAYMENT';

  const handleOpenMidtransSnap = async () => {
    setErrorMessage('');
    setCorrelationId(undefined);
    setIsProcessing(true);
    try {
      if (item.snap_token) {
        const snapLoaded = await loadMidtransSnap();
        if (snapLoaded && window.snap) {
          window.snap.pay(item.snap_token, {
            onSuccess: () => {
              setOverrideStatus('CONFIRMED');
              void queryClient.invalidateQueries({
                queryKey: ['paymentStatus', item.order_id],
              });
              onPaymentSettled?.();
            },
            onPending: () => {
              void queryClient.invalidateQueries({
                queryKey: ['paymentStatus', item.order_id],
              });
            },
            onError: () => {
              setErrorMessage(
                'Pembayaran gagal melalui Snap. Anda dapat mencoba ulang atau memakai tautan pembayaran langsung.'
              );
            },
            onClose: () => {
              void queryClient.invalidateQueries({
                queryKey: ['paymentStatus', item.order_id],
              });
            },
          });
          return;
        }
      }

      if (item.redirect_url && isSafeMidtransRedirectUrl(item.redirect_url)) {
        window.open(item.redirect_url, '_blank', 'noopener,noreferrer');
        return;
      }
      if (item.redirect_url) {
        setErrorMessage('Tautan pembayaran Midtrans tidak valid.');
        return;
      }
      setErrorMessage('Token dan tautan pembayaran Midtrans tidak tersedia.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Pembayaran Transaksi Medis"
      description="Selesaikan pembayaran tagihan melalui gateway Midtrans Snap."
      footer={
        <Button variant="ghost" size="sm" onClick={onClose}>
          Tutup Dialog
        </Button>
      }
    >
      <div className="space-y-4">
        <PaymentSummaryBox
          item={item}
          activeStatus={activeStatus}
          isModalOpen={isOpen}
          onStatusResolved={(nextStatus) => {
            setOverrideStatus(nextStatus);
            if (nextStatus === 'CONFIRMED' || nextStatus === 'PAID_WAITING_DOCTOR') {
              onPaymentSettled?.();
            }
          }}
        />

        {errorMessage && (
          <ErrorState
            title="Kendala Pembayaran"
            description={errorMessage}
            requestId={correlationId}
          />
        )}

        <div className="space-y-2 pt-2">
          <Button
            variant="primary"
            className="w-full"
            isLoading={isProcessing}
            onClick={() => void handleOpenMidtransSnap()}
            leftIcon={<CreditCard className="w-4 h-4" />}
          >
            Bayar via Midtrans Snap
          </Button>

          {item.redirect_url && isSafeMidtransRedirectUrl(item.redirect_url) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() =>
                window.open(item.redirect_url, '_blank', 'noopener,noreferrer')
              }
              leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
            >
              Buka Tautan Pembayaran Langsung
            </Button>
          )}

          {import.meta.env.DEV && (
            <DevWebhookSimulator
              orderId={item.order_id}
              grossAmount={item.total_amount}
              isProcessing={isProcessing}
              onSimulateStart={() => {
                setIsProcessing(true);
                setErrorMessage('');
                setCorrelationId(undefined);
              }}
              onSimulateSuccess={(nextStatus) => {
                setOverrideStatus(nextStatus);
                void queryClient.invalidateQueries({
                  queryKey: ['paymentStatus', item.order_id],
                });
                void queryClient.invalidateQueries({ queryKey: ['myPayments'] });
                onPaymentSettled?.();
              }}
              onSimulateError={(msg, reqId) => {
                setErrorMessage(msg);
                setCorrelationId(reqId);
              }}
              onSimulateEnd={() => setIsProcessing(false)}
            />
          )}
        </div>
      </div>
    </Modal>
  );
}
export default PaymentModal;
