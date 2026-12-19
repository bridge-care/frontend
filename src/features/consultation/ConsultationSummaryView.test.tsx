import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { ConsultationSummaryView } from './ConsultationSummaryView';

vi.mock('@/lib/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/apiClient')>();
  return {
    ...actual,
    apiClient: {
      get: vi.fn(),
    },
  };
});

describe('ConsultationSummaryView Component', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    useAuthStore.getState().clearAuth();
    vi.clearAllMocks();
  });

  it('handles error retry and displays medical summary with structured e-prescription', async () => {
    useAuthStore.getState().setSession(
      {
        id: 'pat-1',
        email: 'sarah@bridgecare.id',
        full_name: 'Sarah',
        role: 'PATIENT',
        is_verified: true,
      },
      'tok-pat'
    );

    vi.mocked(apiClient.get)
      .mockRejectedValueOnce(
        new ApiError({
          message: 'Ringkasan konsultasi tidak tersedia',
          statusCode: 500,
          requestId: 'req-sum-500',
        })
      )
      .mockResolvedValueOnce({
        id: 'c-sum-1',
        consultation_code: 'CONS-SUM-01',
        patient_id: 'pat-1',
        doctor_id: 'doc-1',
        max_duration_seconds: 1800,
        price: 150000,
        status: 'SUMMARY_FILED',
        medical_summary: 'ISPA ringan, istirahat 3 hari dan minum air putih.',
        prescription_data: {
          medicines: [
            { name: 'Paracetamol 500mg', dosage: '3x1 sesudah makan', quantity: 10 },
          ],
        },
      });

    render(
      <QueryClientProvider client={queryClient}>
        <ConsultationSummaryView consultationId="c-sum-1" onBack={vi.fn()} />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Ringkasan konsultasi tidak tersedia'
      );
    });

    await userEvent.click(screen.getByRole('button', { name: /coba lagi/i }));

    await waitFor(() => {
      expect(screen.getByText('Kode: CONS-SUM-01')).toBeInTheDocument();
      expect(
        screen.getByText('ISPA ringan, istirahat 3 hari dan minum air putih.')
      ).toBeInTheDocument();
      expect(screen.getByText('Paracetamol 500mg')).toBeInTheDocument();
      expect(screen.getByText('3x1 sesudah makan')).toBeInTheDocument();
    });
  });

  it('displays empty state with doctor action when summary is not yet filed', async () => {
    useAuthStore.getState().setSession(
      {
        id: 'doc-1',
        email: 'doc@bridgecare.id',
        full_name: 'dr. Handoko',
        role: 'DOCTOR',
        is_verified: true,
      },
      'tok-doc'
    );

    vi.mocked(apiClient.get).mockResolvedValueOnce({
      id: 'c-sum-2',
      consultation_code: 'CONS-SUM-02',
      patient_id: 'pat-1',
      doctor_id: 'doc-1',
      max_duration_seconds: 1800,
      price: 150000,
      status: 'CONSULTATION_ENDED',
      medical_summary: null,
      prescription_data: null,
    });

    const onOpenForm = vi.fn();

    render(
      <QueryClientProvider client={queryClient}>
        <ConsultationSummaryView
          consultationId="c-sum-2"
          onBack={vi.fn()}
          onOpenPrescriptionForm={onOpenForm}
        />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Resume Medis Belum Diisi')).toBeInTheDocument();
    });

    await userEvent.click(
      screen.getByRole('button', { name: /isi resume & resep obat/i })
    );
    expect(onOpenForm).toHaveBeenCalledTimes(1);
  });
});
