import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import type { SystemStatus } from '@/types';
import type { PaymentRecord } from './types';

interface PaymentStatusIndicatorProps {
  orderId?: string;
  status: string;
  enablePolling?: boolean;
  onStatusResolved?: (payment: PaymentRecord) => void;
}

const TERMINAL_STATUSES = new Set([
  'CONFIRMED',
  'PAID_WAITING_DOCTOR',
  'ACTIVE',
  'COMPLETED',
  'EXPIRED',
  'CANCELLED',
  'REQUIRES_REFUND',
  'REFUNDED',
  'SETTLEMENT',
  'EXPIRE',
  'REFUND',
  'DENY',
  'CANCEL',
]);

function getStatusGuidance(status: string): string | null {
  switch (status.toUpperCase()) {
    case 'REQUIRES_REFUND':
      return 'Dana berpotensi bentrok dan menunggu proses refund manual oleh admin.';
    case 'REFUNDED':
      return 'Pengembalian dana untuk transaksi ini telah diproses.';
    case 'CONFIRMED':
    case 'PAID_WAITING_DOCTOR':
    case 'SETTLEMENT':
      return 'Pembayaran terverifikasi lunas.';
    case 'EXPIRED':
    case 'EXPIRE':
      return 'Batas waktu pembayaran berakhir dan kunci slot telah dilepas.';
    default:
      return null;
  }
}

export function PaymentStatusIndicator({
  orderId,
  status,
  enablePolling = false,
  onStatusResolved,
}: PaymentStatusIndicatorProps) {
  const notifiedStatusRef = useRef<string>('');
  const userId = useAuthStore((state) => state.user?.id ?? null);

  const query = useQuery({
    queryKey: ['paymentStatus', userId, orderId],
    enabled: Boolean(orderId && enablePolling),
    queryFn: () =>
      apiClient.get<PaymentRecord>(
        `/api/v1/payments/${encodeURIComponent(orderId ?? '')}`
      ),
    refetchInterval: (q) => {
      const current = q.state.data;
      const candidate = (
        current?.target_status ||
        current?.transaction_status ||
        status
      ).toUpperCase();
      return TERMINAL_STATUSES.has(candidate) ? false : 3000;
    },
  });

  const resolvedRaw =
    query.data?.target_status ||
    query.data?.transaction_status ||
    status ||
    'PENDING_PAYMENT';
  const normalized = resolvedRaw.toUpperCase() as SystemStatus;

  useEffect(() => {
    if (!query.data || !TERMINAL_STATUSES.has(normalized)) return;
    const key = `${query.data.order_id}:${normalized}`;
    if (notifiedStatusRef.current === key) return;
    notifiedStatusRef.current = key;
    onStatusResolved?.(query.data);
  }, [normalized, onStatusResolved, query.data]);

  const guidance = getStatusGuidance(normalized);

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <StatusBadge status={normalized} />
      {guidance && <span className="text-[11px] text-text-muted">{guidance}</span>}
    </div>
  );
}
export default PaymentStatusIndicator;
