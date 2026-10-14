import { StatusBadge } from '@/components/ui/StatusBadge';
import type { SystemStatus } from '@/types';

interface PaymentStatusIndicatorProps {
  status: string;
}

export function PaymentStatusIndicator({ status }: PaymentStatusIndicatorProps) {
  const normalizedStatus = (status.toUpperCase() as SystemStatus) || 'PENDING_PAYMENT';
  return <StatusBadge status={normalizedStatus} />;
}
export default PaymentStatusIndicator;
