import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { ApiError } from '@/lib/apiClient';
import { listServices } from './api';
import { ServiceCard } from './ServiceCard';
import type { ServiceCatalogItem } from './types';

export type { ServiceCatalogItem };

interface ServiceCatalogPageProps {
  onSelectService?: (service: ServiceCatalogItem) => void;
  selectedServiceId?: string;
}

export function ServiceCatalogPage({
  onSelectService,
  selectedServiceId,
}: ServiceCatalogPageProps) {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [maxRate, setMaxRate] = useState('');

  const {
    data: services = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['serviceCatalogs'],
    queryFn: listServices,
  });

  const categories = useMemo(() => {
    const unique = Array.from(new Set(services.map((s) => s.category))).sort();
    return [
      { value: '', label: 'Semua Kategori' },
      ...unique.map((cat) => ({ value: cat, label: cat })),
    ];
  }, [services]);

  const filteredServices = useMemo(() => {
    const keyword = searchKeyword.trim().toLowerCase();
    const maxRateNum = Number(maxRate);
    return services.filter((item) => {
      if (selectedCategory && item.category !== selectedCategory) return false;
      if (maxRate && Number.isFinite(maxRateNum) && maxRateNum > 0) {
        if (item.base_rate > maxRateNum) return false;
      }
      if (keyword) {
        const text =
          `${item.service_name} ${item.category} ${item.description}`.toLowerCase();
        if (!text.includes(keyword)) return false;
      }
      return true;
    });
  }, [maxRate, searchKeyword, selectedCategory, services]);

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

  if (error) {
    return (
      <ErrorState
        title="Gagal Memuat Katalog Layanan"
        description={
          error instanceof ApiError
            ? error.message
            : 'Daftar tindakan medis tidak dapat dimuat.'
        }
        requestId={error instanceof ApiError ? error.requestId : undefined}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-text-main">
          Katalog Tindakan Medis
        </h2>
        <p className="text-xs text-text-muted">
          Pilih tindakan home care yang dibutuhkan untuk perawatan di rumah
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-surface-card border border-surface-border rounded-card p-3">
        <Input
          id="catalog-search"
          label="Cari Layanan"
          sizeVariant="sm"
          placeholder="Nama tindakan atau deskripsi..."
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
        />
        <Select
          id="catalog-category"
          label="Kategori"
          sizeVariant="sm"
          options={categories}
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
        />
        <Input
          id="catalog-max-rate"
          type="number"
          min={0}
          step={25000}
          label="Tarif Maksimal (Rp)"
          sizeVariant="sm"
          placeholder="Contoh: 250000"
          value={maxRate}
          onChange={(e) => setMaxRate(e.target.value)}
        />
      </div>

      {filteredServices.length === 0 ? (
        <EmptyState
          title="Katalog Layanan Tidak Ditemukan"
          description="Belum ada tindakan medis aktif yang cocok dengan penyaringan saat ini."
          action={
            searchKeyword || selectedCategory || maxRate ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchKeyword('');
                  setSelectedCategory('');
                  setMaxRate('');
                }}
              >
                Atur Ulang Penyaring
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredServices.map((item) => (
            <ServiceCard
              key={item.id}
              service={item}
              isSelected={selectedServiceId === item.id}
              onSelect={onSelectService}
            />
          ))}
        </div>
      )}
    </div>
  );
}
export default ServiceCatalogPage;
