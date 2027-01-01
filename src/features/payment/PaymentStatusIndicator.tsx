import { StatusBadge } from '@/components/ui/StatusBadge';
import type { SystemStatus } from '@/types';
import type { PaymentState } from './paymentStatus';

const paymentStatusLabels: Record<PaymentState, string> = {
  pending: 'Menunggu Pembayaran',
  checking: 'Status pembayaran sedang diperiksa.',
  expired: 'Batas waktu pembayaran telah lewat.',
  confirming: 'Pembayaran diterima. Pesanan sedang dikonfirmasi.',
  confirmed: 'Pesanan terkonfirmasi',
  requiresRefund: 'Perlu Pengembalian Dana',
  refunded: 'Dana sudah dikembalikan',
  failed: 'Pembayaran tidak selesai',
};

const badgeStatuses: Record<PaymentState, SystemStatus> = {
  pending: 'PENDING_PAYMENT',
  checking: 'PENDING_PAYMENT',
  expired: 'EXPIRED',
  confirming: 'PENDING_PAYMENT',
  confirmed: 'CONFIRMED',
  requiresRefund: 'REQUIRES_REFUND',
  refunded: 'REFUNDED',
  failed: 'EXPIRED',
};

export function PaymentStatusIndicator({
  state,
  delayed = false,
}: {
  state: PaymentState;
  delayed?: boolean;
}) {
  return (
    <div role="status" className="flex flex-col items-end gap-1 text-right">
      <StatusBadge
        status={badgeStatuses[state]}
        customLabel={paymentStatusLabels[state]}
        className="h-auto min-h-6 py-0.5"
      />
      {state === 'requiresRefund' && (
        <span>Pesanan tidak dapat dilanjutkan. Dana akan dikembalikan.</span>
      )}
      {state === 'confirming' && delayed && (
        <span>Konfirmasi lebih lama dari biasanya. Anda tidak perlu membayar lagi.</span>
      )}
    </div>
  );
}

export default PaymentStatusIndicator;
