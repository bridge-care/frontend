import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, ApiError } from '@/lib/apiClient';
import { ProviderDirectory } from './ProviderDirectory';
import { ServiceCatalogPage } from './ServiceCatalogPage';

vi.mock('@/lib/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/apiClient')>();
  return {
    ...actual,
    apiClient: {
      get: vi.fn(),
      getPaginated: vi.fn(),
    },
  };
});

describe('ServiceCatalogPage & ProviderDirectory', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();
  });

  it('handles loading, error retry, and category/rate filtering in ServiceCatalogPage', async () => {
    vi.mocked(apiClient.get)
      .mockRejectedValueOnce(
        new ApiError({
          message: 'Katalog gagal dimuat',
          statusCode: 500,
          requestId: 'req-cat-500',
        })
      )
      .mockResolvedValueOnce([
        {
          id: 'svc-1',
          service_name: 'Perawatan Luka Steril',
          category: 'Nursing',
          description: 'Layanan perawat profesional',
          base_rate: 150000,
          is_active: true,
        },
        {
          id: 'svc-2',
          service_name: 'Terapi Fisik Lutut',
          category: 'Physiotherapy',
          description: 'Rehabilitasi gerak lutut',
          base_rate: 300000,
          is_active: true,
        },
      ]);

    const onSelect = vi.fn();

    render(
      <QueryClientProvider client={queryClient}>
        <ServiceCatalogPage onSelectService={onSelect} />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Katalog gagal dimuat');
    });

    await userEvent.click(screen.getByRole('button', { name: /coba lagi/i }));

    await waitFor(() => {
      expect(screen.getByText('Perawatan Luka Steril')).toBeInTheDocument();
      expect(screen.getByText('Terapi Fisik Lutut')).toBeInTheDocument();
    });

    await userEvent.selectOptions(screen.getByLabelText(/kategori/i), 'Nursing');
    expect(screen.getByText('Perawatan Luka Steril')).toBeInTheDocument();
    expect(screen.queryByText('Terapi Fisik Lutut')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /pilih layanan/i }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'svc-1' }));
  });

  it('renders empty state when catalog returns no entries', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce([]);

    render(
      <QueryClientProvider client={queryClient}>
        <ServiceCatalogPage />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/katalog layanan tidak ditemukan/i)).toBeInTheDocument();
    });
  });

  it('filters ProviderDirectory by minimum rating and triggers error retry', async () => {
    vi.mocked(apiClient.getPaginated)
      .mockRejectedValueOnce(
        new ApiError({
          message: 'Gagal memuat mitra',
          statusCode: 503,
          requestId: 'req-prv-503',
        })
      )
      .mockResolvedValueOnce({
        data: [
          {
            provider_id: 'prv-1',
            role: 'NURSE',
            full_name: 'Ns. Ratna Sari',
            specialization: 'Perawatan Luka',
            str_number: 'STR-111',
            hourly_rate: 175000,
            rating: 4.8,
            total_reviews: 12,
            is_verified: true,
          },
          {
            provider_id: 'prv-2',
            role: 'PHYSIOTHERAPIST',
            full_name: 'Bambang Physio',
            specialization: 'Ortopedi',
            str_number: 'STR-222',
            hourly_rate: 220000,
            rating: 3.7,
            total_reviews: 3,
            is_verified: true,
          },
        ],
        meta: {
          page: 1,
          limit: 9,
          total_records: 2,
          total_pages: 1,
          timestamp: '',
          request_id: '',
        },
      });

    render(
      <QueryClientProvider client={queryClient}>
        <ProviderDirectory />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Gagal memuat mitra');
    });

    await userEvent.click(screen.getByRole('button', { name: /coba lagi/i }));

    await waitFor(() => {
      expect(screen.getByText('Ns. Ratna Sari')).toBeInTheDocument();
      expect(screen.getByText('Bambang Physio')).toBeInTheDocument();
    });

    await userEvent.selectOptions(screen.getByLabelText(/rating minimal/i), '4');
    expect(screen.getByText('Ns. Ratna Sari')).toBeInTheDocument();
    expect(screen.queryByText('Bambang Physio')).not.toBeInTheDocument();
  });
});
