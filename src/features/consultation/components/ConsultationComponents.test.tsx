import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { uploadMedicalDocument } from '@/features/auth/api';
import { ApiError } from '@/lib/apiClient';
import { getDoctorSchedules } from '../api';
import { ConsultationChatPanel } from './ConsultationChatPanel';
import { DoctorBookingCard } from './DoctorBookingCard';
import { MedicineRowList } from './MedicineRowList';
import { ScheduleEditor } from './ScheduleEditor';

vi.mock('@/features/auth/api', () => ({
  uploadMedicalDocument: vi.fn(),
}));

vi.mock('../api', () => ({
  getDoctorSchedules: vi.fn(),
}));

vi.mock('@/lib/authorizedFile', () => ({
  useAuthorizedFileUrl: (url?: string | null) => ({
    objectUrl: url ? `blob:${url}` : null,
    mimeType: 'image/png',
    isLoading: false,
    error: null,
  }),
  openAuthorizedDocument: vi.fn().mockResolvedValue(undefined),
}));

describe('Consultation sub-components', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  it('mengelola tambah, ubah, hapus, dan simpan jadwal pada ScheduleEditor', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();

    render(
      <ScheduleEditor
        initialRows={[]}
        onSave={onSave}
        isSaving={false}
        error={
          new ApiError({ statusCode: 422, message: 'Jam bentrok', requestId: 'req-s1' })
        }
      />
    );

    expect(screen.getByText('Jam bentrok')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Hari'), '3');
    await user.click(screen.getByRole('checkbox', { name: /Aktif/i }));
    const quotaInput = screen.getByLabelText('Kuota');
    await user.clear(quotaInput);
    await user.type(quotaInput, '8');

    await user.click(screen.getByRole('button', { name: /Tambah Sesi Jadwal/i }));
    expect(screen.getAllByLabelText('Hari')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Hapus jadwal 2' }));
    expect(screen.getAllByLabelText('Hari')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: /Simpan Jadwal Praktik/i }));
    expect(onSave).toHaveBeenCalledWith([
      expect.objectContaining({ day_of_week: 3, is_active: false }),
    ]);
  });

  it('mengirim pesan teks dan lampiran serta menangani galat unggah pada ConsultationChatPanel', async () => {
    const user = userEvent.setup();
    const onSendMessage = vi.fn();
    vi.mocked(uploadMedicalDocument)
      .mockResolvedValueOnce({
        id: 'doc-lab-1',
        url: '/api/v1/uploads/44444444-4444-4444-8444-444444444444',
        filename: 'lab.png',
        mime_type: 'image/png',
        size_bytes: 100,
      })
      .mockRejectedValueOnce(
        new ApiError({ statusCode: 413, message: 'Berkas terlalu besar' })
      );

    render(
      <ConsultationChatPanel
        messages={[
          {
            id: 'm-1',
            consultation_id: 'c-1',
            sender_id: 'u-1',
            message_type: 'IMAGE',
            content: 'foto.png',
            payload: { file_url: '/api/v1/uploads/55555555-5555-4555-8555-555555555555' },
            sent_at: '2026-12-01T10:00:00Z',
          },
          {
            id: 'm-2',
            consultation_id: 'c-1',
            sender_id: 'u-2',
            message_type: 'DOCUMENT',
            content: 'hasil.pdf',
            payload: { file_url: '/api/v1/uploads/66666666-6666-4666-8666-666666666666' },
            sent_at: '2026-12-01T10:01:00Z',
          },
        ]}
        currentUserId="u-1"
        isSessionEnded={false}
        inputText="Halo Dokter"
        onInputTextChange={vi.fn()}
        messageError=""
        onSendMessage={onSendMessage}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Kirim pesan' }));
    expect(onSendMessage).toHaveBeenCalledWith({
      content: 'Halo Dokter',
      message_type: 'TEXT',
    });

    const fileInput = screen.getByLabelText('Unggah lampiran obrolan');
    const imgFile = new File(['x'], 'lab.png', { type: 'image/png' });
    await user.upload(fileInput, imgFile);
    await waitFor(() => {
      expect(onSendMessage).toHaveBeenCalledWith({
        content: 'lab.png',
        message_type: 'IMAGE',
        file_url: '/api/v1/uploads/44444444-4444-4444-8444-444444444444',
      });
    });

    const pdfFile = new File(['x'], 'big.pdf', { type: 'application/pdf' });
    await user.upload(fileInput, pdfFile);
    expect(await screen.findByText('Berkas terlalu besar')).toBeInTheDocument();
  });

  it.each([
    'selesai setelah sesi ditutup',
    'gagal setelah sesi ditutup',
    'gagal sebelum sesi ditutup',
  ])('tidak meneruskan hasil unggah yang %s', async (timing) => {
    const user = userEvent.setup();
    const onSendMessage = vi.fn();
    let settleUpload: () => void = () => {
      throw new Error('Unggahan belum dimulai.');
    };
    vi.mocked(uploadMedicalDocument).mockImplementationOnce(
      () =>
        new Promise((resolve, reject) => {
          settleUpload = () => {
            if (timing.startsWith('gagal')) {
              reject(new ApiError({ statusCode: 413, message: 'Berkas terlalu besar' }));
              return;
            }
            resolve({
              id: 'doc-lab-1',
              url: '/api/v1/uploads/44444444-4444-4444-8444-444444444444',
              filename: 'lab.png',
              mime_type: 'image/png',
              size_bytes: 100,
            });
          };
        })
    );
    const props = {
      messages: [],
      inputText: '',
      onInputTextChange: vi.fn(),
      messageError: '',
      onSendMessage,
    };
    const { rerender } = render(
      <ConsultationChatPanel {...props} isSessionEnded={false} />
    );
    await user.upload(
      screen.getByLabelText('Unggah lampiran obrolan'),
      new File(['x'], 'lab.png', { type: 'image/png' })
    );
    if (timing === 'gagal sebelum sesi ditutup') {
      await act(async () => settleUpload());
      expect(screen.getByRole('alert')).toHaveTextContent('Berkas terlalu besar');
    }
    rerender(<ConsultationChatPanel {...props} isSessionEnded />);
    if (timing !== 'gagal sebelum sesi ditutup') {
      await act(async () => settleUpload());
    }
    expect(onSendMessage).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('menawarkan kirim ulang hanya untuk lampiran yang sudah diunggah', async () => {
    const user = userEvent.setup();
    const onSendMessage = vi.fn();
    const attachment = {
      content: 'hasil.pdf',
      message_type: 'DOCUMENT' as const,
      file_url: '/api/v1/uploads/66666666-6666-4666-8666-666666666666',
    };
    const props = {
      messages: [],
      isSessionEnded: false,
      inputText: '',
      onInputTextChange: vi.fn(),
      messageError: '',
      onSendMessage,
    };
    const { rerender } = render(
      <ConsultationChatPanel {...props} retryMessage={attachment} />
    );
    await user.click(screen.getByRole('button', { name: 'Kirim ulang lampiran' }));
    expect(onSendMessage).toHaveBeenCalledWith(attachment);
    expect(uploadMedicalDocument).not.toHaveBeenCalled();

    rerender(
      <ConsultationChatPanel
        {...props}
        retryMessage={{ content: 'Halo', message_type: 'TEXT' }}
      />
    );
    expect(
      screen.queryByRole('button', { name: 'Kirim ulang lampiran' })
    ).not.toBeInTheDocument();
  });

  it('memuat jadwal praktik pada DoctorBookingCard dan mengubah baris MedicineRowList', async () => {
    const user = userEvent.setup();
    const onStartConsultation = vi.fn();
    vi.mocked(getDoctorSchedules).mockResolvedValue([
      {
        id: 'sch-1',
        doctor_id: 'doc-1',
        day_of_week: 1,
        start_time: '09:00:00',
        end_time: '12:00:00',
        max_quota: 5,
        booked_count: 1,
        remaining_quota: 4,
        is_active: true,
      },
    ]);
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={qc}>
        <DoctorBookingCard
          doctor={{
            provider_id: 'doc-1',
            full_name: 'Dr. Handoko',
            role: 'DOCTOR',
            specialization: 'Penyakit Dalam',
            str_number: 'STR-1',
            hourly_rate: 150000,
            rating: 4.9,
            total_reviews: 20,
            is_verified: true,
          }}
          isSubmitting={false}
          onStartConsultation={onStartConsultation}
        />
      </QueryClientProvider>
    );

    await user.click(screen.getByRole('button', { name: /Lihat Jadwal & Kuota/i }));
    expect(await screen.findByText(/Sisa kuota: 4\/5/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Konsultasi$/i }));
    expect(onStartConsultation).toHaveBeenCalledWith('doc-1', null);

    const onAdd = vi.fn();
    const onRemove = vi.fn();
    const onChange = vi.fn();
    render(
      <MedicineRowList
        medicines={[
          { name: 'Paracetamol', dosage: '3x1', quantity: 10 },
          { name: 'Vitamin C', dosage: '1x1', quantity: 5 },
        ]}
        onAdd={onAdd}
        onRemove={onRemove}
        onChange={onChange}
      />
    );
    await user.type(screen.getByLabelText('Jumlah obat 1'), '2');
    await user.click(screen.getByRole('button', { name: 'Hapus obat 2' }));
    expect(onChange).toHaveBeenCalled();
    expect(onRemove).toHaveBeenCalledWith(1);
  });
});
