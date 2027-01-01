import { describe, expect, it } from 'vitest';
import { getPaymentState, isFinalPaymentState } from './paymentStatus';

const services = [
  ['booking', 'PENDING_PAYMENT', 'IN_SERVICE'],
  ['konsultasi', 'PENDING_PAYMENT', 'PAID_WAITING_DOCTOR'],
  ['ambulans', 'ARRIVED_HOSPITAL', 'COMPLETED'],
];

describe.each(services)('%s', (_service, pending, confirmed) => {
  it.each([
    ['pending', pending, false, 'pending'],
    ['pending', confirmed, false, 'checking'],
    ['unknown', pending, false, 'checking'],
    ['pending', 'UNKNOWN', false, 'checking'],
    ['pending', pending, true, 'confirming'],
    ['settlement', pending, false, 'confirming'],
    ['capture', pending, false, 'confirming'],
    ['settlement', confirmed, false, 'confirmed'],
    ['capture', confirmed, false, 'confirmed'],
    ['pending', 'REQUIRES_REFUND', false, 'requiresRefund'],
    ['expire', 'REQUIRES_REFUND', true, 'requiresRefund'],
    ['refund', 'REFUNDED', false, 'refunded'],
    ['refund', pending, false, 'refunded'],
    ['expire', pending, true, 'failed'],
    ['cancel', pending, false, 'failed'],
    ['deny', pending, false, 'failed'],
  ] as const)(
    '%s dan %s (callback: %s) menghasilkan %s',
    (transaction, order, accepted, expected) => {
      const state = getPaymentState(
        transaction,
        order,
        accepted,
        pending === 'ARRIVED_HOSPITAL' ? 'AMBULANCE' : undefined
      );
      expect(state).toBe(expected);
      expect(isFinalPaymentState(state)).toBe(
        expected !== 'pending' && expected !== 'confirming' && expected !== 'checking'
      );
    }
  );
});
