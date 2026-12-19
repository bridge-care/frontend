import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BookingSummaryModal } from './BookingSummaryModal';
import { MedicalActionSummaryForm } from './MedicalActionSummaryForm';
import { createBookingSummary } from './api';

vi.mock('./api', () => ({
  createBookingSummary: vi.fn(),
}));

describe('BookingSummaryModal & MedicalActionSummaryForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('merender detail tanda vital dan catatan klinis pada BookingSummaryModal', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <BookingSummaryModal
        booking={{
          id: 'b-1',
          booking_code: 'BK-100',
          patient_id: 'p-1',
          healthcare_provider_id: 'pr-1',
          service_address: 'Jl. Merdeka',
          start_time: '2026-12-20T09:00:00Z',
          end_time: '2026-12-20T10:00:00Z',
          base_price: 200000,
          total_price: 200000,
          status: 'COMPLETED',
          created_at: '2026-12-01T00:00:00Z',
          updated_at: '2026-12-01T00:00:00Z',
          action_summary: {
            id: 'sum-1',
            booking_id: 'b-1',
            healthcare_provider_id: 'pr-1',
            blood_pressure: '120/80',
            heart_rate_bpm: 76,
            temperature_celsius: 36.6,
            oxygen_saturation: 98,
            clinical_notes: 'Luka bersih dan kering.',
            recommendations: 'Kontrol 3 hari lagi.',
            recorded_at: '2026-12-20T10:05:00Z',
          },
        }}
        onClose={onClose}
      />
    );

    expect(screen.getByText('120/80 mmHg')).toBeInTheDocument();
    expect(screen.getByText('76 bpm')).toBeInTheDocument();
    expect(screen.getByText('98%')).toBeInTheDocument();
    expect(screen.getByText('Luka bersih dan kering.')).toBeInTheDocument();
    expect(screen.getByText('Kontrol 3 hari lagi.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Tutup$/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('memvalidasi dan menyimpan seluruh input tanda vital pada MedicalActionSummaryForm', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    vi.mocked(createBookingSummary).mockResolvedValueOnce({
      id: 'sum-2',
      booking_id: 'b-2',
      healthcare_provider_id: 'pr-1',
      blood_pressure: '115/75',
      heart_rate_bpm: 72,
      temperature_celsius: 36.5,
      oxygen_saturation: 99,
      clinical_notes: 'Pasien stabil.',
      recommendations: 'Istirahat.',
      recorded_at: '2026-12-20T10:05:00Z',
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MedicalActionSummaryForm
          bookingId="b-2"
          bookingCode="BK-200"
          onSuccess={onSuccess}
        />
      </QueryClientProvider>
    );

    const bp = screen.getByLabelText(/Tekanan Darah/i);
    await user.clear(bp);
    await user.type(bp, '115/75');
    const hr = screen.getByLabelText(/Detak Jantung/i);
    await user.clear(hr);
    await user.type(hr, '72');
    const temp = screen.getByLabelText(/Suhu Tubuh/i);
    await user.clear(temp);
    await user.type(temp, '36.5');
    const spo2 = screen.getByLabelText(/Saturasi Oksigen/i);
    await user.clear(spo2);
    await user.type(spo2, '99');
    await user.type(screen.getByLabelText(/Catatan Klinis/i), 'Pasien stabil.');
    await user.type(screen.getByLabelText(/Saran Lanjutan/i), 'Istirahat.');
    await user.click(screen.getByRole('button', { name: /Simpan Ringkasan/i }));

    await waitFor(() => {
      expect(createBookingSummary).toHaveBeenCalledWith(
        'b-2',
        expect.objectContaining({
          blood_pressure: '115/75',
          heart_rate_bpm: 72,
          oxygen_saturation: 99,
        })
      );
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
  });
});
