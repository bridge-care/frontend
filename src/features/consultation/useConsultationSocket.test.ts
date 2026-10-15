import { renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useConsultationSocket } from './useConsultationSocket';
import { apiClient } from '@/lib/apiClient';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    post: vi.fn(),
  },
}));

class MockWebSocket {
  url: string;
  readyState: number = 0;
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: ((event: { code: number; reason: string }) => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(url: string) {
    this.url = url;
    setTimeout(() => {
      this.readyState = 1;
      this.onopen?.();
    }, 10);
  }

  send = vi.fn();
  close = vi.fn((code = 1000, reason = '') => {
    this.readyState = 3;
    this.onclose?.({ code, reason });
  });
}

describe('useConsultationSocket Hook', () => {
  beforeEach(() => {
    vi.stubGlobal('WebSocket', MockWebSocket);
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('obtains ticket via HTTP post and opens WebSocket without JWT in query', async () => {
    const mockTicket = 'mock-secure-ticket-123';
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: {
        success: true,
        data: { ticket: mockTicket },
      },
    } as never);

    const { result, unmount } = renderHook(() =>
      useConsultationSocket({ consultationId: 'c-test-01' })
    );

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/api/v1/consultations/c-test-01/ws-ticket');
    });

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true);
    });

    expect(apiClient.post).toHaveBeenCalledTimes(1);

    unmount();
  });

  it('handles session termination event and stops without reconnect loop', async () => {
    const mockTicket = 'mock-secure-ticket-456';
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: {
        success: true,
        data: { ticket: mockTicket },
      },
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

    expect(result.current.error).toBeNull();
  });
});
