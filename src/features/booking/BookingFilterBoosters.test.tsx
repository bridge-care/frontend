import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/apiClient';
import { ProviderDirectory } from './ProviderDirectory';
import { ServiceCatalogPage } from './ServiceCatalogPage';
import { listProviders, listServices } from './api';

vi.mock('./api', () => ({
  listServices: vi.fn(),
  listProviders: vi.fn(),
}));

function wrap(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('ServiceCatalogPage & ProviderDirectory filters', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('menyaring layanan berdasarkan kata kunci, kategori, tarif, reset filter, dan menampilkan error state', async () => {
    const user = userEvent.setup();
    vi.mocked(listServices).mockResolvedValue([
      {
        id: 's-1',
        service_name: 'Perawatan Luka',
        category: 'Nursing',
        description: 'Steril',
        base_rate: 150000,
        is_active: true,
      },
      {
        id: 's-2',
        service_name: 'Terapi Stroke',
        category: 'Physiotherapy',
        description: 'Rehab',
        base_rate: 300000,
        is_active: true,
      },
    ]);

    const view = wrap(<ServiceCatalogPage onSelectService={vi.fn()} />);
    expect(await screen.findByText('Perawatan Luka')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Kategori'), 'Nursing');
    await user.type(screen.getByLabelText('Tarif Maksimal (Rp)'), '100000');
    expect(
      await screen.findByText('Katalog Layanan Tidak Ditemukan')
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Atur Ulang Penyaring/i }));
    await user.type(screen.getByLabelText('Cari Layanan'), 'Terapi');
    expect(screen.getByText('Terapi Stroke')).toBeInTheDocument();
    view.unmount();

    vi.mocked(listServices).mockRejectedValueOnce(
      new ApiError({ statusCode: 500, message: 'Katalog error', requestId: 'req-cat-1' })
    );
    wrap(<ServiceCatalogPage />);
    expect(await screen.findByText('Katalog error')).toBeInTheDocument();
  });

  it('menyaring profesi, spesialisasi, rating, tarif, pagination, dan menampilkan error state pada ProviderDirectory', async () => {
    const user = userEvent.setup();
    vi.mocked(listProviders).mockResolvedValue({
      data: [
        {
          provider_id: 'pr-1',
          full_name: 'Ns. Ratna',
          role: 'NURSE',
          specialization: 'Luka',
          str_number: 'STR-1',
          hourly_rate: 180000,
          rating: 4.8,
          total_reviews: 10,
          is_verified: true,
        },
        {
          provider_id: 'pr-2',
          full_name: 'Ns. Rini',
          role: 'NURSE',
          specialization: 'Umum',
          str_number: 'STR-2',
          hourly_rate: 250000,
          rating: 3.5,
          total_reviews: 4,
          is_verified: true,
        },
      ],
      meta: {
        timestamp: '',
        request_id: '',
        page: 1,
        limit: 9,
        total_records: 20,
        total_pages: 3,
      },
    });

    const view = wrap(<ProviderDirectory onSelectProvider={vi.fn()} />);
    expect(await screen.findByText('Ns. Ratna')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Rating Minimal'), '4.5');
    expect(screen.queryByText('Ns. Rini')).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Tarif Maksimal (Rp)'), '100000');
    expect(await screen.findByText('Belum Ada Tenaga Medis Siaga')).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Tarif Maksimal (Rp)'));

    await user.selectOptions(screen.getByLabelText('Profesi'), 'NURSE');
    fireEvent.change(screen.getByLabelText('Spesialisasi'), {
      target: { value: 'Luka' },
    });
    await user.click(await screen.findByRole('button', { name: /Berikutnya/i }));
    await waitFor(() => {
      expect(listProviders).toHaveBeenCalledWith(
        expect.objectContaining({ role: 'NURSE', specialization: 'Luka', page: 2 })
      );
    });
    await user.click(screen.getByRole('button', { name: /Sebelumnya/i }));
    view.unmount();

    vi.mocked(listProviders).mockRejectedValueOnce(
      new ApiError({ statusCode: 500, message: 'Dir error', requestId: 'req-dir-1' })
    );
    wrap(<ProviderDirectory />);
    expect(await screen.findByText('Dir error')).toBeInTheDocument();
  });
});
