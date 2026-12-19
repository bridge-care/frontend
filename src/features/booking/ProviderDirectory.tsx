import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { ApiError } from '@/lib/apiClient';
import { listProviders } from './api';
import { ProviderCard } from './ProviderCard';
import type { ProviderItem } from './types';

export type { ProviderItem };

interface ProviderDirectoryProps {
  onSelectProvider?: (provider: ProviderItem) => void;
  selectedProviderId?: string;
  specializationFilter?: string;
}

const roleOptions = [
  { value: '', label: 'Semua Profesi' },
  { value: 'NURSE', label: 'Perawat' },
  { value: 'PHYSIOTHERAPIST', label: 'Fisioterapis' },
  { value: 'DOCTOR', label: 'Dokter' },
];

const ratingOptions = [
  { value: '0', label: 'Semua Rating' },
  { value: '4', label: 'Rating >= 4.0' },
  { value: '4.5', label: 'Rating >= 4.5' },
];

export function ProviderDirectory({
  onSelectProvider,
  selectedProviderId,
  specializationFilter = '',
}: ProviderDirectoryProps) {
  const [role, setRole] = useState('');
  const [specializationInput, setSpecializationInput] = useState(specializationFilter);
  const [minRating, setMinRating] = useState('0');
  const [maxRate, setMaxRate] = useState('');
  const [page, setPage] = useState(1);

  const activeSpec = specializationInput.trim() || specializationFilter;

  const {
    data: providersPage,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['providers', role, activeSpec, page],
    queryFn: () =>
      listProviders({
        role: role || undefined,
        specialization: activeSpec || undefined,
        page,
        limit: 9,
      }),
  });

  const filteredProviders = useMemo(() => {
    const raw = providersPage?.data ?? [];
    const minRatingVal = Number(minRating) || 0;
    const maxRateVal = Number(maxRate);
    return raw.filter((item) => {
      if (item.rating < minRatingVal) return false;
      if (maxRate && Number.isFinite(maxRateVal) && maxRateVal > 0) {
        if (item.hourly_rate > maxRateVal) return false;
      }
      return true;
    });
  }, [maxRate, minRating, providersPage?.data]);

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
        title="Gagal Memuat Direktori Tenaga Medis"
        description={
          error instanceof ApiError
            ? error.message
            : 'Data tenaga medis terverifikasi tidak dapat dimuat.'
        }
        requestId={error instanceof ApiError ? error.requestId : undefined}
        onRetry={() => void refetch()}
      />
    );
  }

  const totalPages = providersPage?.meta.total_pages ?? 1;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-text-main">
          Direktori Tenaga Medis
        </h2>
        <p className="text-xs text-text-muted">
          Pilih tenaga medis terverifikasi STR aktif untuk kunjungan home care
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-surface-card border border-surface-border rounded-card p-3">
        <Select
          id="provider-filter-role"
          label="Profesi"
          sizeVariant="sm"
          options={roleOptions}
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
        />
        <Input
          id="provider-filter-spec"
          label="Spesialisasi"
          sizeVariant="sm"
          placeholder="Luka, Fisioterapi, Umum..."
          value={specializationInput}
          onChange={(e) => {
            setSpecializationInput(e.target.value);
            setPage(1);
          }}
        />
        <Select
          id="provider-filter-rating"
          label="Rating Minimal"
          sizeVariant="sm"
          options={ratingOptions}
          value={minRating}
          onChange={(e) => setMinRating(e.target.value)}
        />
        <Input
          id="provider-filter-rate"
          type="number"
          min={0}
          step={25000}
          label="Tarif Maksimal (Rp)"
          sizeVariant="sm"
          placeholder="Contoh: 200000"
          value={maxRate}
          onChange={(e) => setMaxRate(e.target.value)}
        />
      </div>

      {filteredProviders.length === 0 ? (
        <EmptyState
          title="Belum Ada Tenaga Medis Siaga"
          description="Saat ini tidak ditemukan tenaga medis terverifikasi untuk kriteria penyaring tersebut."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProviders.map((p) => (
              <ProviderCard
                key={p.provider_id}
                provider={p}
                isSelected={selectedProviderId === p.provider_id}
                onSelect={onSelectProvider}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              >
                Sebelumnya
              </Button>
              <span className="text-xs text-text-muted">
                Halaman {page} dari {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((prev) => prev + 1)}
              >
                Berikutnya
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
export default ProviderDirectory;
