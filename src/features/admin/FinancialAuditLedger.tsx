import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiError } from '@/lib/apiClient';
import { useIdempotentMutation } from '@/lib/idempotency';
import { useAuthStore } from '@/stores/authStore';
import { listLedgerEntries, processManualRefund } from './api';
import { AdminNavTabs } from './components/AdminNavTabs';
import { RefundProcessModal } from './components/RefundProcessModal';
import type { LedgerEntryItem, ProcessRefundPayload } from './types';

const entryTypeOptions = [
  { value: '', label: 'Semua Tipe Entri' },
  { value: 'CREDIT', label: 'Kredit (Masuk)' },
  { value: 'DEBIT', label: 'Debit (Keluar / Refund)' },
];

export function FinancialAuditLedger() {
  const queryClient = useQueryClient();
  const [orderFilter, setOrderFilter] = useState('');
  const [entryType, setEntryType] = useState('');
  const [cursorStack, setCursorStack] = useState<string[]>(['']);
  const [refundOrderId, setRefundOrderId] = useState<string | null>(null);
  const [isRefunding, setIsRefunding] = useState(false);
  const [refundSuccess, setRefundSuccess] = useState('');
  const [refundError, setRefundError] = useState<{
    message: string;
    requestId?: string;
  } | null>(null);

  const currentCursor = cursorStack[cursorStack.length - 1] || '';
  const userId = useAuthStore((state) => state.user?.id ?? null);

  const ledgerQuery = useQuery({
    queryKey: ['adminLedger', userId, orderFilter, entryType, currentCursor],
    queryFn: () =>
      listLedgerEntries({
        order_id: orderFilter.trim() || undefined,
        entry_type: entryType || undefined,
        cursor: currentCursor || undefined,
        limit: 10,
      }),
  });

  const { execute: executeRefund, resetKey } = useIdempotentMutation(
    (payload: ProcessRefundPayload, idempotencyKey: string) =>
      processManualRefund(payload, idempotencyKey)
  );

  const handleRefundSubmit = async (orderId: string, reason: string) => {
    setIsRefunding(true);
    setRefundError(null);
    setRefundSuccess('');
    try {
      const res = await executeRefund({ order_id: orderId, reason });
      setRefundOrderId(null);
      setRefundSuccess(
        `Refund transaksi ${res.order_id} sebesar Rp ${Number(res.refunded_amount).toLocaleString('id-ID')} selesai diproses.`
      );
      void queryClient.invalidateQueries({ queryKey: ['adminLedger'] });
      void queryClient.invalidateQueries({ queryKey: ['adminMetrics'] });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.statusCode === 409 || err.statusCode === 422) {
          resetKey();
        }
        setRefundError({
          message:
            err.statusCode === 409 && err.code !== 'IDEMPOTENCY_CONFLICT'
              ? 'Pengembalian dana belum bisa diproses karena pesanan tidak berstatus perlu pengembalian dana.'
              : err.message,
          requestId: err.requestId,
        });
      } else {
        setRefundError({ message: 'Gagal memproses refund manual.' });
      }
    } finally {
      setIsRefunding(false);
    }
  };

  const columns: ColumnDef<LedgerEntryItem>[] = [
    {
      header: 'No. Pesanan',
      accessorKey: 'order_id',
      cell: (row) => <span className="font-mono font-semibold">{row.order_id}</span>,
    },
    {
      header: 'Tipe',
      cell: (row) => (
        <StatusBadge
          status={row.entry_type === 'CREDIT' ? 'CONFIRMED' : 'REQUIRES_REFUND'}
          customLabel={row.entry_type}
        />
      ),
    },
    {
      header: 'Nominal',
      align: 'right',
      cell: (row) => `Rp ${Number(row.amount).toLocaleString('id-ID')}`,
    },
    {
      header: 'Saldo Akhir',
      align: 'right',
      cell: (row) => `Rp ${Number(row.balance_after).toLocaleString('id-ID')}`,
    },
    { header: 'Keterangan', accessorKey: 'reason_code' },
    {
      header: 'Aksi',
      align: 'right',
      cell: (row) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => setRefundOrderId(row.order_id)}
        >
          Proses Refund
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <AdminNavTabs />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            Ledger Finansial & Refund
          </h1>
          <p className="text-xs text-text-muted">
            Audit mutasi saldo serta selesaikan refund manual transaksi REQUIRES_REFUND ke
            REFUNDED
          </p>
        </div>

        <Button
          size="sm"
          variant="primary"
          onClick={() => setRefundOrderId('')}
          leftIcon={<RotateCcw className="w-4 h-4" />}
        >
          Proses Refund Manual
        </Button>
      </div>

      {refundSuccess && (
        <div
          role="status"
          className="p-3 rounded-control bg-success-50 border border-success-200 text-success-800 text-xs flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-success-600 shrink-0" />
          <span>{refundSuccess}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-surface-card border border-surface-border rounded-card p-3">
        <Input
          id="ledger-order-search"
          label="Cari Nomor Pesanan"
          sizeVariant="sm"
          placeholder="ORDER-..."
          value={orderFilter}
          onChange={(e) => {
            setOrderFilter(e.target.value);
            setCursorStack(['']);
          }}
        />
        <Select
          id="ledger-type-filter"
          label="Tipe Mutasi"
          sizeVariant="sm"
          options={entryTypeOptions}
          value={entryType}
          onChange={(e) => {
            setEntryType(e.target.value);
            setCursorStack(['']);
          }}
        />
      </div>

      {ledgerQuery.error ? (
        <ErrorState
          title="Gagal Memuat Ledger Finansial"
          description={
            ledgerQuery.error instanceof ApiError
              ? ledgerQuery.error.message
              : 'Mutasi ledger tidak dapat dimuat.'
          }
          requestId={
            ledgerQuery.error instanceof ApiError
              ? ledgerQuery.error.requestId
              : undefined
          }
          onRetry={() => void ledgerQuery.refetch()}
        />
      ) : (
        <DataTable
          data={ledgerQuery.data?.data ?? []}
          columns={columns}
          isLoading={ledgerQuery.isLoading}
          cursorPagination={{
            hasPrev: cursorStack.length > 1,
            hasMore: Boolean(ledgerQuery.data?.meta.has_more),
            isLoading: ledgerQuery.isFetching,
            onPrev: () =>
              setCursorStack((prev) =>
                prev.length > 1 ? prev.slice(0, prev.length - 1) : prev
              ),
            onNext: () => {
              const next = ledgerQuery.data?.meta.next_cursor;
              if (next) setCursorStack((prev) => [...prev, next]);
            },
          }}
          emptyMessage="Belum ada entri mutasi ledger finansial."
          ariaLabel="Tabel ledger finansial"
        />
      )}

      <RefundProcessModal
        key={refundOrderId ?? 'closed'}
        isOpen={refundOrderId !== null}
        initialOrderId={refundOrderId || ''}
        isSubmitting={isRefunding}
        error={refundError}
        onClose={() => {
          setRefundError(null);
          setRefundOrderId(null);
        }}
        onSubmit={(orderId, reason) => void handleRefundSubmit(orderId, reason)}
      />
    </div>
  );
}
export default FinancialAuditLedger;
