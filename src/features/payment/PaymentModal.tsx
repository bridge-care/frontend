import { useState } from 'react';
import { CreditCard, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Modal } from '@/components/ui/Modal';
import type { BookingCreatedResult } from '@/features/booking/types';
import { isSafeMidtransRedirectUrl } from '@/lib/safeUrl';
import { useAuthStore } from '@/stores/authStore';
import { isFinalPaymentState } from './paymentStatus';
import { DevWebhookSimulator } from './DevWebhookSimulator';
import { PaymentSummaryBox } from './PaymentSummaryBox';
import { loadMidtransSnap } from './snapLoader';
import { toPaymentModalItemFromBooking, type PaymentModalItem } from './types';
import { usePaymentStatus } from './usePaymentStatus';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment?: PaymentModalItem | null;
  booking?: BookingCreatedResult | null;
  onPaymentSettled?: () => void;
}

export function PaymentModal({ isOpen, payment, booking, ...props }: PaymentModalProps) {
  const userId = useAuthStore((store) => store.user?.id ?? null);
  const item = payment ?? (booking ? toPaymentModalItemFromBooking(booking) : null);
  if (!isOpen || !item) return null;
  return (
    <OpenPaymentModal
      key={JSON.stringify([userId, item.order_id])}
      item={item}
      {...props}
    />
  );
}

function OpenPaymentModal({
  item,
  onClose,
  onPaymentSettled,
}: Pick<PaymentModalProps, 'onClose' | 'onPaymentSettled'> & { item: PaymentModalItem }) {
  const {
    state,
    delayed,
    error,
    refresh,
    recheck,
    accept,
    canPay,
    canPayNow,
    linkOpened,
    canReopenLink,
    slowConfirmation,
    markLinkOpened,
  } = usePaymentStatus(item, 'modal', onPaymentSettled);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [correlationId, setCorrelationId] = useState<string | undefined>();
  const safeRedirect = isSafeMidtransRedirectUrl(item.redirect_url);
  const openRedirect = () => {
    markLinkOpened();
    window.open(item.redirect_url, '_blank', 'noopener,noreferrer');
  };

  const handlePay = async () => {
    if (!canPayNow()) return;
    setErrorMessage('');
    setCorrelationId(undefined);
    setIsProcessing(true);
    try {
      const snapReady = item.snap_token && (await loadMidtransSnap());
      if (!canPayNow()) return;
      if (snapReady && window.snap) {
        window.snap.pay(item.snap_token, {
          onSuccess: accept,
          onPending: recheck,
          onClose: recheck,
          onError: () =>
            setErrorMessage(
              'Pembayaran gagal. Coba lagi atau gunakan tautan pembayaran langsung.'
            ),
        });
      } else if (safeRedirect) {
        openRedirect();
      } else {
        setErrorMessage(
          item.redirect_url
            ? 'Tautan pembayaran Midtrans tidak valid.'
            : 'Token dan tautan pembayaran Midtrans tidak tersedia.'
        );
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Pembayaran Transaksi Medis"
      description="Bayar tagihan melalui Midtrans."
      footer={
        <Button variant="ghost" size="sm" onClick={onClose}>
          Tutup Dialog
        </Button>
      }
    >
      <div className="space-y-4">
        <PaymentSummaryBox item={item} state={state} delayed={delayed} />
        {error && (
          <ErrorState
            title="Status pembayaran tidak dapat diperiksa"
            description="Status terakhir tetap ditampilkan. Coba periksa lagi."
            onRetry={refresh}
          />
        )}
        {(slowConfirmation ||
          (linkOpened && !isFinalPaymentState(state) && state !== 'expired')) && (
          <div className="flex flex-wrap gap-2">
            <Button onClick={refresh}>Periksa status pembayaran</Button>
            {safeRedirect && canReopenLink && (
              <Button
                variant="outline"
                onClick={() => {
                  if (canPayNow(true)) openRedirect();
                }}
              >
                Buka lagi tautan pembayaran
              </Button>
            )}
          </div>
        )}
        {errorMessage && state === 'pending' && (
          <ErrorState
            title="Kendala Pembayaran"
            description={errorMessage}
            requestId={correlationId}
          />
        )}
        {canPay && (
          <div className="space-y-2 pt-2">
            <Button
              className="w-full"
              isLoading={isProcessing}
              onClick={() => void handlePay()}
              leftIcon={<CreditCard className="w-4 h-4" />}
            >
              Bayar via Midtrans Snap
            </Button>
            {safeRedirect && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  if (canPayNow()) openRedirect();
                }}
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
                onSimulateSuccess={(nextStatus) =>
                  nextStatus === 'CONFIRMED' ? accept() : refresh()
                }
                onSimulateError={(msg, reqId) => {
                  setErrorMessage(msg);
                  setCorrelationId(reqId);
                }}
                onSimulateEnd={() => setIsProcessing(false)}
              />
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
export default PaymentModal;
