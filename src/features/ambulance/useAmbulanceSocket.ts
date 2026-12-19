import { useEffect, useRef, useState } from 'react';
import { requestAmbulanceWsTicket } from './api';
import type {
  AmbulanceDispatchEvent,
  AmbulanceLocationEvent,
  AmbulanceStatusEvent,
} from './types';

interface UseAmbulanceSocketOptions {
  requestId?: string;
  enabled?: boolean;
  onLocationUpdated?: (event: AmbulanceLocationEvent) => void;
  onStatusUpdated?: (event: AmbulanceStatusEvent) => void;
  onDispatchCreated?: (event: AmbulanceDispatchEvent) => void;
}

const MAX_RECONNECT_ATTEMPTS = 3;

export function useAmbulanceSocket({
  requestId,
  enabled = true,
  onLocationUpdated,
  onStatusUpdated,
  onDispatchCreated,
}: UseAmbulanceSocketOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const normalClosedRef = useRef(false);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handlersRef = useRef({
    onLocationUpdated,
    onStatusUpdated,
    onDispatchCreated,
  });

  useEffect(() => {
    handlersRef.current = {
      onLocationUpdated,
      onStatusUpdated,
      onDispatchCreated,
    };
  });

  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    let attemptCount = 0;
    normalClosedRef.current = false;

    const connect = async () => {
      try {
        const ticketRes = await requestAmbulanceWsTicket(requestId);
        if (disposed) return;

        const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsHost = window.location.host;
        const wsUrl = `${wsProto}//${wsHost}/ws/ambulance?ticket=${encodeURIComponent(ticketRes.ticket)}`;
        const socket = new WebSocket(wsUrl);
        wsRef.current = socket;

        socket.onopen = () => {
          attemptCount = 0;
          setIsConnected(true);
          setIsReconnecting(false);
          setError(null);
        };

        socket.onmessage = (event) => {
          try {
            const parsed = JSON.parse(event.data as string) as {
              event: string;
              data: unknown;
            };
            const h = handlersRef.current;
            if (parsed.event === 'LOCATION_UPDATED') {
              h.onLocationUpdated?.(parsed.data as AmbulanceLocationEvent);
            } else if (parsed.event === 'STATUS_UPDATED') {
              h.onStatusUpdated?.(parsed.data as AmbulanceStatusEvent);
            } else if (parsed.event === 'DISPATCH_CREATED') {
              h.onDispatchCreated?.(parsed.data as AmbulanceDispatchEvent);
            }
          } catch {
            setError('Format pembaruan telemetri WebSocket tidak valid.');
          }
        };

        socket.onclose = (event) => {
          setIsConnected(false);
          if (event.code === 1000 || normalClosedRef.current || disposed) {
            return;
          }
          if (attemptCount < MAX_RECONNECT_ATTEMPTS) {
            const delay = 1000 * Math.pow(2, attemptCount);
            attemptCount += 1;
            setIsReconnecting(true);
            reconnectTimerRef.current = setTimeout(() => {
              if (!disposed && !normalClosedRef.current) {
                void connect();
              }
            }, delay);
          } else {
            setIsReconnecting(false);
            setError('Sambungan peta waktu nyata terputus.');
          }
        };

        socket.onerror = () => {
          setError('Gangguan koneksi WebSocket ambulans.');
        };
      } catch (err) {
        if (disposed) return;
        setIsReconnecting(false);
        setError(
          err instanceof Error
            ? err.message
            : 'Gagal memperoleh tiket WebSocket ambulans.'
        );
      }
    };

    void connect();

    return () => {
      disposed = true;
      normalClosedRef.current = true;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close(1000, 'Component unmounted');
      }
    };
  }, [enabled, requestId]);

  return { isConnected, isReconnecting, error };
}
