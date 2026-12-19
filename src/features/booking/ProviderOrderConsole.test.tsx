import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/apiClient';
import { ProviderOrderConsole } from './ProviderOrderConsole';

vi.mock('@/lib/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/apiClient')>();
  return {
    ...actual,
    apiClient: {
      getPaginated: vi.fn(),
      patch: vi.fn(),
      post: vi.fn(),
    },
  };
});

describe('ProviderOrderConsole & MedicalActionSummaryForm', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();
  });

  it('transitions booking lifecycle status and submits vital signs summary', async () => {
    vi.mocked(apiClient.getPaginated).mockResolvedValue({
      data: [
        {
          id: 'bkg-confirmed',
          booking_code: 'HC-100',
          patient_id: 'pat-1',
          healthcare_provider_id: 'prv-1',
          start_time: '2026-12-20T09:00:00Z',
          end_time: '2026-12-20T11:00:00Z',
          service_address: 'Jl. Melati No. 5',
          base_price: 300000,
          total_price: 300000,
          status: 'CONFIRMED',
          created_at: '2026-12-19T00:00:00Z',
          updated_at: '2026-12-19T00:00:00Z',
        },
        {
          id: 'bkg-service',
          booking_code: 'HC-200',
          patient_id: 'pat-2',
          healthcare_provider_id: 'prv-1',
          start_time: '2026-12-20T13:00:00Z',
          end_time: '2026-12-20T15:00:00Z',
          service_address: 'Jl. Mawar No. 9',
          base_price: 300000,
          total_price: 300000,
          status: 'IN_SERVICE',
          created_at: '2026-12-19T00:00:00Z',
          updated_at: '2026-12-19T00:00:00Z',
        },
      ],
      meta: {
        page: 1,
        limit: 10,
        total_records: 2,
        total_pages: 1,
        timestamp: '',
        request_id: '',
      },
    });

    vi.mocked(apiClient.patch).mockResolvedValueOnce({});
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      id: 'sum-1',
      booking_id: 'bkg-service',
      healthcare_provider_id: 'prv-1',
      blood_pressure: '120/80',
      heart_rate_bpm: 78,
      temperature_celsius: 36.6,
      clinical_notes: 'Luka bersih dan kondisi stabil.',
      recorded_at: '2026-12-20T14:30:00Z',
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ProviderOrderConsole />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('HC-100')).toBeInTheDocument();
      expect(screen.getByText('HC-200')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByRole('button', { name: /berangkat/i }));
    await waitFor(() => {
      expect(apiClient.patch).toHaveBeenCalledWith(
        '/api/v1/bookings/bkg-confirmed/status',
        { status: 'IN_TRANSIT' }
      );
    });

    await userEvent.click(screen.getByRole('button', { name: /catat tanda vital/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/catatan klinis/i)).toBeInTheDocument();
    });

    await userEvent.type(
      screen.getByLabelText(/catatan klinis/i),
      'Luka bersih dan kondisi stabil.'
    );
    await userEvent.click(
      screen.getByRole('button', { name: /simpan ringkasan tindakan/i })
    );

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v1/bookings/bkg-service/summary',
        expect.objectContaining({
          blood_pressure: '120/80',
          heart_rate_bpm: 78,
          clinical_notes: 'Luka bersih dan kondisi stabil.',
        })
      );
    });
  });
});
