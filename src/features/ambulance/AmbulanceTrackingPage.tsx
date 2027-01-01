import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, Phone, Truck, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PaymentModal } from '@/features/payment/PaymentModal';
import type { PaymentModalItem } from '@/features/payment/types';
import { usePaymentStatus } from '@/features/payment/usePaymentStatus';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import type { SystemStatus } from '@/types';
import { getAmbulanceRequestDetail, updateAmbulanceStatus } from './api';
import { AmbulanceMap } from './components/AmbulanceMap';
import type { AmbulancePostServicePayment, AmbulanceRequestDetail } from './types';
import { useAmbulanceSocket } from './useAmbulanceSocket';

interface AmbulanceTrackingPageProps {
  requestId: string;
}

export function AmbulanceTrackingPage({ requestId }: AmbulanceTrackingPageProps) {
  const userId = useAuthStore((state) => state.user?.id ?? null);
  return (
    <AmbulanceTracking
      key={JSON.stringify([userId, requestId])}
      requestId={requestId}
      userId={userId}
    />
  );
}

function AmbulanceTracking({
  requestId,
  userId,
}: AmbulanceTrackingPageProps & { userId: string | null }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isPatient = useAuthStore((state) => state.user?.role === 'PATIENT');
  const [livePosition, setLivePosition] = useState<{
    latitude: number;
    longitude: number;
    eta?: number | null;
  } | null>(null);
  const [livePayment, setLivePayment] = useState<AmbulancePostServicePayment | null>(
    null
  );
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  const socket = useAmbulanceSocket({
    requestId,
    enabled: Boolean(requestId),
    onLocationUpdated: (ev) => {
      if (ev.request_id !== requestId) return;
      setLivePosition({
        latitude: ev.latitude,
        longitude: ev.longitude,
        eta: ev.estimated_arrival_minutes ?? null,
      });
    },
    onStatusUpdated: (ev) => {
      if (ev.request_id !== requestId) return;
      if (ev.payment_details) setLivePayment(ev.payment_details);
      processStatus(ev.previous_status, ev.current_status, ev.total_fare);
    },
  });

  const refreshDetail = useCallback(
    async (afterFirstFetch: boolean) => {
      const queryKey = ['ambulanceDetail', userId, requestId];
      const detail = queryClient.getQueryState(queryKey);
      const firstFetchInProgress =
        detail?.data === undefined && detail?.fetchStatus === 'fetching';
      await queryClient.invalidateQueries({ queryKey });
      if (afterFirstFetch && firstFetchInProgress) {
        await queryClient.refetchQueries(
          { queryKey, type: 'active' },
          { cancelRefetch: false }
        );
      }
    },
    [queryClient, requestId, userId]
  );

  const processStatus = (from: string, status: string, fare: number | string) => {
    queryClient.setQueryData<AmbulanceRequestDetail>(
      ['ambulanceDetail', userId, requestId],
      (previous) =>
        previous && (previous.status === from || previous.status === status)
          ? { ...previous, status, total_fare: fare ?? previous.total_fare }
          : previous
    );
    return refreshDetail(true);
  };

  const wasConnected = useRef(socket.isConnected);
  useEffect(() => {
    if (socket.isConnected) void refreshDetail(!wasConnected.current);
    wasConnected.current = socket.isConnected;
  }, [refreshDetail, socket.isConnected]);

  const detailQuery = useQuery({
    queryKey: ['ambulanceDetail', userId, requestId],
    enabled: Boolean(requestId),
    queryFn: () => getAmbulanceRequestDetail(requestId),
    refetchInterval: (query) =>
      socket.isConnected ||
      (query.state.error instanceof ApiError &&
        [401, 403].includes(query.state.error.statusCode)) ||
      ['COMPLETED', 'REFUNDED', 'CANCELLED', 'NO_FLEET_AVAILABLE'].includes(
        query.state.data?.status ?? ''
      )
        ? false
        : 10_000,
  });
  const activeStatus = detailQuery.data?.status;
  const orderId = detailQuery.data ? `ORDER-${detailQuery.data.request_code}` : '';
  const invoice = usePaymentStatus(
    { order_id: orderId, initial_status: activeStatus, service_type: 'AMBULANCE' },
    isPatient && userId && activeStatus === 'ARRIVED_HOSPITAL' && !isPaymentOpen
      ? 'invoice'
      : 'passive'
  );

  const cancelMutation = useMutation({
    mutationFn: () => updateAmbulanceStatus(requestId, 'CANCELLED'),
    onSuccess: (res) =>
      processStatus(res.previous_status, res.current_status, res.total_fare),
  });

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-80 w-full rounded-card" />
      </div>
    );
  }

  if (!detailQuery.data) {
    return (
      <ErrorState
        title="Gagal Memuat Pelacakan Ambulans"
        description={
          detailQuery.error instanceof ApiError
            ? detailQuery.error.message
            : 'Data pelacakan ambulans tidak ditemukan.'
        }
        requestId={
          detailQuery.error instanceof ApiError ? detailQuery.error.requestId : undefined
        }
        onRetry={() => void detailQuery.refetch()}
      />
    );
  }

  const req = detailQuery.data;
  const paymentRecord = invoice.data;
  const displayedStatus =
    paymentRecord?.target_status &&
    ['REQUIRES_REFUND', 'REFUNDED', 'COMPLETED'].includes(paymentRecord.target_status) &&
    activeStatus === 'ARRIVED_HOSPITAL'
      ? paymentRecord.target_status
      : activeStatus;
  const totalFare = Number(paymentRecord?.gross_amount ?? req.total_fare ?? 0);
  const fleetLat = livePosition?.latitude ?? req.fleet?.current_latitude;
  const fleetLng = livePosition?.longitude ?? req.fleet?.current_longitude;
  const etaMinutes = livePosition?.eta ?? req.fleet?.estimated_arrival_minutes ?? null;
  const canCancel =
    activeStatus === 'FLEET_ASSIGNED' || activeStatus === 'EN_ROUTE_PICKUP';

  const canViewInvoice = [
    'ARRIVED_HOSPITAL',
    'COMPLETED',
    'REQUIRES_REFUND',
    'REFUNDED',
  ].includes(displayedStatus ?? '');
  const modalPayment: PaymentModalItem | null =
    isPatient && (livePayment || paymentRecord)
      ? {
          order_id: paymentRecord?.order_id ?? livePayment?.order_id ?? orderId,
          reference_code: req.request_code,
          total_amount: Number(
            paymentRecord?.gross_amount ?? livePayment?.gross_amount ?? totalFare
          ),
          snap_token: paymentRecord?.payment_token ?? livePayment?.snap_token ?? '',
          redirect_url: paymentRecord?.redirect_url ?? livePayment?.redirect_url ?? '',
          service_type: 'AMBULANCE',
          initial_status: displayedStatus,
          transaction_status: paymentRecord?.transaction_status,
          expiry_time: paymentRecord?.expiry_time,
        }
      : null;
  const canPay = displayedStatus === 'ARRIVED_HOSPITAL' && invoice.canPay;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            Pelacakan Ambulans {req.request_code}
          </h1>
          <p className="text-xs text-text-muted">{req.pickup_address}</p>
        </div>
        <div className="flex items-center gap-2">
          <span role="status">
            <StatusBadge
              status={(displayedStatus as SystemStatus) || 'SEARCHING_FLEET'}
            />
          </span>
          <span className="text-xs text-text-muted">
            {socket.isConnected ? 'Siaran Langsung Aktif' : 'Menghubungkan...'}
          </span>
        </div>
      </div>

      {detailQuery.error && (
        <ErrorState
          title="Status ambulans tidak dapat diperiksa"
          description="Status terakhir tetap ditampilkan."
          onRetry={() => void detailQuery.refetch()}
        />
      )}
      {socket.error && (
        <ErrorState title="Gangguan WebSocket Pelacakan" description={socket.error} />
      )}

      <AmbulanceMap
        center={[req.pickup_latitude, req.pickup_longitude]}
        pickupLocation={{
          latitude: req.pickup_latitude,
          longitude: req.pickup_longitude,
          label: req.pickup_address,
        }}
        fleets={
          fleetLat !== undefined && fleetLng !== undefined && req.fleet
            ? [
                {
                  id: req.fleet.fleet_id,
                  label: req.fleet.vehicle_plate_number,
                  latitude: fleetLat,
                  longitude: fleetLng,
                  status: activeStatus,
                },
              ]
            : []
        }
        etaMinutes={etaMinutes}
        activeStatus={activeStatus}
        activePlateNumber={req.fleet?.vehicle_plate_number}
        heightClassName="h-96"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {req.fleet && (
          <div className="bg-surface-card border border-surface-border rounded-card p-5 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-sm text-text-main">
              <Truck className="w-4 h-4 text-primary-600" />
              <span>Armada Terjadwal</span>
            </div>
            <p>
              Pelat Nomor:{' '}
              <span className="font-mono font-bold">
                {req.fleet.vehicle_plate_number}
              </span>
            </p>
            <p>Pengemudi: {req.fleet.driver_name}</p>
            <p className="flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-text-muted" />
              <span>{req.fleet.driver_phone}</span>
            </p>
          </div>
        )}

        <div className="bg-surface-card border border-surface-border rounded-card p-5 space-y-3 text-xs">
          <h3 className="font-bold text-sm text-text-main">Rincian Tagihan & Kendali</h3>
          <p className="text-sm font-bold text-primary-700">
            Total Tarif Ambulans: Rp {totalFare.toLocaleString('id-ID')}
          </p>
          <div role="status">
            {isPatient &&
              displayedStatus === 'ARRIVED_HOSPITAL' &&
              !modalPayment &&
              !invoice.error &&
              'Tagihan ambulans sedang disiapkan.'}
            {displayedStatus === 'REQUIRES_REFUND' &&
              'Pesanan tidak dapat dilanjutkan. Dana akan dikembalikan.'}
            {displayedStatus === 'REFUNDED' && 'Dana sudah dikembalikan.'}
          </div>
          {invoice.error && displayedStatus === 'ARRIVED_HOSPITAL' && (
            <ErrorState
              title="Tagihan tidak dapat dimuat"
              description="Coba muat kembali tagihan ambulans."
              onRetry={invoice.refresh}
            />
          )}
          <div className="flex flex-wrap gap-2">
            {canCancel && (
              <Button
                size="sm"
                variant="outline"
                isLoading={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate()}
                leftIcon={<XCircle className="w-3.5 h-3.5 text-danger-600" />}
              >
                Batalkan Panggilan
              </Button>
            )}
            {modalPayment && canViewInvoice && (
              <Button
                size="sm"
                variant="primary"
                onClick={() => setIsPaymentOpen(true)}
                leftIcon={<CreditCard className="w-3.5 h-3.5" />}
              >
                {canPay ? 'Bayar Tagihan Ambulans' : 'Lihat Tagihan Ambulans'}
              </Button>
            )}
            {isPatient && canViewInvoice && (
              <Button size="sm" variant="outline" onClick={() => navigate('/billing')}>
                Lihat di Riwayat Tagihan
              </Button>
            )}
          </div>
        </div>
      </div>

      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        payment={modalPayment}
      />
    </div>
  );
}
export default AmbulanceTrackingPage;
