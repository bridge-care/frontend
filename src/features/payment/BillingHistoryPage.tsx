import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import type { SystemStatus } from '@/types';

export interface PatientBookingRecord {
  id: string;
  booking_code: string;
  patient_id: string;
  healthcare_provider_id: string;
  start_time: string;
  end_time: string;
  service_address: string;
  total_price: number;
  status: string;
  created_at: string;
}

export function BillingHistoryPage() {
  const {
    data: bookingsPage,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['myBookings'],
    queryFn: () => apiClient.getPaginated<PatientBookingRecord>('/v1/bookings'),
  });
  const bookings = bookingsPage?.data ?? [];

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !bookings || bookings.length === 0) {
    return (
      <EmptyState
        title="Belum Ada Riwayat Pemesanan"
        description="Pemesanan home care dan transaksi Anda akan tercatat di halaman ini."
        action={
          <button
            onClick={() => refetch()}
            className="text-xs text-primary-600 hover:underline font-semibold"
          >
            Muat Ulang
          </button>
        }
      />
    );
  }

  const columns: ColumnDef<PatientBookingRecord>[] = [
    {
      header: 'Kode Booking',
      accessorKey: 'booking_code',
      width: '180px',
      cell: (item) => (
        <span className="font-mono font-bold text-xs">{item.booking_code}</span>
      ),
    },
    {
      header: 'Jadwal Layanan',
      cell: (item) => {
        const start = new Date(item.start_time);
        return (
          <span className="text-xs text-text-muted">
            {start.toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        );
      },
    },
    {
      header: 'Alamat Kunjungan',
      accessorKey: 'service_address',
      cell: (item) => (
        <span className="text-xs text-text-muted line-clamp-1">
          {item.service_address}
        </span>
      ),
    },
    {
      header: 'Status',
      cell: (item) => (
        <StatusBadge
          status={(item.status.toUpperCase() as SystemStatus) || 'PENDING_PAYMENT'}
        />
      ),
    },
    {
      header: 'Total Biaya',
      align: 'right',
      cell: (item) => (
        <span className="font-bold text-xs text-primary-700">
          Rp {item.total_price.toLocaleString('id-ID')}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">
            Riwayat Pemesanan & Tagihan
          </h2>
          <p className="text-xs text-text-muted">
            Daftar reservasi home care paramedis beserta status pembayaran
          </p>
        </div>
      </div>

      <DataTable data={bookings} columns={columns} totalItems={bookings.length} />
    </div>
  );
}
export default BillingHistoryPage;
