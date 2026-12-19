import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck, Stethoscope, UserPlus, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatCard } from '@/components/ui/StatCard';
import { apiClient, ApiError } from '@/lib/apiClient';

interface ServiceSummary {
  id: string;
  service_name: string;
  category: string;
  base_rate: number;
  is_active: boolean;
}

interface ProviderListItem {
  provider_id: string;
  full_name: string;
  specialization: string;
  is_verified: boolean;
}

const serviceColumns: ColumnDef<ServiceSummary>[] = [
  { header: 'Nama Tindakan', accessorKey: 'service_name', sortable: true },
  { header: 'Kategori', accessorKey: 'category', sortable: true },
  {
    header: 'Tarif Mulai',
    align: 'right',
    sortable: true,
    sortValue: (item) => item.base_rate,
    cell: (item) => (
      <span className="font-semibold text-primary-700">
        Rp {Number(item.base_rate).toLocaleString('id-ID')}
      </span>
    ),
  },
];

export function GuestOverviewSection() {
  const navigate = useNavigate();

  const servicesQuery = useQuery({
    queryKey: ['publicServicesOverview'],
    queryFn: () => apiClient.get<ServiceSummary[]>('/api/v1/services'),
  });

  const providersQuery = useQuery({
    queryKey: ['publicProvidersOverview'],
    queryFn: () => apiClient.getPaginated<ProviderListItem>('/api/v1/providers?limit=6'),
  });

  const activeServices = (servicesQuery.data ?? []).filter((item) => item.is_active);
  const totalProviders = providersQuery.data?.meta.total_records ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            Layanan Kesehatan & Darurat Terpadu
          </h1>
          <p className="text-sm text-text-muted">
            Telusuri tindakan home care, telekonsultasi dokter berlisensi, dan siaga
            ambulans berdasarkan data sistem terkini.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            onClick={() => navigate('/auth/register/patient')}
            leftIcon={<UserPlus className="w-4 h-4" />}
          >
            Daftar Pasien
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate('/catalog')}
            leftIcon={<CalendarCheck className="w-4 h-4" />}
          >
            Lihat Katalog
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <StatCard
          title="Layanan Aktif"
          value={servicesQuery.isLoading ? '...' : activeServices.length}
          subValue="Tindakan medis tersedia"
          icon={<Stethoscope className="w-5 h-5" />}
        />
        <StatCard
          title="Tenaga Medis Terverifikasi"
          value={providersQuery.isLoading ? '...' : totalProviders}
          subValue="Dokter, perawat, dan fisioterapis STR aktif"
          icon={<Users className="w-5 h-5" />}
        />
      </div>

      {servicesQuery.isError ? (
        <ErrorState
          title="Gagal Memuat Daftar Layanan"
          description={
            servicesQuery.error instanceof ApiError
              ? servicesQuery.error.message
              : 'Tidak dapat terhubung ke server katalog.'
          }
          requestId={
            servicesQuery.error instanceof ApiError
              ? servicesQuery.error.requestId
              : undefined
          }
          onRetry={() => void servicesQuery.refetch()}
        />
      ) : servicesQuery.isLoading ? (
        <Skeleton className="h-56 w-full" />
      ) : (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">Katalog Layanan Aktif</h2>
          <DataTable
            data={activeServices}
            columns={serviceColumns}
            totalItems={activeServices.length}
            emptyMessage="Belum ada layanan medis aktif."
            onRowClick={() => navigate('/catalog')}
            ariaLabel="Daftar layanan medis aktif"
          />
        </div>
      )}
    </div>
  );
}
