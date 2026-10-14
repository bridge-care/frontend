import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient, ApiError } from '@/lib/apiClient';
import type { BookingCreatedResult } from '@/features/booking';
import { ExternalLink, CheckCircle, RefreshCcw, AlertTriangle } from 'lucide-react';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: BookingCreatedResult | null;
  onPaymentSettled?: () => void;
}

export function PaymentModal({
  isOpen,
  onClose,
  booking,
  onPaymentSettled,
}: PaymentModalProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [simulationStatus, setSimulationStatus] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  if (!booking) {
    return null;
  }

  const { order_id, redirect_url } = booking.payment_details;

  const handleSimulateWebhook = async (transactionStatus: 'settlement' | 'expire') => {
    setIsProcessing(true);
    setErrorMessage('');
    setSimulationStatus(null);

    try {
      const grossAmountStr = booking.total_price.toFixed(2);
      await apiClient('/v1/payments/midtrans-webhook', {
        method: 'POST',
        body: JSON.stringify({
          order_id,
          status_code: transactionStatus === 'settlement' ? '200' : '407',
          gross_amount: grossAmountStr,
          currency: 'IDR',
          payment_type: 'qris',
          transaction_status: transactionStatus,
          signature_key: 'local-dev-bypass',
        }),
      });

      setSimulationStatus(transactionStatus === 'settlement' ? 'CONFIRMED' : 'EXPIRED');
      if (onPaymentSettled) {
        onPaymentSettled();
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Gagal mengirimkan simulasi callback webhook.');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleOpenMidtransSnap = () => {
    if (redirect_url) {
      window.open(redirect_url, '_blank');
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
        <div className="p-4 rounded-xl bg-surface-bg border border-surface-border space-y-2 text-xs">
          <div className="flex justify-between items-center pb-2 border-b border-surface-border">
            <span className="text-text-muted">No. Pesanan (Order ID)</span>
            <span className="font-mono font-bold text-text-main">{order_id}</span>
          </div>

          <div className="flex justify-between items-center pb-2 border-b border-surface-border">
            <span className="text-text-muted">Kode Reservasi</span>
            <span className="font-mono font-medium text-text-main">
              {booking.booking_code}
            </span>
          </div>

          <div className="flex justify-between items-center pb-2 border-b border-surface-border">
            <span className="text-text-muted">Status Pembayaran Saat Ini</span>
            <StatusBadge
              status={
                simulationStatus === 'CONFIRMED'
                  ? 'CONFIRMED'
                  : simulationStatus === 'EXPIRED'
                    ? 'EXPIRED'
                    : 'PENDING_PAYMENT'
              }
            />
          </div>

          <div className="flex justify-between items-center pt-1">
            <span className="text-sm font-semibold text-text-main">Total Tagihan</span>
            <span className="text-lg font-black text-primary-700">
              Rp {booking.total_price.toLocaleString('id-ID')}
            </span>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-lg bg-danger-50 border border-danger-200 text-danger-700 text-xs">
            {errorMessage}
          </div>
        )}

        {simulationStatus === 'CONFIRMED' && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Pembayaran terverifikasi lunas. Slot telah terkunci secara permanen di
              database.
            </span>
          </div>
        )}

        {simulationStatus === 'EXPIRED' && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Transaksi kedaluwarsa. Kunci slot telah dilepas untuk pasien lain.
            </span>
          </div>
        )}

        <div className="space-y-2 pt-2">
          <Button
            variant="primary"
            className="w-full"
            onClick={handleOpenMidtransSnap}
            leftIcon={<ExternalLink className="w-4 h-4" />}
          >
            Buka Halaman Midtrans Snap (Sandbox)
          </Button>

          <div className="pt-2 border-t border-surface-border/60">
            <span className="text-[11px] text-text-muted uppercase font-bold block mb-2">
              Simulator Callback Lokal (Langkah 4 E2E)
            </span>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                isLoading={isProcessing}
                onClick={() => handleSimulateWebhook('settlement')}
                leftIcon={<RefreshCcw className="w-3.5 h-3.5 text-emerald-600" />}
              >
                Kirim Webhook Lunas
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs text-danger-600 hover:text-danger-700"
                isLoading={isProcessing}
                onClick={() => handleSimulateWebhook('expire')}
              >
                Kirim Webhook Expire
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
export default PaymentModal;
