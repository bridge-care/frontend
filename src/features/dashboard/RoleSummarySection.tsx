import {
  Activity,
  CalendarCheck,
  CreditCard,
  ShieldCheck,
  Stethoscope,
  Truck,
} from 'lucide-react';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiError } from '@/lib/apiClient';
import type { SystemStatus, UserProfile } from '@/types';
import { RoleQuickActions } from './RoleQuickActions';
import {
  type AmbulanceSummaryRow,
  type BookingSummaryRow,
  useRoleSummaryData,
} from './useRoleSummaryData';

const bookingColumns: ColumnDef<BookingSummaryRow>[] = [
  { header: 'Kode Reservasi', accessorKey: 'booking_code', sortable: true },
  { header: 'Alamat', accessorKey: 'service_address' },
  {
    header: 'Status',
    cell: (row) => <StatusBadge status={(row.status as SystemStatus) || 'CREATED'} />,
  },
  {
    header: 'Total',
    align: 'right',
    cell: (row) => `Rp ${Number(row.total_price).toLocaleString('id-ID')}`,
  },
];

const ambulanceColumns: ColumnDef<AmbulanceSummaryRow>[] = [
  { header: 'Kode Panggilan', accessorKey: 'request_code', sortable: true },
  { header: 'Titik Jemput', accessorKey: 'pickup_address' },
  {
    header: 'Status',
    cell: (row) => (
      <StatusBadge status={(row.status as SystemStatus) || 'SEARCHING_FLEET'} />
    ),
  },
];

export function RoleSummarySection({ user }: { user: UserProfile }) {
  const {
    isClinical,
    bookingsQuery,
    ambulanceQuery,
    fleetsQuery,
    adminQuery,
    primaryError,
    retryAll,
  } = useRoleSummaryData(user);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            Halo, {user.full_name}
          </h1>
          <p className="text-sm text-text-muted">
            Ringkasan aktivitas langsung sesuai peran {user.role}.
          </p>
        </div>
        <RoleQuickActions role={user.role} />
      </div>

      {primaryError && (
        <ErrorState
          title="Sebagian Ringkasan Gagal Dimuat"
          description={
            primaryError instanceof ApiError
              ? primaryError.message
              : 'Terjadi gangguan saat memuat data akun Anda.'
          }
          requestId={
            primaryError instanceof ApiError ? primaryError.requestId : undefined
          }
          onRetry={retryAll}
        />
      )}

      {user.role === 'ADMIN' && adminQuery.data && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Reservasi Aktif"
            value={adminQuery.data.active_bookings}
            icon={<CalendarCheck className="w-5 h-5" />}
          />
          <StatCard
            title="Telekonsultasi Aktif"
            value={adminQuery.data.active_consultations}
            icon={<Stethoscope className="w-5 h-5" />}
          />
          <StatCard
            title="Antrean Verifikasi Nakes"
            value={adminQuery.data.pending_provider_verifications}
            icon={<ShieldCheck className="w-5 h-5" />}
          />
          <StatCard
            title="Perlu Refund Manual"
            value={adminQuery.data.requires_refund_count}
            icon={<CreditCard className="w-5 h-5" />}
          />
        </div>
      )}

      {user.role === 'ADMIN' && adminQuery.isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      )}

      {user.role === 'DISPATCHER' && fleetsQuery.data && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <StatCard
            title="Armada Siaga"
            value={
              fleetsQuery.data.filter((f) => f.operational_status === 'AVAILABLE').length
            }
            subValue={`Dari ${fleetsQuery.data.length} unit terdaftar`}
            icon={<Truck className="w-5 h-5" />}
          />
          <StatCard
            title="Panggilan Darurat Tercatat"
            value={ambulanceQuery.data?.meta.total_records ?? 0}
            icon={<Activity className="w-5 h-5" />}
          />
        </div>
      )}

      {isClinical && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">
            Aktivitas Kunjungan Home Care Terkini
          </h2>
          <DataTable
            data={bookingsQuery.data?.data ?? []}
            columns={bookingColumns}
            isLoading={bookingsQuery.isLoading}
            emptyMessage="Belum ada riwayat kunjungan home care."
            ariaLabel="Ringkasan reservasi home care"
          />
        </div>
      )}

      {(user.role === 'AMBULANCE_DRIVER' || user.role === 'DISPATCHER') && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">
            Panggilan Ambulans Terkini
          </h2>
          <DataTable
            data={ambulanceQuery.data?.data ?? []}
            columns={ambulanceColumns}
            isLoading={ambulanceQuery.isLoading}
            emptyMessage="Belum ada permintaan ambulans aktif."
            ariaLabel="Ringkasan panggilan ambulans"
          />
        </div>
      )}
    </div>
  );
}
