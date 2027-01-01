import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { Select } from '@/components/ui/Select';
import { apiClient, ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { PaymentModal } from './PaymentModal';
import { PaymentStatusIndicator } from './PaymentStatusIndicator';
import { isFinalPaymentState } from './paymentStatus';
import type { PaymentModalItem, PaymentRecord } from './types';
import { usePaymentStatus } from './usePaymentStatus';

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

function BillingPaymentCell({
  item,
  modalOpen,
  onOpen,
}: {
  item: PaymentRecord;
  modalOpen?: boolean;
  onOpen?: () => void;
}) {
  const { state, delayed, canPay, error, refresh } = usePaymentStatus(
    {
      ...item,
      initial_status: item.target_status,
    },
    onOpen || modalOpen ? 'passive' : 'background'
  );
  if (!onOpen) return <PaymentStatusIndicator state={state} delayed={delayed} />;
  if (error)
    return (
      <div>
        <p role="alert">Status pembayaran tidak dapat diperiksa.</p>
        <Button size="sm" onClick={refresh}>
          Coba lagi
        </Button>
      </div>
    );
  if (
    !isFinalPaymentState(state) &&
    state !== 'expired' &&
    (state !== 'pending' || item.payment_token || item.redirect_url)
  ) {
    return (
      <Button size="sm" variant="primary" onClick={onOpen}>
        {canPay ? 'Bayar Sekarang' : 'Lihat Status Pembayaran'}
      </Button>
    );
  }
  return <span className="text-xs text-text-muted">-</span>;
}

function WatchClosedPayment({ item }: { item: PaymentModalItem }) {
  usePaymentStatus(item, 'background');
  return null;
}

export function BillingHistoryPage() {
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const [serviceType, setServiceType] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selectedPayment, setSelectedPayment] = useState<PaymentModalItem | null>(null);
  const [closedPayments, setClosedPayments] = useState<Record<string, PaymentModalItem>>(
    {}
  );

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
        <BillingPaymentCell
          key={item.order_id}
          item={item}
          modalOpen={selectedPayment?.order_id === item.order_id}
        />
      ),
    },
    {
      header: 'Total',
      align: 'right',
      cell: (item) => (
        <span className="font-bold text-xs text-primary-700">
          Rp {Number(item.gross_amount).toLocaleString('id-ID')}
        </span>
      ),
    },
    {
      header: 'Aksi',
      align: 'right',
      cell: (item) => (
        <BillingPaymentCell
          key={item.order_id}
          item={item}
          onOpen={() =>
            setSelectedPayment({
              order_id: item.order_id,
              reference_code: item.order_id,
              total_amount: Number(item.gross_amount),
              snap_token: item.payment_token || '',
              redirect_url: item.redirect_url || '',
              service_type: item.service_type,
              initial_status: item.target_status,
              transaction_status: item.transaction_status,
              expiry_time: item.expiry_time,
            })
          }
        />
      ),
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

      {Object.values(closedPayments)
        .filter(
          (item) =>
            item.order_id !== selectedPayment?.order_id &&
            !payments.some((payment) => payment.order_id === item.order_id)
        )
        .map((item) => (
          <WatchClosedPayment key={item.order_id} item={item} />
        ))}
      <PaymentModal
        isOpen={Boolean(selectedPayment)}
        onClose={() => {
          if (selectedPayment)
            setClosedPayments((previous) => ({
              ...previous,
              [selectedPayment.order_id]: selectedPayment,
            }));
          setSelectedPayment(null);
        }}
        payment={selectedPayment}
      />
    </div>
  );
}
export default BillingHistoryPage;
