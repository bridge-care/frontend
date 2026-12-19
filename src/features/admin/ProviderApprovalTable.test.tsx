import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/apiClient';
import { ProviderApprovalTable } from './ProviderApprovalTable';
import { listAdminProviders, verifyAdminProvider } from './api';

vi.mock('./api', () => ({
  listAdminProviders: vi.fn(),
  verifyAdminProvider: vi.fn(),
}));

function renderWithClient(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

const sampleProvider = {
  id: 'prov-1',
  user_id: 'usr-1',
  full_name: 'Ns. Dewi Lestari',
  email: 'dewi@bridgecare.id',
  phone_number: '081234567890',
  role: 'NURSE' as const,
  specialization: 'Perawatan Luka',
  str_number: 'STR-2026-001',
  sip_number: 'SIP-2026-009',
  str_document_url: '/uploads/str/dewi.pdf',
  sip_document_url: '/uploads/sip/dewi.pdf',
  hourly_rate: 150000,
  rating: 4.8,
  total_reviews: 12,
  is_verified: false,
  verification_status: 'PENDING' as const,
  created_at: '2026-12-01T10:00:00Z',
};

describe('ProviderApprovalTable', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('meninjau dokumen STR/SIP dan menyetujui tenaga medis menjadi VERIFIED', async () => {
    const user = userEvent.setup();
    vi.mocked(listAdminProviders).mockResolvedValue({
      data: [sampleProvider],
      meta: {
        timestamp: '2026-12-01T10:00:00Z',
        request_id: 'req-prov-1',
        page: 1,
        limit: 10,
        total_records: 1,
        total_pages: 1,
      },
    });
    vi.mocked(verifyAdminProvider).mockResolvedValue({
      ...sampleProvider,
      verification_status: 'VERIFIED',
    });

    renderWithClient(<ProviderApprovalTable />);
    expect(await screen.findByText('Ns. Dewi Lestari')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Tinjau Berkas/i }));
    const reviewDialog = within(await screen.findByRole('dialog'));
    expect(reviewDialog.getByText('STR-2026-001')).toBeInTheDocument();
    expect(reviewDialog.getByText('SIP-2026-009')).toBeInTheDocument();
    expect(reviewDialog.getByRole('link', { name: /Buka Berkas STR/i })).toHaveAttribute(
      'href',
      '/uploads/str/dewi.pdf'
    );

    await user.click(reviewDialog.getByRole('button', { name: /Setujui & Verifikasi/i }));
    await waitFor(() => {
      expect(verifyAdminProvider).toHaveBeenCalledWith('prov-1', {
        status: 'VERIFIED',
        rejection_reason: null,
      });
    });
  });

  it('menolak tenaga medis beserta alasan penolakan dan menampilkan empty/error state', async () => {
    const user = userEvent.setup();
    vi.mocked(listAdminProviders).mockResolvedValue({
      data: [sampleProvider],
      meta: {
        timestamp: '2026-12-01T10:00:00Z',
        request_id: 'req-prov-2',
        page: 1,
        limit: 10,
        total_records: 1,
        total_pages: 1,
      },
    });
    vi.mocked(verifyAdminProvider).mockResolvedValue({
      ...sampleProvider,
      verification_status: 'REJECTED',
    });

    const first = renderWithClient(<ProviderApprovalTable />);
    await user.click(await screen.findByRole('button', { name: /Tinjau Berkas/i }));
    const reasonInput = await screen.findByLabelText(/Alasan Penolakan/i);
    await user.type(reasonInput, 'Foto STR buram');
    await user.click(screen.getByRole('button', { name: /Tolak Verifikasi/i }));

    await waitFor(() => {
      expect(verifyAdminProvider).toHaveBeenCalledWith('prov-1', {
        status: 'REJECTED',
        rejection_reason: 'Foto STR buram',
      });
    });
    first.unmount();

    vi.mocked(listAdminProviders).mockResolvedValueOnce({
      data: [],
      meta: {
        timestamp: '2026-12-01T10:00:00Z',
        request_id: 'req-prov-empty',
        page: 1,
        limit: 10,
        total_records: 0,
        total_pages: 1,
      },
    });
    const empty = renderWithClient(<ProviderApprovalTable />);
    expect(
      await screen.findByText(/Tidak ada tenaga medis dalam antrean verifikasi/i)
    ).toBeInTheDocument();
    empty.unmount();

    vi.mocked(listAdminProviders).mockRejectedValueOnce(
      new ApiError({
        statusCode: 500,
        code: 'SERVER_ERROR',
        message: 'Gagal memuat mitra',
        requestId: 'req-adm-err',
      })
    );
    renderWithClient(<ProviderApprovalTable />);
    expect(await screen.findByText('Gagal memuat mitra')).toBeInTheDocument();
  });
});
