import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { Select } from '@/components/ui/Select';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { listAdminProviders, verifyAdminProvider } from './api';
import { AdminNavTabs } from './components/AdminNavTabs';
import { ProviderReviewModal } from './components/ProviderReviewModal';
import type { AdminProviderItem } from './types';

const verificationFilterOptions = [
  { value: '', label: 'Semua Status' },
  { value: 'PENDING', label: 'Menunggu' },
  { value: 'VERIFIED', label: 'Terverifikasi' },
  { value: 'REJECTED', label: 'Ditolak' },
];

const roleFilterOptions = [
  { value: '', label: 'Semua Profesi' },
  { value: 'DOCTOR', label: 'Dokter' },
  { value: 'NURSE', label: 'Perawat' },
  { value: 'PHYSIOTHERAPIST', label: 'Fisioterapis' },
];

export function ProviderApprovalTable() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selectedProvider, setSelectedProvider] = useState<AdminProviderItem | null>(
    null
  );
  const [actionError, setActionError] = useState<{
    message: string;
    requestId?: string;
  } | null>(null);

  const providersQuery = useQuery({
    queryKey: ['adminProviders', userId, statusFilter, roleFilter, page],
    queryFn: () =>
      listAdminProviders({
        verification_status: statusFilter || undefined,
        role: roleFilter || undefined,
        page,
        limit: 10,
      }),
  });

  const verifyMutation = useMutation({
    mutationFn: ({
      providerId,
      status,
      reason,
    }: {
      providerId: string;
      status: 'VERIFIED' | 'REJECTED';
      reason?: string;
    }) =>
      verifyAdminProvider(providerId, {
        status,
        rejection_reason: reason ?? null,
      }),
    onSuccess: () => {
      setActionError(null);
      setSelectedProvider(null);
      void queryClient.invalidateQueries({ queryKey: ['adminProviders'] });
      void queryClient.invalidateQueries({ queryKey: ['adminMetrics'] });
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiError
          ? { message: err.message, requestId: err.requestId }
          : { message: 'Gagal memperbarui status verifikasi tenaga medis.' }
      );
    },
  });

  const columns: ColumnDef<AdminProviderItem>[] = [
    { header: 'Nama', accessorKey: 'full_name', sortable: true },
    { header: 'Profesi', accessorKey: 'role' },
    { header: 'No. STR', accessorKey: 'str_number' },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.verification_status} />,
    },
    {
      header: 'Aksi',
      align: 'right',
      cell: (row) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => setSelectedProvider(row)}
          leftIcon={<FileCheck className="w-3.5 h-3.5" />}
        >
          Tinjau Berkas
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <AdminNavTabs />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            Verifikasi Tenaga Medis
          </h1>
          <p className="text-xs text-text-muted">
            Periksa kelengkapan STR serta SIP mitra sebelum menyetujui praktik
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="w-40">
            <Select
              id="admin-provider-status-filter"
              aria-label="Filter status verifikasi"
              sizeVariant="sm"
              options={verificationFilterOptions}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="w-40">
            <Select
              id="admin-provider-role-filter"
              aria-label="Filter profesi mitra"
              sizeVariant="sm"
              options={roleFilterOptions}
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>
      </div>

      {actionError && (
        <ErrorState
          title="Gagal Memverifikasi Tenaga Medis"
          description={actionError.message}
          requestId={actionError.requestId}
        />
      )}

      {providersQuery.error ? (
        <ErrorState
          title="Gagal Memuat Daftar Tenaga Medis"
          description={
            providersQuery.error instanceof ApiError
              ? providersQuery.error.message
              : 'Daftar verifikasi mitra tidak dapat dimuat.'
          }
          requestId={
            providersQuery.error instanceof ApiError
              ? providersQuery.error.requestId
              : undefined
          }
          onRetry={() => void providersQuery.refetch()}
        />
      ) : (
        <DataTable
          data={providersQuery.data?.data ?? []}
          columns={columns}
          isLoading={providersQuery.isLoading}
          totalItems={providersQuery.data?.meta.total_records ?? 0}
          currentPage={page}
          pageSize={10}
          onPageChange={setPage}
          emptyMessage="Tidak ada tenaga medis dalam antrean verifikasi."
          ariaLabel="Tabel verifikasi tenaga medis"
        />
      )}

      <ProviderReviewModal
        key={selectedProvider?.id || 'none'}
        provider={selectedProvider}
        isSubmitting={verifyMutation.isPending}
        onClose={() => setSelectedProvider(null)}
        onVerify={(providerId, status, reason) =>
          verifyMutation.mutate({ providerId, status, reason })
        }
      />
    </div>
  );
}
export default ProviderApprovalTable;
