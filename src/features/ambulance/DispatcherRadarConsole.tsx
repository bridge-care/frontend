import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, Radio, Truck } from 'lucide-react';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import type { SystemStatus } from '@/types';
import { listAmbulanceFleets, listAmbulanceRequests } from './api';
import { AmbulanceMap, type MapFleetMarker } from './components/AmbulanceMap';
import type { AmbulanceFleetStatus, AmbulanceRequestItem } from './types';
import { useAmbulanceSocket } from './useAmbulanceSocket';

const fleetColumns: ColumnDef<AmbulanceFleetStatus>[] = [
  { header: 'Pelat Nomor', accessorKey: 'vehicle_plate_number', sortable: true },
  { header: 'Model', accessorKey: 'model_name' },
  { header: 'Pengemudi', accessorKey: 'driver_name' },
  {
    header: 'Status Unit',
    cell: (row) => (
      <StatusBadge status={(row.operational_status as SystemStatus) || 'AVAILABLE'} />
    ),
  },
];

export function DispatcherRadarConsole() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const [livePositions, setLivePositions] = useState<
    Record<string, { latitude: number; longitude: number; status?: string }>
  >({});

  const fleetsQuery = useQuery({
    queryKey: ['radarFleets', userId],
    queryFn: listAmbulanceFleets,
  });

  const requestsQuery = useQuery({
    queryKey: ['radarRequests', userId],
    queryFn: () => listAmbulanceRequests({ limit: 10 }),
  });

  const socket = useAmbulanceSocket({
    enabled: true,
    onLocationUpdated: (ev) => {
      setLivePositions((prev) => ({
        ...prev,
        [ev.fleet_id]: {
          latitude: ev.latitude,
          longitude: ev.longitude,
          status: ev.status,
        },
      }));
    },
    onStatusUpdated: () => {
      void queryClient.invalidateQueries({ queryKey: ['radarFleets'] });
      void queryClient.invalidateQueries({ queryKey: ['radarRequests'] });
    },
    onDispatchCreated: () => {
      void queryClient.invalidateQueries({ queryKey: ['radarFleets'] });
      void queryClient.invalidateQueries({ queryKey: ['radarRequests'] });
    },
  });

  const fleets = fleetsQuery.data ?? [];
  const requests: AmbulanceRequestItem[] = requestsQuery.data?.data ?? [];

  const markers: MapFleetMarker[] = fleets
    .map((f): MapFleetMarker | null => {
      const live = livePositions[f.id];
      const lat = live?.latitude ?? f.latitude;
      const lng = live?.longitude ?? f.longitude;
      if (lat === null || lat === undefined || lng === null || lng === undefined) {
        return null;
      }
      return {
        id: f.id,
        label: f.vehicle_plate_number,
        latitude: lat,
        longitude: lng,
        status: live?.status || f.operational_status,
      };
    })
    .filter((item): item is MapFleetMarker => item !== null);

  const availableCount = fleets.filter(
    (f) => f.operational_status === 'AVAILABLE'
  ).length;
  const dispatchedCount = fleets.filter(
    (f) => f.operational_status === 'DISPATCHED'
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            Radar Armada Ambulans
          </h1>
          <p className="text-xs text-text-muted">
            Pemantauan posisi langsung armada ambulans dan penugasan darurat DKI Jakarta
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-700">
          <Radio className="w-4 h-4" />
          {socket.isConnected ? 'Radar Terhubung' : 'Menghubungkan Radar...'}
        </span>
      </div>

      {(fleetsQuery.error || socket.error) && (
        <ErrorState
          title="Kendala Radar Armada"
          description={
            socket.error ||
            (fleetsQuery.error instanceof ApiError
              ? fleetsQuery.error.message
              : 'Data armada ambulans tidak dapat dimuat.')
          }
          requestId={
            fleetsQuery.error instanceof ApiError
              ? fleetsQuery.error.requestId
              : undefined
          }
          onRetry={() => void fleetsQuery.refetch()}
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Armada Siaga"
          value={availableCount}
          icon={<Truck className="w-5 h-5" />}
        />
        <StatCard
          title="Armada Bertugas"
          value={dispatchedCount}
          icon={<Activity className="w-5 h-5" />}
        />
        <StatCard
          title="Panggilan Terdaftar"
          value={requests.length}
          icon={<Radio className="w-5 h-5" />}
        />
      </div>

      <AmbulanceMap fleets={markers} heightClassName="h-96" />

      <DataTable
        data={fleets}
        columns={fleetColumns}
        isLoading={fleetsQuery.isLoading}
        emptyMessage="Belum ada unit armada terdaftar."
        ariaLabel="Daftar armada ambulans"
      />
    </div>
  );
}
export default DispatcherRadarConsole;
