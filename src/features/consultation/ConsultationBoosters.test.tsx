import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DoctorConsultationSchedule } from './DoctorConsultationSchedule';
import { MedicalPrescriptionForm } from './MedicalPrescriptionForm';
import { createConsultation, fileConsultationSummary, listMyConsultations } from './api';
import { listProviders } from '@/features/booking/api';
import { useAuthStore } from '@/stores/authStore';

vi.mock('./api', () => ({
  listMyConsultations: vi.fn(),
  createConsultation: vi.fn(),
  fileConsultationSummary: vi.fn(),
  getDoctorSchedules: vi.fn().mockResolvedValue([]),
}));

vi.mock('@/features/booking/api', () => ({
  listProviders: vi.fn(),
}));

describe('Consultation schedule & prescription boosters', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      user: {
        id: 'pat-1',
        email: 'p@bridgecare.id',
        full_name: 'Pasien',
        role: 'PATIENT',
        is_verified: true,
      },
      accessToken: 'tok',
      isAuthenticated: true,
      isBootstrapping: false,
    });
  });

  it('memicu pembayaran dan aksi gabung/ringkasan pada DoctorConsultationSchedule', async () => {
    const user = userEvent.setup();
    const onJoinRoom = vi.fn();
    const onInitiatePayment = vi.fn();
    vi.mocked(listMyConsultations).mockResolvedValue([
      {
        id: 'c-1',
        consultation_code: 'CSL-01',
        patient_id: 'pat-1',
        doctor_id: 'doc-1',
        status: 'ACTIVE',
        max_duration_seconds: 1800,
        price: 150000,
        created_at: '2026-12-01T10:00:00Z',
        updated_at: '2026-12-01T10:00:00Z',
      },
    ]);
    vi.mocked(listProviders).mockResolvedValue({
      data: [
        {
          provider_id: 'doc-1',
          full_name: 'Dr. Handoko',
          role: 'DOCTOR',
          specialization: 'Penyakit Dalam',
          str_number: 'STR-D1',
          hourly_rate: 150000,
          rating: 4.9,
          total_reviews: 10,
          is_verified: true,
        },
      ],
      meta: {
        timestamp: '',
        request_id: '',
        page: 1,
        limit: 20,
        total_records: 1,
        total_pages: 1,
      },
    });
    vi.mocked(createConsultation).mockResolvedValueOnce({
      consultation_id: 'c-new',
      consultation_code: 'CSL-NEW',
      status: 'PENDING_PAYMENT',
      price: 150000,
      payment_details: {
        order_id: 'ORDER-CSL-1',
        snap_token: 'snap-1',
        redirect_url: 'https://sandbox.midtrans.com/pay/1',
      },
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <DoctorConsultationSchedule
            onJoinRoom={onJoinRoom}
            onInitiatePayment={onInitiatePayment}
          />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText('Dr. Handoko')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Konsultasi$/i }));
    await waitFor(() => {
      expect(onInitiatePayment).toHaveBeenCalledWith(
        expect.objectContaining({ orderId: 'ORDER-CSL-1', consultationId: 'c-new' })
      );
    });
  });

  it('menambah obat, memvalidasi kosong, dan mengirim resep pada MedicalPrescriptionForm', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    vi.mocked(fileConsultationSummary).mockResolvedValueOnce({
      id: 'c-1',
      consultation_code: 'CSL-01',
      patient_id: 'pat-1',
      doctor_id: 'doc-1',
      status: 'SUMMARY_FILED',
      max_duration_seconds: 1800,
      price: 150000,
      created_at: '2026-12-01T10:00:00Z',
      updated_at: '2026-12-01T10:00:00Z',
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MedicalPrescriptionForm
          consultationId="c-1"
          onSuccess={onSuccess}
          onCancel={vi.fn()}
        />
      </QueryClientProvider>
    );

    await user.click(screen.getByRole('button', { name: /Kirim Resume & Resep/i }));
    expect(
      await screen.findByText(/Ringkasan diagnosa medis wajib diisi/i)
    ).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/Catatan Diagnosa & Resume Medis/i),
      'Febris hari kedua'
    );
    await user.click(screen.getByRole('button', { name: /Tambah Obat/i }));
    await user.type(screen.getByLabelText('Nama obat 1'), 'Paracetamol');
    await user.type(screen.getByLabelText('Dosis obat 1'), '3x1');
    await user.click(screen.getByRole('button', { name: 'Hapus obat 2' }));
    await user.click(screen.getByRole('button', { name: /Kirim Resume & Resep/i }));

    await waitFor(() => {
      expect(fileConsultationSummary).toHaveBeenCalledWith(
        'c-1',
        expect.objectContaining({ medical_summary: 'Febris hari kedua' })
      );
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
  });
});
