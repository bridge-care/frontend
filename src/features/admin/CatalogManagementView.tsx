import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, PowerOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { ServiceCatalogItem } from '@/features/booking/types';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import {
  createAdminService,
  deactivateAdminService,
  listAdminServices,
  updateAdminService,
} from './api';
import { AdminNavTabs } from './components/AdminNavTabs';
import { ServiceFormModal } from './components/ServiceFormModal';
import type { AdminUpsertServicePayload } from './types';

export function CatalogManagementView() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ServiceCatalogItem | null>(null);
  const [actionError, setActionError] = useState<{
    message: string;
    requestId?: string;
  } | null>(null);

  const servicesQuery = useQuery({
    queryKey: ['adminServices', userId],
    queryFn: listAdminServices,
  });

  const saveMutation = useMutation({
    mutationFn: (payload: AdminUpsertServicePayload) =>
      editingItem
        ? updateAdminService(editingItem.id, payload)
        : createAdminService(payload),
    onSuccess: () => {
      setActionError(null);
      setModalOpen(false);
      setEditingItem(null);
      void queryClient.invalidateQueries({ queryKey: ['adminServices'] });
      void queryClient.invalidateQueries({ queryKey: ['serviceCatalogs'] });
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiError
          ? { message: err.message, requestId: err.requestId }
          : { message: 'Gagal menyimpan layanan katalog.' }
      );
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => deactivateAdminService(id),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['adminServices'] });
      void queryClient.invalidateQueries({ queryKey: ['serviceCatalogs'] });
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiError
          ? { message: err.message, requestId: err.requestId }
          : { message: 'Gagal menonaktifkan layanan katalog.' }
      );
    },
  });

  const columns: ColumnDef<ServiceCatalogItem>[] = [
    { header: 'Nama Layanan', accessorKey: 'service_name', sortable: true },
    { header: 'Kategori', accessorKey: 'category', sortable: true },
    {
      header: 'Tarif Dasar',
      align: 'right',
      cell: (row) => `Rp ${Number(row.base_rate).toLocaleString('id-ID')}`,
    },
    {
      header: 'Status',
      cell: (row) => (
        <StatusBadge
          status={row.is_active ? 'AVAILABLE' : 'OFF_DUTY'}
          customLabel={row.is_active ? 'Aktif' : 'Nonaktif'}
        />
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
              setEditingItem(row);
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
            Manajemen Katalog Layanan
          </h1>
          <p className="text-xs text-text-muted">
            Kelola tindakan home care, kategori layanan, dan tarif dasar
          </p>
        </div>

        <Button
          size="sm"
          variant="primary"
          onClick={() => {
            setEditingItem(null);
            setModalOpen(true);
          }}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Tambah Layanan
        </Button>
      </div>

      {actionError && (
        <ErrorState
          title="Kendala Katalog Layanan"
          description={actionError.message}
          requestId={actionError.requestId}
        />
      )}

      {servicesQuery.error ? (
        <ErrorState
          title="Gagal Memuat Katalog Admin"
          description={
            servicesQuery.error instanceof ApiError
              ? servicesQuery.error.message
              : 'Daftar layanan tidak dapat dimuat.'
          }
          requestId={
            servicesQuery.error instanceof ApiError
              ? servicesQuery.error.requestId
              : undefined
          }
          onRetry={() => void servicesQuery.refetch()}
        />
      ) : (
        <DataTable
          data={servicesQuery.data ?? []}
          columns={columns}
          isLoading={servicesQuery.isLoading}
          emptyMessage="Belum ada entri katalog layanan."
          ariaLabel="Tabel manajemen katalog layanan"
        />
      )}

      <ServiceFormModal
        key={editingItem?.id || (modalOpen ? 'new' : 'closed')}
        isOpen={modalOpen}
        editingItem={editingItem}
        isSaving={saveMutation.isPending}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onSubmit={(payload) => saveMutation.mutate(payload)}
      />
    </div>
  );
}
export default CatalogManagementView;
