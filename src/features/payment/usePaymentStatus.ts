import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { apiClient, ApiError } from '@/lib/apiClient';
import {
  readPaymentMarker,
  writePaymentMarker,
  type PaymentMarker,
} from '@/lib/paymentSession';
import { useAuthStore } from '@/stores/authStore';
import {
  getPaymentState,
  isFinalPaymentState,
  paymentAcceptedKey,
  paymentStatusKey,
  type PaymentState,
} from './paymentStatus';
import type { PaymentModalItem, PaymentRecord } from './types';

type PaymentSeed = Pick<
  PaymentModalItem,
  'order_id' | 'transaction_status' | 'initial_status' | 'service_type' | 'expiry_time'
>;
type PaymentWatch = 'modal' | 'background' | 'invoice' | 'passive';

interface PaymentStatusResult {
  data: PaymentRecord | null | undefined;
  state: PaymentState;
  delayed: boolean;
  error: Error | null;
  refresh: () => void;
  recheck: () => void;
  canPay: boolean;
  canPayNow: (reopen?: boolean) => boolean;
  linkOpened: boolean;
  canReopenLink: boolean;
  slowConfirmation: boolean;
  accept: () => void;
  markLinkOpened: () => void;
}

const progressOrder = ['refunded', 'requiresRefund', 'confirmed'] as const;

function pendingDeadline(seed: PaymentSeed, data?: PaymentRecord | null) {
  const transaction = data ? data.transaction_status : seed.transaction_status;
  return transaction?.toUpperCase() === 'PENDING'
    ? Date.parse(data?.expiry_time || seed.expiry_time || '')
    : NaN;
}

function orderNotPayable(seed: PaymentSeed, data?: PaymentRecord | null) {
  return (
    (seed.initial_status &&
      getPaymentState(
        'PENDING',
        seed.initial_status,
        false,
        seed.service_type ?? data?.service_type
      ) !== 'pending') ||
    (data?.target_status &&
      getPaymentState(
        'PENDING',
        data.target_status,
        false,
        data.service_type ?? seed.service_type
      ) !== 'pending')
  );
}

function paymentDeadline(
  seed: PaymentSeed,
  data: PaymentRecord | null | undefined,
  state: PaymentState
) {
  return (state === 'pending' || state === 'checking') && !orderNotPayable(seed, data)
    ? pendingDeadline(seed, data)
    : NaN;
}
const denied = (error: unknown) =>
  error instanceof ApiError && (error.statusCode === 401 || error.statusCode === 403);

function usePaymentDeadline(deadline: number) {
  const subscribe = useCallback(
    (listener: () => void) => {
      if (!Number.isFinite(deadline) || deadline <= Date.now()) return () => {};
      const timer = setTimeout(listener, deadline - Date.now());
      return () => clearTimeout(timer);
    },
    [deadline]
  );
  return useSyncExternalStore(
    subscribe,
    () => deadline <= Date.now(),
    () => false
  );
}

function resolvePayment(
  seed: PaymentSeed,
  data?: PaymentRecord | null,
  marker?: PaymentMarker | null,
  remembered?: PaymentState
): PaymentState {
  const accepted = marker?.acceptedAt !== undefined;
  const initial = getPaymentState(
    seed.transaction_status,
    seed.initial_status,
    accepted,
    seed.service_type
  );
  const checked = data
    ? getPaymentState(
        data.transaction_status,
        data.target_status,
        accepted,
        data.service_type ?? seed.service_type
      )
    : initial;
  const progress = progressOrder.find(
    (state) => state === checked || state === initial || state === remembered
  );
  if (progress) return progress;
  const state =
    ((checked === 'pending' || checked === 'checking') && initial === 'confirming') ||
    (checked === 'pending' && isFinalPaymentState(initial))
      ? initial
      : checked;
  return state === 'pending' && (marker?.linkOpened || orderNotPayable(seed, data))
    ? 'checking'
    : state;
}

function relatedKeys(userId: string | null, data: PaymentRecord, seed: PaymentSeed) {
  const keys: unknown[][] = [['myPayments', userId]];
  switch (data.service_type || seed.service_type) {
    case 'BOOKING':
      keys.push(['providerSlots'], ['providerBookings']);
      break;
    case 'CONSULTATION':
      keys.push(['myConsultations', userId]);
      if (data.consultation_id) keys.push(['consultation', userId, data.consultation_id]);
      break;
    case 'AMBULANCE':
      keys.push(['myAmbulanceRequests', userId]);
      if (data.ambulance_request_id)
        keys.push(['ambulanceDetail', userId, data.ambulance_request_id]);
      break;
  }
  return keys;
}

export function usePaymentStatus(
  seed: PaymentSeed,
  watch: PaymentWatch,
  onPaymentSettled?: () => void
): PaymentStatusResult {
  const client = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const orderId = seed.order_id;
  const queryKey = paymentStatusKey(userId, orderId);
  const markerKey = paymentAcceptedKey(userId, orderId);
  const { data: remembered } = useQuery<PaymentState>({
    queryKey: ['paymentProgress', userId, orderId],
    queryFn: skipToken,
  });
  const { data: marker } = useQuery<PaymentMarker | null>({
    queryKey: markerKey,
    queryFn: skipToken,
    initialData: () =>
      userId && orderId ? readPaymentMarker(userId, orderId) : undefined,
    gcTime: 86_400_000,
  });
  const watchStartedAt = useState(Date.now)[0];
  const acceptedPendingDeadline = (data?: PaymentRecord | null) =>
    marker?.acceptedAt !== undefined && data ? pendingDeadline(seed, data) : NaN;
  const query = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      try {
        return await apiClient.get<PaymentRecord>(
          `/api/v1/payments/${encodeURIComponent(orderId)}`,
          { signal, maxRetries: 0 }
        );
      } catch (error) {
        if (watch === 'invoice' && error instanceof ApiError && error.statusCode === 404)
          return null;
        throw error;
      }
    },
    enabled: (q) => {
      if (!orderId || watch === 'passive' || denied(q.state.error)) return false;
      const current = resolvePayment(seed, q.state.data, marker, remembered);
      if (paymentDeadline(seed, q.state.data, current) <= Date.now()) return false;
      if (watch === 'modal' && (current === 'confirmed' || current === 'requiresRefund'))
        return true;
      return (
        !isFinalPaymentState(current) &&
        (watch === 'modal' ||
          watch === 'invoice' ||
          current === 'confirming' ||
          current === 'checking')
      );
    },
    retry: false,
    refetchOnMount: (q) => {
      const current = resolvePayment(seed, q.state.data, marker, remembered);
      return watch === 'modal' &&
        (current === 'confirmed' || current === 'requiresRefund')
        ? 'always'
        : true;
    },
    refetchOnWindowFocus: watch === 'modal' && marker?.linkOpened ? 'always' : false,
    refetchOnReconnect: false,
    refetchInterval: (q) => {
      const current = resolvePayment(seed, q.state.data, marker, remembered);
      if (
        isFinalPaymentState(current) ||
        denied(q.state.error) ||
        paymentDeadline(seed, q.state.data, current) <= Date.now()
      )
        return false;
      if (watch === 'invoice') {
        if (!q.state.data) return 10_000;
        if (current === 'pending') return false;
      }
      if (acceptedPendingDeadline(q.state.data) <= Date.now()) return 60_000;
      return Date.now() - (marker?.acceptedAt ?? watchStartedAt) >= 60_000
        ? 10_000
        : 3_000;
    },
  });

  const { data, error, refetch, dataUpdatedAt, errorUpdatedAt } = query;
  const current = resolvePayment(seed, data, marker, remembered);
  const expiry = paymentDeadline(seed, data, current);
  const expired = usePaymentDeadline(expiry);
  const slowConfirmation = usePaymentDeadline(acceptedPendingDeadline(data));
  const final = isFinalPaymentState(current);
  const state: PaymentState = expired && !final ? 'expired' : current;
  const delayed = usePaymentDeadline(
    current === 'confirming' ? (marker?.acceptedAt ?? watchStartedAt) + 120_000 : NaN
  );

  useEffect(() => {
    if (!orderId || watch === 'passive' || state !== 'expired' || denied(error)) return;
    if (Math.max(dataUpdatedAt, errorUpdatedAt) < expiry)
      void refetch({ cancelRefetch: false });
  }, [dataUpdatedAt, error, errorUpdatedAt, expiry, orderId, refetch, state, watch]);

  useEffect(() => {
    if (
      !orderId ||
      current === remembered ||
      !progressOrder.some((state) => state === current)
    )
      return;
    client.setQueryData<PaymentState>(['paymentProgress', userId, orderId], (previous) =>
      progressOrder.find((state) => state === previous || state === current)
    );
  }, [client, current, orderId, remembered, userId]);

  useEffect(() => {
    if (!final || !marker) return;
    if (userId) writePaymentMarker(userId, orderId, null);
    client.setQueryData(paymentAcceptedKey(userId, orderId), null);
  }, [client, final, marker, orderId, userId]);

  const result = data && final ? current : null;
  const service = seed.service_type;
  useEffect(() => {
    if (!result || !data || watch === 'passive') return;
    for (const key of relatedKeys(userId, data, {
      order_id: orderId,
      service_type: service,
    })) {
      void client.invalidateQueries({ queryKey: key });
    }
  }, [client, data, orderId, result, service, userId, watch]);

  useEffect(() => {
    if (result === 'confirmed') onPaymentSettled?.();
  }, [onPaymentSettled, result]);

  const refresh = () => void refetch({ cancelRefetch: false });
  const recheck = () => void client.invalidateQueries({ queryKey, exact: true });
  const mark = (next: PaymentMarker) => {
    if ((useAuthStore.getState().user?.id ?? null) !== userId) return;
    const previous = client.getQueryData<PaymentMarker | null>(markerKey);
    if (
      isFinalPaymentState(
        resolvePayment(
          seed,
          client.getQueryData<PaymentRecord | null>(queryKey),
          previous,
          client.getQueryData<PaymentState>(['paymentProgress', userId, orderId])
        )
      )
    )
      return;
    const combined = { ...previous, ...next };
    if (userId) writePaymentMarker(userId, orderId, combined);
    client.setQueryData(markerKey, combined);
  };
  const canPayNow = (reopen = false) => {
    const latest = client.getQueryState<PaymentRecord | null>(queryKey);
    const latestMarker = client.getQueryData<PaymentMarker | null>(markerKey);
    const latestState = resolvePayment(
      seed,
      latest?.data,
      reopen ? { ...latestMarker, linkOpened: false } : latestMarker,
      client.getQueryData<PaymentState>(['paymentProgress', userId, orderId])
    );
    return (
      (useAuthStore.getState().user?.id ?? null) === userId &&
      !latest?.error &&
      latestState === 'pending' &&
      !(paymentDeadline(seed, latest?.data, latestState) <= Date.now())
    );
  };

  return {
    data,
    state,
    delayed,
    error,
    refresh,
    recheck,
    canPayNow,
    canPay: state === 'pending' && !error,
    linkOpened: marker?.linkOpened === true,
    slowConfirmation: current === 'confirming' && slowConfirmation,
    canReopenLink:
      !expired &&
      !error &&
      resolvePayment(seed, data, { ...marker, linkOpened: false }) === 'pending',
    accept: () => {
      mark({ acceptedAt: marker?.acceptedAt ?? Date.now() });
      recheck();
    },
    markLinkOpened: () => mark({ linkOpened: true }),
  };
}
