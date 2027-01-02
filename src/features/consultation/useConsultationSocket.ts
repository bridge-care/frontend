import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient } from '@/lib/apiClient';
import type { ChatMessage, WebRTCSignalData } from './types';

export interface MessageFailure {
  message_id?: string;
  code: 'SESSION_ENDED' | 'RETRY_LATER' | 'MESSAGE_REJECTED';
  message: string;
}

interface UseConsultationSocketOptions {
  consultationId: string;
  enabled?: boolean;
  onMessageReceived?: (msg: ChatMessage) => void;
  onMessageFailed?: (failure: MessageFailure) => void;
  onSignalReceived?: (signal: WebRTCSignalData) => void;
  onSessionEngaged?: (data: {
    consultation_id: string;
    max_duration_seconds: number;
    started_at: string;
  }) => void;
  onSessionWarning?: (data: { remaining_seconds: number; message: string }) => void;
  onSessionTerminated?: (reason: string) => void;
}

const MAX_RECONNECT_ATTEMPTS = 3;

export function useConsultationSocket({
  consultationId,
  enabled = true,
  onMessageReceived,
  onMessageFailed,
  onSignalReceived,
  onSessionEngaged,
  onSessionWarning,
  onSessionTerminated,
}: UseConsultationSocketOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const normalClosedRef = useRef(false);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handlersRef = useRef({
    onMessageReceived,
    onMessageFailed,
    onSignalReceived,
    onSessionEngaged,
    onSessionWarning,
    onSessionTerminated,
  });

  useEffect(() => {
    handlersRef.current = {
      onMessageReceived,
      onMessageFailed,
      onSignalReceived,
      onSessionEngaged,
      onSessionWarning,
      onSessionTerminated,
    };
  });

  const sendEvent = useCallback((event: string, data: unknown): boolean => {
    const socket = wsRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) return false;
    try {
      socket.send(JSON.stringify({ event, data }));
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    if (!consultationId || !enabled) return;
    let disposed = false;
    let attemptCount = 0;
    normalClosedRef.current = false;

    const connectSocket = async () => {
      try {
        const ticketRes = await apiClient.post<{ ticket: string }>(
          `/api/v1/consultations/${encodeURIComponent(consultationId)}/ws-ticket`
        );
        if (disposed) return;

        const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsHost = window.location.host;
        const wsUrl = `${wsProtocol}//${wsHost}/ws/consultations?ticket=${encodeURIComponent(ticketRes.ticket)}`;
        const socket = new WebSocket(wsUrl);
        wsRef.current = socket;

        socket.onopen = () => {
          attemptCount = 0;
          setIsConnected(true);
          setIsReconnecting(false);
          setReconnectAttempt(0);
          setError(null);
        };

        socket.onmessage = (event) => {
          if (disposed) return;
          try {
            const parsed = JSON.parse(event.data as string) as {
              event: string;
              data: unknown;
            };
            const h = handlersRef.current;
            if (parsed.event === 'SEND_MESSAGE') {
              h.onMessageReceived?.(parsed.data as ChatMessage);
            } else if (parsed.event === 'MESSAGE_FAILED') {
              h.onMessageFailed?.(parsed.data as MessageFailure);
            } else if (parsed.event === 'WEBRTC_SIGNAL') {
              h.onSignalReceived?.(parsed.data as WebRTCSignalData);
            } else if (parsed.event === 'SESSION_ENGAGED') {
              h.onSessionEngaged?.(
                parsed.data as {
                  consultation_id: string;
                  max_duration_seconds: number;
                  started_at: string;
                }
              );
            } else if (parsed.event === 'SESSION_WARNING') {
              h.onSessionWarning?.(
                parsed.data as { remaining_seconds: number; message: string }
              );
            } else if (parsed.event === 'SESSION_TERMINATED') {
              normalClosedRef.current = true;
              const term = parsed.data as { reason?: string } | undefined;
              h.onSessionTerminated?.(term?.reason || 'MAX_DURATION_REACHED');
            }
          } catch {
            setError('Format pesan WebSocket tidak valid.');
          }
        };

        socket.onclose = (event) => {
          if (disposed) return;
          setIsConnected(false);
          if (event.code === 1000) {
            normalClosedRef.current = true;
            handlersRef.current.onSessionTerminated?.(event.reason || 'NORMAL_CLOSURE');
            return;
          }
          if (normalClosedRef.current) {
            return;
          }
          if (attemptCount < MAX_RECONNECT_ATTEMPTS) {
            const delayMs = 1000 * Math.pow(2, attemptCount);
            attemptCount += 1;
            setReconnectAttempt(attemptCount);
            setIsReconnecting(true);
            reconnectTimerRef.current = setTimeout(() => {
              if (!disposed && !normalClosedRef.current) {
                void connectSocket();
              }
            }, delayMs);
          } else {
            setIsReconnecting(false);
            setError('Koneksi real-time terputus setelah batas percobaan ulang.');
          }
        };

        socket.onerror = () => {
          setError('Koneksi WebSocket mengalami gangguan.');
        };
      } catch (err: unknown) {
        if (disposed) return;
        setIsReconnecting(false);
        setError(
          err instanceof Error ? err.message : 'Gagal memperoleh tiket WebSocket.'
        );
      }
    };

    void connectSocket();

    return () => {
      disposed = true;
      normalClosedRef.current = true;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      const socket = wsRef.current;
      wsRef.current = null;
      socket?.close(1000, 'Component unmounted');
    };
  }, [consultationId, enabled]);

  return { isConnected, isReconnecting, reconnectAttempt, error, sendEvent };
}
