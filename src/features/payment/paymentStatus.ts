const confirmedOrders = new Set([
  'CONFIRMED',
  'IN_TRANSIT',
  'IN_SERVICE',
  'COMPLETED',
  'PAID_WAITING_DOCTOR',
  'ACTIVE',
  'CONSULTATION_ENDED',
  'SUMMARY_FILED',
]);

export function getPaymentState(
  transactionStatus = '',
  orderStatus = '',
  accepted = false,
  serviceType?: string
) {
  const transaction = transactionStatus.toUpperCase();
  const order = orderStatus.toUpperCase();
  if (transaction === 'REFUND' || order === 'REFUNDED') return 'refunded';
  if (order === 'REQUIRES_REFUND') return 'requiresRefund';
  if (
    ['EXPIRE', 'CANCEL', 'DENY', 'CHARGEBACK'].includes(transaction) ||
    ['EXPIRED', 'CANCELLED'].includes(order)
  )
    return 'failed';
  if (transaction === 'SETTLEMENT' || transaction === 'CAPTURE') {
    return confirmedOrders.has(order) ? 'confirmed' : 'confirming';
  }
  if (transaction === 'PENDING') {
    if (accepted) return 'confirming';
    if (
      order === 'PENDING_PAYMENT' ||
      (order === 'ARRIVED_HOSPITAL' && serviceType === 'AMBULANCE')
    )
      return 'pending';
  }
  return 'checking';
}

export type PaymentState = ReturnType<typeof getPaymentState> | 'expired';

export function isFinalPaymentState(state: PaymentState) {
  return (
    state === 'confirmed' ||
    state === 'failed' ||
    state === 'refunded' ||
    state === 'requiresRefund'
  );
}

export const paymentStatusKey = (userId: string | null, orderId?: string) =>
  ['paymentStatus', userId, orderId] as const;

export const paymentAcceptedKey = (userId: string | null, orderId: string) =>
  ['paymentAccepted', userId, orderId] as const;
