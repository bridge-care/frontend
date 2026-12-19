import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/apiClient';
import { useConsultationSocket } from './useConsultationSocket';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    post: vi.fn(),
  },
}));

const socketInstances: MockWebSocket[] = [];

class MockWebSocket {
  static OPEN = 1;
  url: string;
  readyState = 0;
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: ((event: { code: number; reason: string }) => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(url: string) {
    this.url = url;
    socketInstances.push(this);
    setTimeout(() => {
      this.readyState = 1;
      this.onopen?.();
    }, 5);
  }

  send = vi.fn();
  close = vi.fn((code = 1000, reason = '') => {
    this.readyState = 3;
    this.onclose?.({ code, reason });
  });
}

describe('useConsultationSocket Hook', () => {
  beforeEach(() => {
    socketInstances.length = 0;
    vi.stubGlobal('WebSocket', MockWebSocket);
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('obtains ticket via HTTP post and opens WebSocket without JWT in query', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      ticket: 'mock-secure-ticket-123',
    } as never);

    const { result, unmount } = renderHook(() =>
      useConsultationSocket({ consultationId: 'c-test-01' })
    );

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v1/consultations/c-test-01/ws-ticket'
      );
      expect(result.current.isConnected).toBe(true);
    });

    expect(socketInstances[0].url).toContain(
      '/ws/consultations?ticket=mock-secure-ticket-123'
    );
    expect(socketInstances[0].url).not.toContain('token=');
    unmount();
  });

  it('handles close code 1000 cleanly without triggering reconnect loop', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      ticket: 'mock-secure-ticket-456',
    } as never);
    const onTerminated = vi.fn();

    const { result } = renderHook(() =>
      useConsultationSocket({
        consultationId: 'c-test-02',
        onSessionTerminated: onTerminated,
      })
    );

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true);
    });

    act(() => {
      socketInstances[0].close(1000, 'Session ended');
    });

    expect(onTerminated).toHaveBeenCalledWith('Session ended');
    expect(result.current.isReconnecting).toBe(false);
    expect(apiClient.post).toHaveBeenCalledTimes(1);
  });

  it('retries abnormal close 1006 with backoff and updates reconnectAttempt', async () => {
    vi.mocked(apiClient.post)
      .mockResolvedValueOnce({ ticket: 't-1' } as never)
      .mockResolvedValueOnce({ ticket: 't-2' } as never);

    const { result, unmount } = renderHook(() =>
      useConsultationSocket({ consultationId: 'c-test-03' })
    );

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true);
    });

    act(() => {
      socketInstances[0].onclose?.({ code: 1006, reason: 'Abnormal' });
    });

    expect(result.current.isReconnecting).toBe(true);
    expect(result.current.reconnectAttempt).toBe(1);

    await waitFor(
      () => {
        expect(apiClient.post).toHaveBeenCalledTimes(2);
      },
      { timeout: 2500 }
    );
    unmount();
  });

  it('memproses event message, signal, engage, warning, termination, sendEvent, dan JSON rusak', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({ ticket: 't-ev' } as never);
    const onMessageReceived = vi.fn();
    const onSignalReceived = vi.fn();
    const onSessionEngaged = vi.fn();
    const onSessionWarning = vi.fn();
    const onSessionTerminated = vi.fn();

    const { result, unmount } = renderHook(() =>
      useConsultationSocket({
        consultationId: 'c-ev',
        onMessageReceived,
        onSignalReceived,
        onSessionEngaged,
        onSessionWarning,
        onSessionTerminated,
      })
    );

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true);
    });

    const sock = socketInstances[0];
    act(() => {
      sock.onmessage?.({
        data: JSON.stringify({ event: 'SEND_MESSAGE', data: { id: 'm1' } }),
      });
      sock.onmessage?.({
        data: JSON.stringify({ event: 'WEBRTC_SIGNAL', data: { type: 'offer' } }),
      });
      sock.onmessage?.({
        data: JSON.stringify({
          event: 'SESSION_ENGAGED',
          data: { consultation_id: 'c-ev', max_duration_seconds: 1800 },
        }),
      });
      sock.onmessage?.({
        data: JSON.stringify({
          event: 'SESSION_WARNING',
          data: { remaining_seconds: 60 },
        }),
      });
      sock.onmessage?.({
        data: JSON.stringify({ event: 'SESSION_TERMINATED', data: { reason: 'done' } }),
      });
      sock.onmessage?.({ data: '{invalid-json' });
      sock.onerror?.();
      result.current.sendEvent('SEND_MESSAGE', { content: 'hi' });
    });

    expect(onMessageReceived).toHaveBeenCalledTimes(1);
    expect(onSignalReceived).toHaveBeenCalledTimes(1);
    expect(onSessionEngaged).toHaveBeenCalledTimes(1);
    expect(onSessionWarning).toHaveBeenCalledTimes(1);
    expect(onSessionTerminated).toHaveBeenCalledTimes(1);
    expect(sock.send).toHaveBeenCalledWith(
      JSON.stringify({ event: 'SEND_MESSAGE', data: { content: 'hi' } })
    );
    unmount();
  });
});
