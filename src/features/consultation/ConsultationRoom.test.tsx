import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { ConsultationRoom } from './ConsultationRoom';

vi.mock('@/lib/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/apiClient')>();
  return {
    ...actual,
    apiClient: {
      get: vi.fn(),
      post: vi.fn(),
    },
  };
});

vi.mock('./useConsultationSocket', () => ({
  useConsultationSocket: () => ({
    isConnected: true,
    isReconnecting: false,
    reconnectAttempt: 0,
    error: null,
    sendEvent: vi.fn(),
  }),
}));

vi.mock('./useWebRTC', () => ({
  useWebRTC: () => ({
    localStream: null,
    remoteStream: null,
    isAudioMuted: false,
    isVideoDisabled: false,
    isMediaSupported: true,
    toggleAudio: vi.fn(),
    toggleVideo: vi.fn(),
    initiateOffer: vi.fn(),
    handleRemoteSignal: vi.fn(),
  }),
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

describe('ConsultationRoom Component', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    useAuthStore.getState().clearAuth();
    vi.clearAllMocks();
  });

  it('renders payload.file_url attachment and lets DOCTOR end active session early', async () => {
    useAuthStore.getState().setSession(
      {
        id: 'doc-1',
        email: 'handoko@bridgecare.id',
        full_name: 'dr. Handoko',
        role: 'DOCTOR',
        is_verified: true,
      },
      'doc-tok'
    );

    vi.mocked(apiClient.get).mockImplementation((url) => {
      if (url === '/api/v1/consultations/c-room-1') {
        return Promise.resolve({
          id: 'c-room-1',
          consultation_code: 'CONS-ROOM-01',
          patient_id: 'pat-1',
          doctor_id: 'doc-1',
          max_duration_seconds: 1800,
          price: 150000,
          status: 'ACTIVE',
        });
      }
      return Promise.resolve([
        {
          id: 'msg-1',
          consultation_id: 'c-room-1',
          sender_id: 'pat-1',
          message_type: 'IMAGE',
          content: 'hasil-lab.png',
          payload: { file_url: '/api/v1/uploads/11111111-1111-4111-8111-111111111111' },
          sent_at: '2026-12-19T08:00:00Z',
        },
      ]);
    });

    vi.mocked(apiClient.post).mockResolvedValueOnce({ status: 'CONSULTATION_ENDED' });

    const onOpenPrescription = vi.fn();

    render(
      <QueryClientProvider client={queryClient}>
        <ConsultationRoom
          consultationId="c-room-1"
          onLeaveRoom={vi.fn()}
          onOpenPrescriptionForm={onOpenPrescription}
          onOpenSummary={vi.fn()}
        />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('ID: CONS-ROOM-01')).toBeInTheDocument();
      expect(screen.getByAltText('hasil-lab.png')).toHaveAttribute(
        'src',
        'blob:/api/v1/uploads/11111111-1111-4111-8111-111111111111'
      );
    });

    await userEvent.click(screen.getByRole('button', { name: /akhiri konsultasi/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/api/v1/consultations/c-room-1/end');
      expect(screen.getByText('Sesi Telekonsultasi Berakhir')).toBeInTheDocument();
    });

    await userEvent.click(
      screen.getByRole('button', { name: /isi resume & resep obat/i })
    );
    expect(onOpenPrescription).toHaveBeenCalledTimes(1);
  });

  it('shows waiting room for PAID_WAITING_DOCTOR consultation', async () => {
    useAuthStore.getState().setSession(
      {
        id: 'pat-1',
        email: 'sarah@bridgecare.id',
        full_name: 'Sarah',
        role: 'PATIENT',
        is_verified: true,
      },
      'pat-tok'
    );

    vi.mocked(apiClient.get).mockImplementation((url) => {
      if (url === '/api/v1/consultations/c-wait-1') {
        return Promise.resolve({
          id: 'c-wait-1',
          consultation_code: 'CONS-WAIT-01',
          patient_id: 'pat-1',
          doctor_id: 'doc-1',
          max_duration_seconds: 1800,
          price: 150000,
          status: 'PAID_WAITING_DOCTOR',
        });
      }
      return Promise.resolve([]);
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ConsultationRoom consultationId="c-wait-1" onLeaveRoom={vi.fn()} />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Ruang Tunggu Telekonsultasi')).toBeInTheDocument();
    });
    expect(
      screen.queryByRole('button', { name: /akhiri konsultasi/i })
    ).not.toBeInTheDocument();
  });
});
