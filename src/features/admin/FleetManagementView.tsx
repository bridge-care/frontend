import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, PowerOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { AmbulanceFleetStatus } from '@/features/ambulance/types';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import type { SystemStatus } from '@/types';
import {
  createAdminFleet,
  deactivateAdminFleet,
  listAdminFleets,
  updateAdminFleet,
} from './api';
import { AdminNavTabs } from './components/AdminNavTabs';
import { FleetFormModal } from './components/FleetFormModal';
import type { AdminCreateFleetPayload } from './types';

export function FleetManagementView() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFleet, setEditingFleet] = useState<AmbulanceFleetStatus | null>(null);
  const [actionError, setActionError] = useState<{
    message: string;
    requestId?: string;
  } | null>(null);

  const fleetsQuery = useQuery({
    queryKey: ['adminFleets', userId],
    queryFn: listAdminFleets,
  });

  const knownDrivers = useMemo(() => {
    const map = new Map<string, string>();
    for (const f of fleetsQuery.data ?? []) {
      if (f.driver_id && !map.has(f.driver_id)) {
        map.set(f.driver_id, f.driver_name || 'Pengemudi');
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [fleetsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: (payload: AdminCreateFleetPayload) =>
      editingFleet
        ? updateAdminFleet(editingFleet.id, {
            vehicle_plate_number: payload.vehicle_plate_number,
            model_name: payload.model_name,
            driver_id: payload.driver_id,
            operational_status: payload.operational_status,
          })
        : createAdminFleet(payload),
    onSuccess: () => {
      setActionError(null);
      setModalOpen(false);
      setEditingFleet(null);
      void queryClient.invalidateQueries({ queryKey: ['adminFleets'] });
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiError
          ? { message: err.message, requestId: err.requestId }
          : { message: 'Gagal menyimpan data armada.' }
      );
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => deactivateAdminFleet(id),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['adminFleets'] });
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiError
          ? { message: err.message, requestId: err.requestId }
          : { message: 'Gagal menonaktifkan unit armada.' }
      );
    },
  });

  const columns: ColumnDef<AmbulanceFleetStatus>[] = [
    { header: 'Pelat Nomor', accessorKey: 'vehicle_plate_number', sortable: true },
    { header: 'Model', accessorKey: 'model_name' },
    { header: 'Pengemudi', accessorKey: 'driver_name' },
    {
      header: 'Status Operasional',
      cell: (row) => (
        <StatusBadge status={(row.operational_status as SystemStatus) || 'AVAILABLE'} />
      ),
    },
    {
      header: 'Aksi',
      align: 'right',
      cell: (row) => (
        <div className="flex justify-end gap-1.5">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEditingFleet(row);
              setModalOpen(true);
            }}
            leftIcon={<Pencil className="w-3.5 h-3.5" />}
          >
            Ubah
          </Button>
          {row.is_active && (
            <Button
              size="sm"
              variant="ghost"
              isLoading={deactivateMutation.isPending}
              onClick={() => deactivateMutation.mutate(row.id)}
              leftIcon={<PowerOff className="w-3.5 h-3.5 text-danger-600" />}
            >
              Nonaktifkan
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <AdminNavTabs />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            Manajemen Armada Ambulans
          </h1>
          <p className="text-xs text-text-muted">
            Kelola unit ambulans, pelat nomor, penugasan pengemudi, dan kesiapan
            operasional
          </p>
        </div>

        <Button
          size="sm"
          variant="primary"
          onClick={() => {
            setEditingFleet(null);
            setModalOpen(true);
          }}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Tambah Armada
        </Button>
      </div>

      {actionError && (
        <ErrorState
          title="Kendala Manajemen Armada"
          description={actionError.message}
          requestId={actionError.requestId}
        />
      )}

      {fleetsQuery.error ? (
        <ErrorState
          title="Gagal Memuat Daftar Armada"
          description={
            fleetsQuery.error instanceof ApiError
              ? fleetsQuery.error.message
              : 'Data armada ambulans tidak dapat dimuat.'
          }
          requestId={
            fleetsQuery.error instanceof ApiError
              ? fleetsQuery.error.requestId
              : undefined
          }
          onRetry={() => void fleetsQuery.refetch()}
        />
      ) : (
        <DataTable
          data={fleetsQuery.data ?? []}
          columns={columns}
          isLoading={fleetsQuery.isLoading}
          emptyMessage="Belum ada unit armada ambulans."
          ariaLabel="Tabel manajemen armada ambulans"
        />
      )}

      <FleetFormModal
        key={editingFleet?.id || (modalOpen ? 'new' : 'closed')}
        isOpen={modalOpen}
        editingFleet={editingFleet}
        knownDrivers={knownDrivers}
        isSaving={saveMutation.isPending}
        onClose={() => {
          setModalOpen(false);
          setEditingFleet(null);
        }}
        onSubmit={(payload) => saveMutation.mutate(payload)}
      />
    </div>
  );
}
export default FleetManagementView;
