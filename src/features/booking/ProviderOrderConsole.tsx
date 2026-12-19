import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import type { SystemStatus } from '@/types';
import { listBookings, updateBookingStatus } from './api';
import { BookingSummaryModal } from './BookingSummaryModal';
import { MedicalActionSummaryForm } from './MedicalActionSummaryForm';
import type { BookingStatusTransition, HomeCareBookingRecord } from './types';

const statusFilterOptions = [
  { value: '', label: 'Semua Status' },
  { value: 'CONFIRMED', label: 'Terkonfirmasi' },
  { value: 'IN_TRANSIT', label: 'Dalam Perjalanan' },
  { value: 'IN_SERVICE', label: 'Sedang Melayani' },
  { value: 'COMPLETED', label: 'Selesai' },
  { value: 'CANCELLED', label: 'Dibatalkan' },
];

export function ProviderOrderConsole() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState<{
    message: string;
    requestId?: string;
  } | null>(null);
  const [vitalsTarget, setVitalsTarget] = useState<HomeCareBookingRecord | null>(null);
  const [summaryTarget, setSummaryTarget] = useState<HomeCareBookingRecord | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['providerBookings', userId, statusFilter, page],
    queryFn: () => listBookings({ status: statusFilter || undefined, page, limit: 10 }),
  });

  const transitionMutation = useMutation({
    mutationFn: ({
      bookingId,
      nextStatus,
    }: {
      bookingId: string;
      nextStatus: BookingStatusTransition;
    }) => updateBookingStatus(bookingId, nextStatus),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['providerBookings'] });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setActionError({ message: err.message, requestId: err.requestId });
      } else {
        setActionError({ message: 'Gagal memperbarui status kunjungan.' });
      }
    },
  });

  const columns: ColumnDef<HomeCareBookingRecord>[] = [
    { header: 'Kode Reservasi', accessorKey: 'booking_code', sortable: true },
    {
      header: 'Jadwal Kunjungan',
      cell: (row) => (
        <span className="text-xs text-text-muted">
          {new Date(row.start_time).toLocaleString('id-ID', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      ),
    },
    { header: 'Alamat', accessorKey: 'service_address' },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={(row.status as SystemStatus) || 'CREATED'} />,
    },
    {
      header: 'Aksi Kunjungan',
      align: 'right',
      cell: (row) => (
        <div className="flex flex-wrap justify-end gap-1.5">
          {row.status === 'CONFIRMED' && (
            <>
              <Button
                size="sm"
                variant="primary"
                isLoading={transitionMutation.isPending}
                onClick={() =>
                  transitionMutation.mutate({
                    bookingId: row.id,
                    nextStatus: 'IN_TRANSIT',
                  })
                }
              >
                Berangkat
              </Button>
              <Button
                size="sm"
                variant="ghost"
                isLoading={transitionMutation.isPending}
                onClick={() =>
                  transitionMutation.mutate({
                    bookingId: row.id,
                    nextStatus: 'CANCELLED',
                  })
                }
              >
                Batalkan
              </Button>
            </>
          )}
          {row.status === 'IN_TRANSIT' && (
            <Button
              size="sm"
              variant="primary"
              isLoading={transitionMutation.isPending}
              onClick={() =>
                transitionMutation.mutate({
                  bookingId: row.id,
                  nextStatus: 'IN_SERVICE',
                })
              }
            >
              Mulai Layanan
            </Button>
          )}
          {row.status === 'IN_SERVICE' && (
            <Button
              size="sm"
              variant="primary"
              isLoading={transitionMutation.isPending}
              onClick={() =>
                transitionMutation.mutate({
                  bookingId: row.id,
                  nextStatus: 'COMPLETED',
                })
              }
            >
              Selesaikan
            </Button>
          )}
          {(row.status === 'IN_SERVICE' || row.status === 'COMPLETED') &&
            !row.action_summary && (
              <Button size="sm" variant="outline" onClick={() => setVitalsTarget(row)}>
                Catat Tanda Vital
              </Button>
            )}
          {row.action_summary && (
            <Button size="sm" variant="ghost" onClick={() => setSummaryTarget(row)}>
              Lihat Ringkasan
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            Konsol Kunjungan Tenaga Medis
          </h1>
          <p className="text-xs text-text-muted">
            Kelola tahapan perjalanan kunjungan dan pencatatan tanda vital pasien
          </p>
        </div>

        <div className="w-full sm:w-56">
          <Select
            id="provider-orders-status"
            aria-label="Filter status kunjungan"
            sizeVariant="sm"
            options={statusFilterOptions}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {actionError && (
        <ErrorState
          title="Transisi Status Gagal"
          description={actionError.message}
          requestId={actionError.requestId}
        />
      )}

      {error ? (
        <ErrorState
          title="Gagal Memuat Daftar Kunjungan"
          description={
            error instanceof ApiError
              ? error.message
              : 'Daftar kunjungan home care tidak dapat dimuat.'
          }
          requestId={error instanceof ApiError ? error.requestId : undefined}
          onRetry={() => void refetch()}
        />
      ) : (
        <DataTable
          data={data?.data ?? []}
          columns={columns}
          isLoading={isLoading}
          totalItems={data?.meta.total_records ?? 0}
          currentPage={page}
          pageSize={10}
          onPageChange={setPage}
          emptyMessage="Belum ada kunjungan home care sesuai filter saat ini."
          ariaLabel="Daftar kunjungan tenaga medis"
        />
      )}

      <Modal
        isOpen={Boolean(vitalsTarget)}
        onClose={() => setVitalsTarget(null)}
        title="Catat Tanda Vital Pasien"
        description="Rekam tekanan darah, denyut nadi, suhu tubuh, dan catatan tindakan."
      >
        {vitalsTarget && (
          <MedicalActionSummaryForm
            bookingId={vitalsTarget.id}
            bookingCode={vitalsTarget.booking_code}
            onSuccess={() => setVitalsTarget(null)}
            onCancel={() => setVitalsTarget(null)}
          />
        )}
      </Modal>

      <BookingSummaryModal
        booking={summaryTarget}
        onClose={() => setSummaryTarget(null)}
      />
    </div>
  );
}
export default ProviderOrderConsole;
