import { useState, useEffect, useRef, useCallback } from 'react';
import { apiClient } from '@/lib/apiClient';
import type { ChatMessage, WebRTCSignalData } from './types';

interface UseConsultationSocketOptions {
  consultationId: string;
  onMessageReceived?: (msg: ChatMessage) => void;
  onSignalReceived?: (signal: WebRTCSignalData) => void;
  onSessionEngaged?: (data: {
    consultation_id: string;
    max_duration_seconds: number;
    started_at: string;
  }) => void;
  onSessionWarning?: (data: { remaining_seconds: number; message: string }) => void;
  onSessionTerminated?: (reason: string) => void;
}

export function useConsultationSocket({
  consultationId,
  onMessageReceived,
  onSignalReceived,
  onSessionEngaged,
  onSessionWarning,
  onSessionTerminated,
}: UseConsultationSocketOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const normalClosedRef = useRef(false);
  const handlersRef = useRef({
    onMessageReceived,
    onSignalReceived,
    onSessionEngaged,
    onSessionWarning,
    onSessionTerminated,
  });

  useEffect(() => {
    handlersRef.current = {
      onMessageReceived,
      onSignalReceived,
      onSessionEngaged,
      onSessionWarning,
      onSessionTerminated,
    };
  });

  const sendEvent = useCallback((event: string, data: unknown) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ event, data }));
    }
  }, []);

  useEffect(() => {
    if (!consultationId) return;
    let disposed = false;
    normalClosedRef.current = false;

    const connectSocket = async () => {
      try {
        const ticketRes = await apiClient.post<{ ticket: string }>(
          `/api/v1/consultations/${consultationId}/ws-ticket`
        );
        if (disposed) return;

        const ticket = ticketRes.ticket;
        const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsHost = window.location.host;
        const wsUrl = `${wsProtocol}//${wsHost}/ws/consultations?ticket=${ticket}`;

        const socket = new WebSocket(wsUrl);
        wsRef.current = socket;

        socket.onopen = () => {
          setIsConnected(true);
          setError(null);
        };

        socket.onmessage = (event) => {
          try {
            const parsed = JSON.parse(event.data) as {
              event: string;
              data: unknown;
            };
            const handlers = handlersRef.current;
            if (parsed.event === 'SEND_MESSAGE') {
              handlers.onMessageReceived?.(parsed.data as ChatMessage);
            } else if (parsed.event === 'WEBRTC_SIGNAL') {
              handlers.onSignalReceived?.(parsed.data as WebRTCSignalData);
            } else if (parsed.event === 'SESSION_ENGAGED') {
              handlers.onSessionEngaged?.(
                parsed.data as {
                  consultation_id: string;
                  max_duration_seconds: number;
                  started_at: string;
                }
              );
            } else if (parsed.event === 'SESSION_WARNING') {
              handlers.onSessionWarning?.(
                parsed.data as { remaining_seconds: number; message: string }
              );
            } else if (parsed.event === 'SESSION_TERMINATED') {
              normalClosedRef.current = true;
              const termData = parsed.data as { reason?: string } | undefined;
              handlers.onSessionTerminated?.(termData?.reason || 'MAX_DURATION_REACHED');
            }
          } catch (e) {
            console.error(e);
          }
        };

        socket.onclose = (event) => {
          setIsConnected(false);
          if (event.code === 1000 || normalClosedRef.current) {
            return;
          }
        };

        socket.onerror = () => {
          setError('Koneksi WebSocket terputus.');
        };
      } catch (err: unknown) {
        if (disposed) return;
        const message =
          err instanceof Error ? err.message : 'Gagal memperoleh tiket WebSocket.';
        setError(message);
      }
    };

    void connectSocket();

    return () => {
      disposed = true;
      if (wsRef.current) {
        normalClosedRef.current = true;
        wsRef.current.close(1000, 'Component unmounted');
      }
    };
  }, [consultationId]);

  return { isConnected, error, sendEvent };
}
