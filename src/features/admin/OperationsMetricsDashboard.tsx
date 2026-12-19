import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import {
  Activity,
  CalendarCheck,
  CreditCard,
  ShieldCheck,
  Stethoscope,
  Truck,
  Wallet,
} from 'lucide-react';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatCard } from '@/components/ui/StatCard';
import { ApiError } from '@/lib/apiClient';
import { getOperationalMetrics, listAuditLogs } from './api';
import { AdminNavTabs } from './components/AdminNavTabs';
import type { AuditLogRecord } from './types';

const entityTypeOptions = [
  { value: '', label: 'Semua Entitas' },
  { value: 'BOOKING', label: 'Home Care' },
  { value: 'CONSULTATION', label: 'Telekonsultasi' },
  { value: 'PAYMENT', label: 'Pembayaran' },
  { value: 'AMBULANCE_REQUEST', label: 'Ambulans' },
  { value: 'PROVIDER', label: 'Tenaga Medis' },
];

const auditColumns: ColumnDef<AuditLogRecord>[] = [
  {
    header: 'Waktu',
    cell: (row) => (
      <span className="text-xs text-text-muted">
        {new Date(row.created_at).toLocaleString('id-ID')}
      </span>
    ),
  },
  { header: 'Aktor', accessorKey: 'actor_name' },
  { header: 'Peran', accessorKey: 'user_role' },
  {
    header: 'Aksi',
    cell: (row) => <span className="font-mono text-xs font-semibold">{row.action}</span>,
  },
  { header: 'Deskripsi', accessorKey: 'description' },
];

export function OperationsMetricsDashboard() {
  const [entityType, setEntityType] = useState('');
  const [cursorStack, setCursorStack] = useState<string[]>(['']);

  const currentCursor = cursorStack[cursorStack.length - 1] || '';
  const userId = useAuthStore((state) => state.user?.id ?? null);

  const metricsQuery = useQuery({
    queryKey: ['adminMetrics', userId],
    queryFn: getOperationalMetrics,
  });

  const auditQuery = useQuery({
    queryKey: ['adminAuditLogs', userId, entityType, currentCursor],
    queryFn: () =>
      listAuditLogs({
        entity_type: entityType || undefined,
        cursor: currentCursor || undefined,
        limit: 10,
      }),
  });

  const m = metricsQuery.data;

  return (
    <div className="space-y-6">
      <AdminNavTabs />

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">
          Metrik Operasional & Jejak Audit
        </h1>
        <p className="text-xs text-text-muted">
          Pantau beban layanan aktif, antrean verifikasi mitra, saldo ledger, dan jejak
          audit sistem
        </p>
      </div>

      {metricsQuery.error ? (
        <ErrorState
          title="Gagal Memuat Metrik Operasional"
          description={
            metricsQuery.error instanceof ApiError
              ? metricsQuery.error.message
              : 'Metrik administrasi tidak dapat dimuat.'
          }
          requestId={
            metricsQuery.error instanceof ApiError
              ? metricsQuery.error.requestId
              : undefined
          }
          onRetry={() => void metricsQuery.refetch()}
        />
      ) : metricsQuery.isLoading || !m ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Reservasi Aktif"
            value={m.active_bookings}
            icon={<CalendarCheck className="w-5 h-5" />}
          />
          <StatCard
            title="Telekonsultasi Aktif"
            value={m.active_consultations}
            icon={<Stethoscope className="w-5 h-5" />}
          />
          <StatCard
            title="Panggilan Ambulans Aktif"
            value={m.active_ambulance_requests}
            icon={<Activity className="w-5 h-5" />}
          />
          <StatCard
            title="Antrean Verifikasi Nakes"
            value={m.pending_provider_verifications}
            icon={<ShieldCheck className="w-5 h-5" />}
          />
          <StatCard
            title="Perlu Refund Manual"
            value={m.requires_refund_count}
            icon={<CreditCard className="w-5 h-5" />}
          />
          <StatCard
            title="Armada Siaga"
            value={m.available_fleets}
            subValue={`Sedang bertugas: ${m.dispatched_fleets}`}
            icon={<Truck className="w-5 h-5" />}
          />
          <StatCard
            title="Saldo Ledger"
            value={`Rp ${Number(m.ledger_balance).toLocaleString('id-ID')}`}
            icon={<Wallet className="w-5 h-5" />}
          />
        </div>
      )}

      <div className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold tracking-tight text-text-main">
            Jejak Audit Aktivitas
          </h2>
          <div className="w-full sm:w-52">
            <Select
              id="audit-entity-filter"
              aria-label="Filter entitas audit"
              sizeVariant="sm"
              options={entityTypeOptions}
              value={entityType}
              onChange={(e) => {
                setEntityType(e.target.value);
                setCursorStack(['']);
              }}
            />
          </div>
        </div>

        {auditQuery.error ? (
          <ErrorState
            title="Gagal Memuat Jejak Audit"
            description={
              auditQuery.error instanceof ApiError
                ? auditQuery.error.message
                : 'Log audit sistem tidak dapat dimuat.'
            }
            requestId={
              auditQuery.error instanceof ApiError
                ? auditQuery.error.requestId
                : undefined
            }
            onRetry={() => void auditQuery.refetch()}
          />
        ) : (
          <DataTable
            data={auditQuery.data?.data ?? []}
            columns={auditColumns}
            isLoading={auditQuery.isLoading}
            cursorPagination={{
              hasPrev: cursorStack.length > 1,
              hasMore: Boolean(auditQuery.data?.meta.has_more),
              isLoading: auditQuery.isFetching,
              onPrev: () =>
                setCursorStack((prev) =>
                  prev.length > 1 ? prev.slice(0, prev.length - 1) : prev
                ),
              onNext: () => {
                const next = auditQuery.data?.meta.next_cursor;
                if (next) setCursorStack((prev) => [...prev, next]);
              },
            }}
            emptyMessage="Belum ada rekaman log audit untuk filter tersebut."
            ariaLabel="Tabel jejak audit aktivitas"
          />
        )}
      </div>
    </div>
  );
}
export default OperationsMetricsDashboard;
