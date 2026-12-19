import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, Phone, Truck, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PaymentModal } from '@/features/payment/PaymentModal';
import type { PaymentModalItem } from '@/features/payment/types';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import type { SystemStatus } from '@/types';
import { getAmbulanceRequestDetail, updateAmbulanceStatus } from './api';
import { AmbulanceMap } from './components/AmbulanceMap';
import type { AmbulancePostServicePayment } from './types';
import { useAmbulanceSocket } from './useAmbulanceSocket';

interface AmbulanceTrackingPageProps {
  requestId: string;
}

export function AmbulanceTrackingPage({ requestId }: AmbulanceTrackingPageProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const [livePosition, setLivePosition] = useState<{
    latitude: number;
    longitude: number;
    eta?: number | null;
  } | null>(null);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [liveFare, setLiveFare] = useState<number | null>(null);
  const [livePayment, setLivePayment] = useState<AmbulancePostServicePayment | null>(
    null
  );
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  const detailQuery = useQuery({
    queryKey: ['ambulanceDetail', userId, requestId],
    enabled: Boolean(requestId),
    queryFn: () => getAmbulanceRequestDetail(requestId),
  });

  const socket = useAmbulanceSocket({
    requestId,
    enabled: Boolean(requestId),
    onLocationUpdated: (ev) => {
      setLivePosition({
        latitude: ev.latitude,
        longitude: ev.longitude,
        eta: ev.estimated_arrival_minutes ?? null,
      });
    },
    onStatusUpdated: (ev) => {
      setLiveStatus(ev.current_status);
      if (ev.total_fare !== undefined) {
        setLiveFare(Number(ev.total_fare));
      }
      if (ev.payment_details) {
        setLivePayment(ev.payment_details);
      }
      void queryClient.invalidateQueries({
        queryKey: ['ambulanceDetail', userId, requestId],
      });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => updateAmbulanceStatus(requestId, 'CANCELLED'),
    onSuccess: (res) => {
      setLiveStatus(res.current_status);
      void queryClient.invalidateQueries({
        queryKey: ['ambulanceDetail', userId, requestId],
      });
    },
  });

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-80 w-full rounded-card" />
      </div>
    );
  }

  if (detailQuery.error || !detailQuery.data) {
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
  const activeStatus = liveStatus || req.status;
  const totalFare = liveFare ?? Number(req.total_fare || 0);
  const fleetLat = livePosition?.latitude ?? req.fleet?.current_latitude;
  const fleetLng = livePosition?.longitude ?? req.fleet?.current_longitude;
  const etaMinutes = livePosition?.eta ?? req.fleet?.estimated_arrival_minutes ?? null;
  const canCancel =
    activeStatus === 'FLEET_ASSIGNED' || activeStatus === 'EN_ROUTE_PICKUP';

  const modalPayment: PaymentModalItem | null = livePayment
    ? {
        order_id: livePayment.order_id,
        reference_code: req.request_code,
        total_amount: Number(livePayment.gross_amount),
        snap_token: livePayment.snap_token,
        redirect_url: livePayment.redirect_url,
        service_type: 'AMBULANCE',
        initial_status: 'PENDING_PAYMENT',
      }
    : null;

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
          <StatusBadge status={(activeStatus as SystemStatus) || 'SEARCHING_FLEET'} />
          <span className="text-xs text-text-muted">
            {socket.isConnected ? 'Siaran Langsung Aktif' : 'Menghubungkan...'}
          </span>
        </div>
      </div>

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
            {modalPayment && (
              <Button
                size="sm"
                variant="primary"
                onClick={() => setIsPaymentOpen(true)}
                leftIcon={<CreditCard className="w-3.5 h-3.5" />}
              >
                Bayar Tagihan Ambulans
              </Button>
            )}
            {(activeStatus === 'ARRIVED_HOSPITAL' || activeStatus === 'COMPLETED') && (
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
        onPaymentSettled={() => {
          void queryClient.invalidateQueries({ queryKey: ['myPayments'] });
        }}
      />
    </div>
  );
}
export default AmbulanceTrackingPage;
