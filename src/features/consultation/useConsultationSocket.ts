import { useState, useEffect, useRef, useCallback } from 'react';
import { apiClient } from '@/lib/apiClient';
import type { ChatMessage, WebRTCSignalData } from './types';

interface UseConsultationSocketOptions {
  consultationId: string;
  onMessageReceived?: (msg: ChatMessage) => void;
  onSignalReceived?: (signal: WebRTCSignalData) => void;
  onSessionEngaged?: (data: { consultation_id: string; max_duration_seconds: number; started_at: string }) => void;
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

  const connect = useCallback(async () => {
    if (!consultationId) return;
    try {
      const ticketRes = await apiClient.post(`/api/v1/consultations/${consultationId}/ws-ticket`);
      const ticket = ticketRes.data.data.ticket;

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
          const parsed = JSON.parse(event.data);
          const eventType = parsed.event;
          const eventData = parsed.data;

          if (eventType === 'SEND_MESSAGE' && onMessageReceived) {
            onMessageReceived(eventData);
          } else if (eventType === 'WEBRTC_SIGNAL' && onSignalReceived) {
            onSignalReceived(eventData);
          } else if (eventType === 'SESSION_ENGAGED' && onSessionEngaged) {
            onSessionEngaged(eventData);
          } else if (eventType === 'SESSION_WARNING' && onSessionWarning) {
            onSessionWarning(eventData);
          } else if (eventType === 'SESSION_TERMINATED') {
            normalClosedRef.current = true;
            if (onSessionTerminated) {
              onSessionTerminated(eventData?.reason || 'MAX_DURATION_REACHED');
            }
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
      const message =
        err instanceof Error ? err.message : 'Gagal memperoleh tiket WebSocket.';
      setError(message);
    }
  }, [
    consultationId,
    onMessageReceived,
    onSignalReceived,
    onSessionEngaged,
    onSessionWarning,
    onSessionTerminated,
  ]);

  const sendEvent = useCallback((event: string, data: unknown) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ event, data }));
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (wsRef.current) {
        normalClosedRef.current = true;
        wsRef.current.close(1000, 'Component unmounted');
      }
    };
  }, [connect]);

  return { isConnected, error, sendEvent };
}
