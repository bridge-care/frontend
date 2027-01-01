import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, Navigation, Truck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import type { SystemStatus } from '@/types';
import {
  listAmbulanceRequests,
  submitDriverLocation,
  updateAmbulanceStatus,
} from './api';
import { AmbulanceMap } from './components/AmbulanceMap';
import { JAKARTA_SIMULATOR_ROUTE } from './constants';
import type { AmbulancePostServicePayment, AmbulanceRequestItem } from './types';

const NEXT_STAGE: Record<string, { nextStatus: string; label: string }> = {
  FLEET_ASSIGNED: { nextStatus: 'EN_ROUTE_PICKUP', label: 'Berangkat Menuju Pasien' },
  EN_ROUTE_PICKUP: { nextStatus: 'ON_SCENE', label: 'Tiba di Lokasi Jemput' },
  ON_SCENE: { nextStatus: 'EN_ROUTE_HOSPITAL', label: 'Bawa Pasien ke RS' },
  EN_ROUTE_HOSPITAL: {
    nextStatus: 'ARRIVED_HOSPITAL',
    label: 'Tiba di Rumah Sakit',
  },
};

export function DriverCompanionConsole() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const [simIndex, setSimIndex] = useState(0);
  const [lat, setLat] = useState(String(JAKARTA_SIMULATOR_ROUTE[0][0]));
  const [lng, setLng] = useState(String(JAKARTA_SIMULATOR_ROUTE[0][1]));
  const [lastSentAt, setLastSentAt] = useState('');
  const [generatedInvoice, setGeneratedInvoice] =
    useState<AmbulancePostServicePayment | null>(null);
  const [actionError, setActionError] = useState<{
    message: string;
    requestId?: string;
  } | null>(null);

  const requestsQuery = useQuery({
    queryKey: ['driverAmbulanceRequests', userId],
    queryFn: () => listAmbulanceRequests({ limit: 10 }),
  });

  const locationMutation = useMutation({
    mutationFn: ({ nextLat, nextLng }: { nextLat: number; nextLng: number }) =>
      submitDriverLocation(nextLat, nextLng),
    onSuccess: (res) => {
      setActionError(null);
      setLastSentAt(res.recorded_at);
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiError
          ? { message: err.message, requestId: err.requestId }
          : { message: 'Gagal mengirim telemetri GPS.' }
      );
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: string }) =>
      updateAmbulanceStatus(id, nextStatus),
    onSuccess: (res) => {
      setActionError(null);
      if (res.payment_details) {
        setGeneratedInvoice(res.payment_details);
      }
      void queryClient.invalidateQueries({ queryKey: ['driverAmbulanceRequests'] });
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiError
          ? { message: err.message, requestId: err.requestId }
          : { message: 'Gagal memperbarui status perjalanan ambulans.' }
      );
    },
  });

  const requests: AmbulanceRequestItem[] = requestsQuery.data?.data ?? [];
  const activeTask = requests.find((r) => NEXT_STAGE[r.status]) || requests[0];

  const handleSimulateRouteStep = () => {
    const point = JAKARTA_SIMULATOR_ROUTE[simIndex % JAKARTA_SIMULATOR_ROUTE.length];
    setLat(String(point[0]));
    setLng(String(point[1]));
    setSimIndex((prev) => prev + 1);
    locationMutation.mutate({ nextLat: point[0], nextLng: point[1] });
  };

  if (requestsQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-72 w-full rounded-card" />
      </div>
    );
  }

  if (requestsQuery.error) {
    return (
      <ErrorState
        title="Gagal Memuat Tugas Pengemudi"
        description={
          requestsQuery.error instanceof ApiError
            ? requestsQuery.error.message
            : 'Daftar penugasan ambulans tidak dapat dimuat.'
        }
        requestId={
          requestsQuery.error instanceof ApiError
            ? requestsQuery.error.requestId
            : undefined
        }
        onRetry={() => void requestsQuery.refetch()}
      />
    );
  }

  const nextAction = activeTask ? NEXT_STAGE[activeTask.status] : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">
          Konsol Pengemudi Ambulans
        </h1>
        <p className="text-xs text-text-muted">
          Perbarui telemetri koordinat GPS dan tahapan layanan pengantaran darurat
        </p>
      </div>

      {actionError && (
        <ErrorState
          title="Kendala Operasi Pengemudi"
          description={actionError.message}
          requestId={actionError.requestId}
        />
      )}

      {!activeTask ? (
        <EmptyState
          title="Belum Ada Penugasan Aktif"
          description="Saat ada panggilan ambulans masuk ke unit Anda, rincian rute akan tampil di layar ini."
          icon={<Truck className="w-8 h-8 text-text-muted" />}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AmbulanceMap
            center={[activeTask.pickup_latitude, activeTask.pickup_longitude]}
            pickupLocation={{
              latitude: activeTask.pickup_latitude,
              longitude: activeTask.pickup_longitude,
              label: activeTask.pickup_address,
            }}
            fleets={[
              {
                id: activeTask.assigned_fleet_id || 'unit-saya',
                label: 'Unit Saya',
                latitude: Number(lat) || activeTask.pickup_latitude,
                longitude: Number(lng) || activeTask.pickup_longitude,
                status: activeTask.status,
              },
            ]}
            activeStatus={activeTask.status}
            heightClassName="h-80"
          />

          <div className="bg-surface-card border border-surface-border rounded-card p-5 space-y-4 shadow-xs text-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-sm text-text-main">
                {activeTask.request_code}
              </span>
              <StatusBadge
                status={(activeTask.status as SystemStatus) || 'FLEET_ASSIGNED'}
              />
            </div>

            <div className="space-y-1 text-text-muted">
              <p className="text-text-main font-medium">{activeTask.pickup_address}</p>
              <p>
                RS Tujuan: {activeTask.destination_hospital_name || 'Rumah Sakit Umum'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-surface-border">
              <Input
                id="driver-gps-lat"
                type="number"
                step="any"
                sizeVariant="sm"
                label="Lintang GPS"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
              />
              <Input
                id="driver-gps-lng"
                type="number"
                step="any"
                sizeVariant="sm"
                label="Bujur GPS"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!nextAction}
                isLoading={locationMutation.isPending}
                onClick={() =>
                  locationMutation.mutate({
                    nextLat: Number(lat),
                    nextLng: Number(lng),
                  })
                }
                leftIcon={<MapPin className="w-3.5 h-3.5" />}
              >
                Kirim Koordinat GPS
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!nextAction}
                isLoading={locationMutation.isPending}
                onClick={handleSimulateRouteStep}
                leftIcon={<Navigation className="w-3.5 h-3.5" />}
              >
                Kirim Titik GPS Simulasi
              </Button>
            </div>
            {lastSentAt && (
              <p className="text-[11px] text-success-700">
                Telemetri terakhir terkirim:{' '}
                {new Date(lastSentAt).toLocaleTimeString('id-ID')}
              </p>
            )}

            {activeTask.status === 'ARRIVED_HOSPITAL' && (
              <div className="pt-3 border-t border-surface-border">
                <div className="p-3 rounded-control bg-warning-50 border border-warning-200 text-warning-800 space-y-1">
                  <p className="font-semibold">Menunggu Pelunasan Tagihan Pasien</p>
                  <p>
                    Penugasan selesai otomatis setelah pembayaran terverifikasi oleh
                    Midtrans.
                  </p>
                </div>
              </div>
            )}

            {nextAction && (
              <div className="pt-3 border-t border-surface-border">
                <Button
                  type="button"
                  variant="primary"
                  className="w-full"
                  isLoading={statusMutation.isPending}
                  onClick={() =>
                    statusMutation.mutate({
                      id: activeTask.id,
                      nextStatus: nextAction.nextStatus,
                    })
                  }
                >
                  {nextAction.label}
                </Button>
              </div>
            )}

            {generatedInvoice && (
              <div className="p-3 rounded-control bg-success-50 border border-success-200 text-success-800 space-y-1">
                <p className="font-bold">Tagihan Pasca-Layanan Diterbitkan</p>
                <p className="font-mono">{generatedInvoice.order_id}</p>
                <p>
                  Total Tarif: Rp{' '}
                  {Number(generatedInvoice.gross_amount).toLocaleString('id-ID')}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
export default DriverCompanionConsole;
