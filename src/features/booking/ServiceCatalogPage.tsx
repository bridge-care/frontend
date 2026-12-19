import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Stethoscope, CheckCircle2 } from 'lucide-react';

export interface ServiceCatalogItem {
  id: string;
  service_name: string;
  category: string;
  description: string;
  base_rate: number;
  is_active: boolean;
}

interface ServiceCatalogPageProps {
  onSelectService?: (service: ServiceCatalogItem) => void;
  selectedServiceId?: string;
}

export function ServiceCatalogPage({
  onSelectService,
  selectedServiceId,
}: ServiceCatalogPageProps) {
  const {
    data: services,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['serviceCatalogs'],
    queryFn: () => apiClient.get<ServiceCatalogItem[]>('/v1/services'),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !services || services.length === 0) {
    return (
      <EmptyState
        title="Katalog Layanan Belum Tersedia"
        description="Saat ini daftar tindakan medis sedang diperbarui oleh tim admin."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Katalog Tindakan Medis</h2>
          <p className="text-xs text-text-muted">
            Pilih tindakan home care yang dibutuhkan untuk perawatan di rumah
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {services.map((item) => {
          const isSelected = selectedServiceId === item.id;
          return (
            <div
              key={item.id}
              className={`p-5 rounded-xl border transition-all ${
                isSelected
                  ? 'border-primary-600 bg-primary-50/30 shadow-sm ring-1 ring-primary-600'
                  : 'border-surface-border bg-surface-card hover:border-surface-border-strong'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-9 h-9 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center">
                  <Stethoscope className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-surface-bg border border-surface-border text-text-muted">
                  {item.category}
                </span>
              </div>

              <h3 className="text-base font-bold text-text-main mb-1">
                {item.service_name}
              </h3>
              <p className="text-xs text-text-muted mb-4 line-clamp-2">
                {item.description}
              </p>

              <div className="flex items-center justify-between pt-3 border-t border-surface-border/60">
                <div>
                  <span className="text-[10px] text-text-muted block">Tarif Mulai</span>
                  <span className="text-sm font-extrabold text-primary-700">
                    Rp {item.base_rate.toLocaleString('id-ID')}
                  </span>
                </div>

                {onSelectService && (
                  <Button
                    size="sm"
                    variant={isSelected ? 'primary' : 'outline'}
                    onClick={() => onSelectService(item)}
                    leftIcon={
                      isSelected ? <CheckCircle2 className="w-3.5 h-3.5" /> : undefined
                    }
                  >
                    {isSelected ? 'Dipilih' : 'Pilih Layanan'}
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
export default ServiceCatalogPage;
