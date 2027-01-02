import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { uploadMedicalDocument } from '@/features/auth/api';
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

vi.mock('@/features/auth/api', () => ({
  uploadMedicalDocument: vi.fn(),
}));

class MockWebSocket {
  static OPEN = 1;
  static CLOSED = 3;
  static current: MockWebSocket | undefined;
  readyState = MockWebSocket.OPEN;
  onmessage: ((event: { data: string }) => void) | null = null;
  send = vi.fn();
  close = vi.fn();

  constructor() {
    MockWebSocket.current = this;
  }

  receive(event: string, data: unknown): void {
    act(() => this.onmessage?.({ data: JSON.stringify({ event, data }) }));
  }
}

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
    MockWebSocket.current = undefined;
    vi.stubGlobal('WebSocket', MockWebSocket);
    vi.mocked(apiClient.post).mockImplementation((url) =>
      Promise.resolve(
        url.endsWith('/ws-ticket')
          ? { ticket: 'room-ticket' }
          : { status: 'CONSULTATION_ENDED' }
      )
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function openActiveRoom() {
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
    vi.mocked(apiClient.get).mockImplementation((url) =>
      Promise.resolve(url.endsWith('/messages') ? [] : { status: 'ACTIVE' })
    );
    const room = (consultationId: string) => (
      <QueryClientProvider client={queryClient}>
        <ConsultationRoom consultationId={consultationId} onLeaveRoom={vi.fn()} />
      </QueryClientProvider>
    );
    const { rerender } = render(room('c-room-1'));
    const socket = await waitFor(() => {
      const current = MockWebSocket.current;
      if (!current?.onmessage) throw new Error('WebSocket konsultasi belum siap.');
      return current;
    });
    return {
      input: screen.getByRole('textbox', { name: 'Tulis pesan klinis' }),
      socket,
      user: userEvent.setup(),
      changeRoom: () => rerender(room('c-room-2')),
    };
  }

  const savedMessage = {
    id: 'saved-1',
    consultation_id: 'c-room-1',
    sender_id: 'pat-1',
    message_type: 'TEXT',
    content: 'Halo Dokter',
    sent_at: '2026-12-19T08:00:00Z',
  };
  const retryLater = { code: 'RETRY_LATER', message: 'Pesan gagal tersimpan.' };

  function sentMessageId(socket: MockWebSocket): string {
    const frame = socket.send.mock.calls[socket.send.mock.calls.length - 1]?.[0];
    if (typeof frame !== 'string') throw new Error('Frame pesan tidak ditemukan.');
    return (JSON.parse(frame) as { data: { message_id: string } }).data.message_id;
  }

  it('mempertahankan teks dan menampilkan galat saat WebSocket tertutup', async () => {
    const { input, socket, user } = await openActiveRoom();
    socket.readyState = MockWebSocket.CLOSED;

    await user.type(input, savedMessage.content);
    await user.click(screen.getByRole('button', { name: 'Kirim pesan' }));

    expect(socket.send).not.toHaveBeenCalled();
    expect(input).toHaveValue(savedMessage.content);
    expect(screen.getByRole('alert')).not.toBeEmptyDOMElement();
  });

  it('menahan teks dan mengunci kiriman sampai echo pengirim atau MESSAGE_FAILED', async () => {
    const { input, socket, user } = await openActiveRoom();
    const failedText = 'Pesan kedua';
    const sendButton = screen.getByRole('button', { name: 'Kirim pesan' });

    await user.type(input, `${savedMessage.content}{Enter}`);
    expect(input).toHaveAttribute('readonly');
    expect(input).toHaveValue(savedMessage.content);
    expect(sendButton).toBeDisabled();
    await user.click(sendButton);
    expect(socket.send).toHaveBeenCalledTimes(1);

    socket.receive('SEND_MESSAGE', {
      ...savedMessage,
      id: 'doc-message',
      sender_id: 'doc-1',
    });
    expect(input).toHaveAttribute('readonly');
    expect(input).toHaveValue(savedMessage.content);
    expect(sendButton).toBeDisabled();

    socket.receive('SEND_MESSAGE', {
      ...savedMessage,
      id: sentMessageId(socket),
    });
    expect(input).not.toHaveAttribute('readonly');
    expect(input).toHaveValue('');
    await user.type(input, `${failedText}{Enter}`);
    expect(socket.send).toHaveBeenCalledTimes(2);
    expect(input).toHaveAttribute('readonly');
    expect(input).toHaveValue(failedText);

    socket.receive('MESSAGE_FAILED', {
      ...retryLater,
      message_id: sentMessageId(socket),
    });
    expect(screen.getByRole('alert')).toHaveTextContent(retryLater.message);
    expect(input).not.toHaveAttribute('readonly');
    expect(input).toHaveValue(failedText);

    await user.click(sendButton);
    expect(socket.send).toHaveBeenCalledTimes(3);
  });

  it('mempertahankan fokus input ketika Enter mengirim pesan dan echo diterima', async () => {
    const { input, socket, user } = await openActiveRoom();
    await user.type(input, `${savedMessage.content}{Enter}`);

    expect(input).toBeEnabled();
    expect(input).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Kirim pesan' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Lampirkan berkas' })).toBeDisabled();
    expect(screen.getByLabelText('Unggah lampiran obrolan')).toBeDisabled();

    socket.receive('SEND_MESSAGE', { ...savedMessage, id: sentMessageId(socket) });

    expect(input).toHaveFocus();
    expect(input).toHaveValue('');
  });

  it('menangani MESSAGE_FAILED tanpa message_id dan menghapus galat saat dikirim lagi', async () => {
    const { input, socket, user } = await openActiveRoom();
    await user.type(input, 'Halo Dokter{Enter}');
    expect(input).toHaveValue('Halo Dokter');

    socket.receive('MESSAGE_FAILED', retryLater);

    expect(screen.getByRole('alert')).toHaveTextContent(retryLater.message);
    expect(input).toHaveValue('Halo Dokter');
    expect(socket.send).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Kirim pesan' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(socket.send).toHaveBeenCalledTimes(2);
  });

  it('mencocokkan echo dengan ID dan mengabaikan echo duplikat dari pesan lama', async () => {
    const { input, socket, user } = await openActiveRoom();
    const text = savedMessage.content;

    await user.type(input, `${text}{Enter}`);
    const firstId = sentMessageId(socket);
    expect(firstId).toMatch(/^[0-9a-f-]{36}$/i);
    socket.receive('SEND_MESSAGE', { ...savedMessage, id: firstId });
    expect(input).toHaveValue('');

    await user.type(input, `${text}{Enter}`);
    const secondId = sentMessageId(socket);
    expect(secondId).not.toBe(firstId);

    socket.receive('SEND_MESSAGE', { ...savedMessage, id: firstId });
    expect(input).toHaveAttribute('readonly');
    expect(input).toHaveValue(text);

    socket.receive('SEND_MESSAGE', { ...savedMessage, id: secondId });
    expect(input).not.toHaveAttribute('readonly');
    expect(input).toHaveValue('');
  });

  it('mengabaikan MESSAGE_FAILED dengan ID yang berbeda dari kiriman pending', async () => {
    const { input, socket, user } = await openActiveRoom();
    await user.type(input, 'Pesan yang menunggu{Enter}');
    const messageId = sentMessageId(socket);

    socket.receive('MESSAGE_FAILED', {
      ...retryLater,
      message_id: '00000000-0000-4000-8000-000000000001',
    });
    expect(input).toHaveAttribute('readonly');
    expect(input).toHaveValue('Pesan yang menunggu');

    socket.receive('MESSAGE_FAILED', { ...retryLater, message_id: messageId });
    expect(input).not.toHaveAttribute('readonly');
    expect(input).toHaveValue('Pesan yang menunggu');
  });

  it('membuka ulang kirim setelah timeout dan memakai ulang ID saat retry', async () => {
    const { input, socket, user } = await openActiveRoom();
    const text = 'Pesan tanpa konfirmasi';
    await user.type(input, text);
    vi.useFakeTimers();
    fireEvent.keyDown(input, { key: 'Enter' });
    const messageId = sentMessageId(socket);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });

    socket.receive('MESSAGE_FAILED', { ...retryLater, message_id: messageId });
    expect(input).not.toHaveAttribute('readonly');
    expect(input).toHaveValue(text);
    expect(screen.getByRole('alert')).toHaveTextContent(/konfirmasi/i);

    fireEvent.click(screen.getByRole('button', { name: 'Kirim pesan' }));
    expect(socket.send).toHaveBeenCalledTimes(2);
    expect(sentMessageId(socket)).toBe(messageId);
  });

  it('memakai ID baru ketika isi pesan yang gagal diubah', async () => {
    const { input, socket, user } = await openActiveRoom();
    await user.type(input, 'Pesan awal{Enter}');
    const firstId = sentMessageId(socket);
    socket.receive('MESSAGE_FAILED', { ...retryLater, message_id: firstId });
    await user.clear(input);
    await user.type(input, 'Pesan diubah{Enter}');
    expect(socket.send).toHaveBeenCalledTimes(2);
    expect(sentMessageId(socket)).not.toBe(firstId);
  });

  it.each([false, true])(
    'menangani echo setelah timeout dengan draf berubah: %s',
    async (changed) => {
      const { input, socket, user } = await openActiveRoom();
      await user.type(input, savedMessage.content);
      vi.useFakeTimers();
      fireEvent.keyDown(input, { key: 'Enter' });
      const firstId = sentMessageId(socket);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(15_000);
      });
      if (changed) fireEvent.change(input, { target: { value: 'Draf baru' } });
      socket.receive('SEND_MESSAGE', { ...savedMessage, id: firstId });
      expect(input).toHaveValue(changed ? 'Draf baru' : '');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      fireEvent.change(input, { target: { value: savedMessage.content } });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(sentMessageId(socket)).not.toBe(firstId);
    }
  );

  it.each([false, true])(
    'mempertahankan teks dan membuang ID saat MESSAGE_REJECTED (melewati batas waktu: %s)',
    async (timedOut) => {
      const { input, socket, user } = await openActiveRoom();
      await user.type(input, 'Pesan ditolak');
      vi.useFakeTimers();
      fireEvent.keyDown(input, { key: 'Enter' });
      const firstId = sentMessageId(socket);
      if (timedOut) {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(15_000);
        });
      }
      socket.receive('MESSAGE_FAILED', {
        message_id: firstId,
        code: 'MESSAGE_REJECTED',
        message: 'Pesan ditolak server.',
      });
      expect(input).toHaveValue('Pesan ditolak');
      expect(screen.getByRole('alert')).toHaveTextContent('Pesan ditolak server.');
      fireEvent.click(screen.getByRole('button', { name: 'Kirim pesan' }));
      expect(socket.send).toHaveBeenCalledTimes(2);
      expect(sentMessageId(socket)).not.toBe(firstId);
    }
  );

  it('mengirim ulang lampiran dengan ID yang sama tanpa unggah ulang setelah mengirim teks', async () => {
    const { input, socket, user } = await openActiveRoom();
    const url = '/api/v1/uploads/44444444-4444-4444-8444-444444444444';
    vi.mocked(uploadMedicalDocument).mockResolvedValueOnce({
      id: 'doc-lab-1',
      url,
      filename: 'lab.png',
      mime_type: 'image/png',
      size_bytes: 100,
    });
    await user.upload(
      screen.getByLabelText('Unggah lampiran obrolan'),
      new File(['x'], 'lab.png', { type: 'image/png' })
    );
    const attachmentId = sentMessageId(socket);
    socket.receive('MESSAGE_FAILED', { ...retryLater, message_id: attachmentId });
    await user.type(input, `${savedMessage.content}{Enter}`);
    const textId = sentMessageId(socket);
    expect(textId).not.toBe(attachmentId);
    socket.receive('SEND_MESSAGE', { ...savedMessage, id: textId });

    await user.click(screen.getByRole('button', { name: 'Kirim ulang lampiran' }));
    expect(uploadMedicalDocument).toHaveBeenCalledTimes(1);
    expect(socket.send).toHaveBeenNthCalledWith(
      3,
      JSON.stringify({
        event: 'SEND_MESSAGE',
        data: {
          content: 'lab.png',
          message_type: 'IMAGE',
          file_url: url,
          message_id: attachmentId,
        },
      })
    );
  });

  it.each(['saat lampiran pending', 'setelah batas waktu', 'saat pesan lain pending'])(
    'membuang lampiran yang ditolak %s dan memakai ID baru',
    async (timing) => {
      const { input, socket } = await openActiveRoom();
      const url = '/api/v1/uploads/44444444-4444-4444-8444-444444444444';
      const uploaded = {
        id: 'doc-lab-1',
        url,
        filename: 'lab.png',
        mime_type: 'image/png',
        size_bytes: 100,
      };
      vi.mocked(uploadMedicalDocument)
        .mockResolvedValueOnce(uploaded)
        .mockResolvedValueOnce(uploaded);
      const fileInput = screen.getByLabelText('Unggah lampiran obrolan');
      const file = new File(['x'], 'lab.png', { type: 'image/png' });
      vi.useFakeTimers();
      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [file] } });
      });
      const firstId = sentMessageId(socket);
      if (timing !== 'saat lampiran pending') {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(15_000);
        });
        expect(
          screen.getByRole('button', { name: 'Kirim ulang lampiran' })
        ).toBeInTheDocument();
      }
      const textPending = timing === 'saat pesan lain pending';
      if (textPending) {
        fireEvent.change(input, { target: { value: savedMessage.content } });
        fireEvent.keyDown(input, { key: 'Enter' });
      }

      socket.receive('MESSAGE_FAILED', {
        message_id: firstId,
        code: 'MESSAGE_REJECTED',
        message: 'Lampiran ditolak server.',
      });

      expect(
        screen.queryByRole('button', { name: 'Kirim ulang lampiran' })
      ).not.toBeInTheDocument();
      expect(screen.getByRole('alert')).toHaveTextContent('Lampiran ditolak server.');
      if (textPending) {
        expect(input).toHaveAttribute('readonly');
        expect(input).toHaveValue(savedMessage.content);
        expect(fileInput).toBeDisabled();
        socket.receive('SEND_MESSAGE', { ...savedMessage, id: sentMessageId(socket) });
        expect(input).toHaveValue('');
        expect(screen.getByRole('alert')).toHaveTextContent('Lampiran ditolak server.');
      }
      expect(fileInput).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Lampirkan berkas' })).toBeEnabled();

      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [file] } });
      });
      expect(uploadMedicalDocument).toHaveBeenCalledTimes(2);
      expect(socket.send).toHaveBeenCalledTimes(textPending ? 3 : 2);
      expect(sentMessageId(socket)).not.toBe(firstId);
      const frame = socket.send.mock.calls[socket.send.mock.calls.length - 1]?.[0];
      expect(JSON.parse(frame as string)).toMatchObject({
        event: 'SEND_MESSAGE',
        data: { message_type: 'IMAGE', file_url: url },
      });
    }
  );

  it.each(['setelah batas waktu', 'saat kiriman lain pending'])(
    'menutup sesi saat SESSION_ENDED untuk ID lama tiba %s',
    async (timing) => {
      const { input, socket, user } = await openActiveRoom();
      const draft = 'Draf yang belum selesai';
      await user.type(input, draft);
      vi.mocked(uploadMedicalDocument).mockResolvedValueOnce({
        id: 'doc-lab-1',
        url: '/api/v1/uploads/44444444-4444-4444-8444-444444444444',
        filename: 'lab.png',
        mime_type: 'image/png',
        size_bytes: 100,
      });
      if (timing === 'setelah batas waktu') vi.useFakeTimers();
      await act(async () => {
        fireEvent.change(screen.getByLabelText('Unggah lampiran obrolan'), {
          target: { files: [new File(['x'], 'lab.png', { type: 'image/png' })] },
        });
      });
      const oldId = sentMessageId(socket);
      if (timing === 'setelah batas waktu') {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(15_000);
        });
      } else {
        socket.receive('MESSAGE_FAILED', { ...retryLater, message_id: oldId });
        fireEvent.keyDown(input, { key: 'Enter' });
        expect(input).toHaveAttribute('readonly');
        expect(sentMessageId(socket)).not.toBe(oldId);
      }
      expect(
        screen.getByRole('button', { name: 'Kirim ulang lampiran' })
      ).toBeInTheDocument();
      expect(input).toHaveValue(draft);

      socket.receive('MESSAGE_FAILED', {
        message_id: oldId,
        code: 'SESSION_ENDED',
        message: 'Sesi telah berakhir.',
      });

      expect(screen.getByRole('alert')).toHaveTextContent('Sesi telah berakhir.');
      expect(input).toBeDisabled();
      expect(input).toHaveValue('');
      expect(
        screen.queryByRole('button', { name: 'Kirim ulang lampiran' })
      ).not.toBeInTheDocument();
    }
  );

  it('menghapus draf pending ketika sesi berakhir', async () => {
    const { input, socket, user } = await openActiveRoom();
    await user.type(input, 'Pesan saat sesi aktif{Enter}');
    expect(input).toHaveAttribute('readonly');

    socket.receive('SESSION_TERMINATED', { reason: 'SESSION_ENDED' });

    expect(input).toHaveValue('');
    expect(input).toBeDisabled();
  });

  it('menampilkan galat SESSION_ENDED tanpa memulihkan teks dan menghapus galat ketika pindah konsultasi', async () => {
    const { input, socket, user, changeRoom } = await openActiveRoom();
    await user.type(input, 'Halo Dokter{Enter}');

    socket.receive('MESSAGE_FAILED', {
      message_id: sentMessageId(socket),
      code: 'SESSION_ENDED',
      message: 'Sesi telah berakhir.',
    });

    expect(screen.getByRole('alert')).toHaveTextContent('Sesi telah berakhir.');
    expect(input).toHaveValue('');
    changeRoom();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('menampilkan satu pesan walau id yang sama diterima dua kali', async () => {
    const { socket } = await openActiveRoom();
    const message = { ...savedMessage, sender_id: 'doc-1' };

    socket.receive('SEND_MESSAGE', message);
    socket.receive('SEND_MESSAGE', message);

    expect(screen.getAllByText(message.content)).toHaveLength(1);
  });

  it('menampilkan pesan sendiri di sisi pengirim hanya setelah diterima dari server', async () => {
    const { input, socket, user } = await openActiveRoom();
    await user.type(input, `${savedMessage.content}{Enter}`);
    expect(JSON.parse(socket.send.mock.calls[0]?.[0] as string)).toMatchObject({
      event: 'SEND_MESSAGE',
      data: {
        content: savedMessage.content,
        message_type: 'TEXT',
        message_id: expect.stringMatching(/^[0-9a-f-]{36}$/i),
      },
    });
    expect(screen.queryByText(savedMessage.content)).not.toBeInTheDocument();

    socket.receive('SEND_MESSAGE', {
      ...savedMessage,
      id: sentMessageId(socket),
    });

    expect(
      screen.getByText(savedMessage.content).closest('.items-end')
    ).toBeInTheDocument();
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
