import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { UserCheck, ShieldCheck, CheckCircle2 } from 'lucide-react';

export interface ProviderItem {
  provider_id: string;
  full_name: string;
  specialization: string;
  str_number: string;
  hourly_rate: number;
  is_verified: boolean;
}

interface ProviderDirectoryProps {
  onSelectProvider?: (provider: ProviderItem) => void;
  selectedProviderId?: string;
  specializationFilter?: string;
}

export function ProviderDirectory({
  onSelectProvider,
  selectedProviderId,
  specializationFilter,
}: ProviderDirectoryProps) {
  const endpoint = specializationFilter
    ? `/v1/providers?specialization=${encodeURIComponent(specializationFilter)}`
    : '/v1/providers';

  const {
    data: providersPage,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['providers', specializationFilter],
    queryFn: () => apiClient.getPaginated<ProviderItem>(endpoint),
  });
  const providers = providersPage?.data ?? [];

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !providers || providers.length === 0) {
    return (
      <EmptyState
        title="Belum Ada Tenaga Medis Siaga"
        description="Saat ini belum ada tenaga medis terverifikasi yang cocok dengan kriteria pencarian."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Direktori Tenaga Medis</h2>
          <p className="text-xs text-text-muted">
            Pilih perawat atau fisioterapis berlisensi STR aktif untuk kunjungan ke rumah
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {providers.map((p) => {
          const isSelected = selectedProviderId === p.provider_id;
          return (
            <div
              key={p.provider_id}
              className={`p-5 rounded-xl border transition-all ${
                isSelected
                  ? 'border-primary-600 bg-primary-50/30 shadow-sm ring-1 ring-primary-600'
                  : 'border-surface-border bg-surface-card hover:border-surface-border-strong'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-sm">
                    {p.full_name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-text-main flex items-center gap-1.5">
                      {p.full_name}
                      {p.is_verified && (
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      )}
                    </h3>
                    <span className="text-xs text-text-muted">{p.specialization}</span>
                  </div>
                </div>
              </div>

              <div className="bg-surface-bg rounded-lg p-2.5 mb-4 text-xs space-y-1 border border-surface-border/60">
                <div className="flex justify-between">
                  <span className="text-text-muted">No. STR:</span>
                  <span className="font-mono font-medium">{p.str_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">Status:</span>
                  <span className="text-emerald-700 font-semibold flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5" /> Terverifikasi
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-surface-border/60">
                <div>
                  <span className="text-[10px] text-text-muted block">Tarif per Jam</span>
                  <span className="text-sm font-extrabold text-primary-700">
                    Rp {p.hourly_rate.toLocaleString('id-ID')}
                  </span>
                </div>

                {onSelectProvider && (
                  <Button
                    size="sm"
                    variant={isSelected ? 'primary' : 'outline'}
                    onClick={() => onSelectProvider(p)}
                    leftIcon={
                      isSelected ? <CheckCircle2 className="w-3.5 h-3.5" /> : undefined
                    }
                  >
                    {isSelected ? 'Terpilih' : 'Pilih Mitra'}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
export default ProviderDirectory;
