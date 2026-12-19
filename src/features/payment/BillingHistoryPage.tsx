import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { Select } from '@/components/ui/Select';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient, ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import type { SystemStatus } from '@/types';
import { PaymentModal } from './PaymentModal';
import type { PaymentModalItem, PaymentRecord } from './types';

const serviceTypeOptions = [
  { value: '', label: 'Semua Layanan' },
  { value: 'BOOKING', label: 'Home Care' },
  { value: 'CONSULTATION', label: 'Telekonsultasi' },
  { value: 'AMBULANCE', label: 'Ambulans' },
];

const statusOptions = [
  { value: '', label: 'Semua Status' },
  { value: 'pending', label: 'Menunggu Pembayaran' },
  { value: 'settlement', label: 'Lunas' },
  { value: 'expire', label: 'Kedaluwarsa' },
  { value: 'refund', label: 'Refund' },
];

function getServiceLabel(type: string): string {
  if (type === 'CONSULTATION') return 'Telekonsultasi';
  if (type === 'AMBULANCE') return 'Ambulans';
  return 'Home Care';
}

export function BillingHistoryPage() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const [serviceType, setServiceType] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selectedPayment, setSelectedPayment] = useState<PaymentModalItem | null>(null);

  const queryParams = new URLSearchParams();
  if (serviceType) queryParams.set('service_type', serviceType);
  if (statusFilter) queryParams.set('status', statusFilter);
  queryParams.set('page', String(page));
  queryParams.set('limit', '10');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['myPayments', userId, serviceType, statusFilter, page],
    queryFn: () =>
      apiClient.getPaginated<PaymentRecord>(`/api/v1/payments?${queryParams.toString()}`),
  });

  const payments = data?.data ?? [];

  const columns: ColumnDef<PaymentRecord>[] = [
    {
      header: 'No. Pesanan',
      accessorKey: 'order_id',
      sortable: true,
      cell: (item) => (
        <span className="font-mono font-bold text-xs text-text-main">
          {item.order_id}
        </span>
      ),
    },
    {
      header: 'Layanan',
      cell: (item) => (
        <span className="text-xs font-medium text-text-main">
          {getServiceLabel(item.service_type)}
        </span>
      ),
    },
    {
      header: 'Tanggal',
      cell: (item) => (
        <span className="text-xs text-text-muted">
          {new Date(item.created_at).toLocaleString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      ),
    },
    {
      header: 'Status',
      cell: (item) => (
        <StatusBadge
          status={
            ((
              item.target_status || item.transaction_status
            ).toUpperCase() as SystemStatus) || 'PENDING_PAYMENT'
          }
        />
      ),
    },
    {
      header: 'Total',
      align: 'right',
      cell: (item) => (
        <span className="font-bold text-xs text-primary-700">
          Rp {item.gross_amount.toLocaleString('id-ID')}
        </span>
      ),
    },
    {
      header: 'Aksi',
      align: 'right',
      cell: (item) => {
        const isPending =
          item.transaction_status.toLowerCase() === 'pending' &&
          Boolean(item.payment_token || item.redirect_url);
        if (!isPending) {
          return <span className="text-xs text-text-muted">-</span>;
        }
        return (
          <Button
            size="sm"
            variant="primary"
            onClick={() =>
              setSelectedPayment({
                order_id: item.order_id,
                reference_code: item.order_id,
                total_amount: item.gross_amount,
                snap_token: item.payment_token || '',
                redirect_url: item.redirect_url || '',
                service_type: item.service_type,
                initial_status: item.target_status || 'PENDING_PAYMENT',
              })
            }
          >
            Bayar Sekarang
          </Button>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            Riwayat Pemesanan & Tagihan
          </h1>
          <p className="text-xs text-text-muted">
            Daftar transaksi home care, telekonsultasi, dan layanan ambulans pasca-selesai
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="w-40">
            <Select
              id="billing-service-filter"
              aria-label="Filter jenis layanan"
              sizeVariant="sm"
              options={serviceTypeOptions}
              value={serviceType}
              onChange={(e) => {
                setServiceType(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="w-44">
            <Select
              id="billing-status-filter"
              aria-label="Filter status pembayaran"
              sizeVariant="sm"
              options={statusOptions}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>
      </div>

      {error ? (
        <ErrorState
          title="Gagal Memuat Daftar Tagihan"
          description={
            error instanceof ApiError
              ? error.message
              : 'Riwayat tagihan pembayaran tidak dapat dimuat.'
          }
          requestId={error instanceof ApiError ? error.requestId : undefined}
          onRetry={() => void refetch()}
        />
      ) : (
        <DataTable
          data={payments}
          columns={columns}
          isLoading={isLoading}
          totalItems={data?.meta.total_records ?? 0}
          currentPage={page}
          pageSize={10}
          onPageChange={setPage}
          emptyMessage="Belum ada riwayat tagihan untuk kriteria yang dipilih."
          ariaLabel="Tabel riwayat tagihan pembayaran"
        />
      )}

      <PaymentModal
        isOpen={Boolean(selectedPayment)}
        onClose={() => setSelectedPayment(null)}
        payment={selectedPayment}
        onPaymentSettled={() => {
          void queryClient.invalidateQueries({ queryKey: ['myPayments'] });
        }}
      />
    </div>
  );
}
export default BillingHistoryPage;
