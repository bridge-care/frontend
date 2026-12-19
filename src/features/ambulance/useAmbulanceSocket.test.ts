import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAmbulanceSocket } from './useAmbulanceSocket';
import { requestAmbulanceWsTicket } from './api';

vi.mock('./api', () => ({
  requestAmbulanceWsTicket: vi.fn(),
}));

class FakeWebSocket {
  static instances: FakeWebSocket[] = [];
  url: string;
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: ((event: { code: number; reason?: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  close = vi.fn();

  constructor(url: string) {
    this.url = url;
    FakeWebSocket.instances.push(this);
  }
}

describe('useAmbulanceSocket', () => {
  beforeEach(() => {
    FakeWebSocket.instances = [];
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.stubGlobal('WebSocket', FakeWebSocket);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('memakai tiket 30 detik tanpa JWT di URL dan meneruskan event telemetri', async () => {
    vi.mocked(requestAmbulanceWsTicket).mockResolvedValueOnce({
      ticket: 'tiket-amb-30s',
      expires_in_seconds: 30,
    });
    const onLocationUpdated = vi.fn();
    const onStatusUpdated = vi.fn();
    const onDispatchCreated = vi.fn();

    const { result, unmount } = renderHook(() =>
      useAmbulanceSocket({
        requestId: 'req-123',
        onLocationUpdated,
        onStatusUpdated,
        onDispatchCreated,
      })
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(requestAmbulanceWsTicket).toHaveBeenCalledWith('req-123');
    expect(FakeWebSocket.instances).toHaveLength(1);
    const socket = FakeWebSocket.instances[0];
    expect(socket.url).toContain('/ws/ambulance?ticket=tiket-amb-30s');
    expect(socket.url).not.toContain('token=');
    expect(socket.url).not.toContain('jwt');

    act(() => {
      socket.onopen?.();
    });
    expect(result.current.isConnected).toBe(true);

    act(() => {
      socket.onmessage?.({
        data: JSON.stringify({
          event: 'LOCATION_UPDATED',
          data: {
            request_id: 'req-123',
            fleet_id: 'fleet-1',
            latitude: -6.2,
            longitude: 106.84,
            estimated_arrival_minutes: 7,
          },
        }),
      });
      socket.onmessage?.({
        data: JSON.stringify({
          event: 'STATUS_UPDATED',
          data: {
            request_id: 'req-123',
            current_status: 'EN_ROUTE_PICKUP',
          },
        }),
      });
      socket.onmessage?.({
        data: JSON.stringify({
          event: 'DISPATCH_CREATED',
          data: {
            request_id: 'req-123',
            request_code: 'AMB-001',
            status: 'FLEET_ASSIGNED',
          },
        }),
      });
    });

    expect(onLocationUpdated).toHaveBeenCalledWith(
      expect.objectContaining({ fleet_id: 'fleet-1', estimated_arrival_minutes: 7 })
    );
    expect(onStatusUpdated).toHaveBeenCalledWith(
      expect.objectContaining({ current_status: 'EN_ROUTE_PICKUP' })
    );
    expect(onDispatchCreated).toHaveBeenCalledWith(
      expect.objectContaining({ request_code: 'AMB-001' })
    );

    unmount();
    expect(socket.close).toHaveBeenCalledWith(1000, 'Component unmounted');
  });

  it('tidak menyambung ulang saat close code 1000 dan mencatat galat JSON tidak valid', async () => {
    vi.mocked(requestAmbulanceWsTicket).mockResolvedValueOnce({
      ticket: 'tiket-normal',
    });

    const { result } = renderHook(() => useAmbulanceSocket({ enabled: true }));

    await act(async () => {
      await Promise.resolve();
    });
    const socket = FakeWebSocket.instances[0];

    act(() => {
      socket.onmessage?.({ data: '{invalid' });
    });
    expect(result.current.error).toContain('tidak valid');

    act(() => {
      socket.onclose?.({ code: 1000 });
      vi.advanceTimersByTime(10_000);
    });
    expect(requestAmbulanceWsTicket).toHaveBeenCalledTimes(1);
    expect(result.current.isReconnecting).toBe(false);
  });

  it('melakukan backoff reconnect pada close abnormal 1006', async () => {
    vi.mocked(requestAmbulanceWsTicket)
      .mockResolvedValueOnce({ ticket: 'tiket-1' })
      .mockResolvedValueOnce({ ticket: 'tiket-2' });

    const { result } = renderHook(() => useAmbulanceSocket({ requestId: 'req-9' }));

    await act(async () => {
      await Promise.resolve();
    });
    const socket1 = FakeWebSocket.instances[0];

    act(() => {
      socket1.onerror?.();
      socket1.onclose?.({ code: 1006 });
    });
    expect(result.current.isReconnecting).toBe(true);

    await act(async () => {
      vi.advanceTimersByTime(1000);
      await Promise.resolve();
    });
    expect(requestAmbulanceWsTicket).toHaveBeenCalledTimes(2);
    expect(FakeWebSocket.instances).toHaveLength(2);
  });

  it('menghentikan reconnect setelah tiga kegagalan abnormal dan menangani gagal tiket', async () => {
    vi.mocked(requestAmbulanceWsTicket).mockRejectedValueOnce(new Error('Tiket ditolak'));

    const failedHook = renderHook(() => useAmbulanceSocket({ enabled: true }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(failedHook.result.current.error).toBe('Tiket ditolak');
    failedHook.unmount();

    vi.mocked(requestAmbulanceWsTicket).mockResolvedValue({ ticket: 'tiket-ulang' });
    const retryHook = renderHook(() => useAmbulanceSocket({ enabled: true }));
    await act(async () => {
      await Promise.resolve();
    });

    for (let i = 0; i < 4; i++) {
      const current = FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
      await act(async () => {
        current.onclose?.({ code: 1006 });
        vi.advanceTimersByTime(10_000);
        await Promise.resolve();
      });
    }
    expect(retryHook.result.current.error).toContain('terputus');
    retryHook.unmount();
  });
});
