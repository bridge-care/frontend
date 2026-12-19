import { useEffect, useState } from 'react';
import { getIceServers } from './api';

export function useIceServers(consultationId: string, enabled = true): RTCIceServer[] {
  const [iceServers, setIceServers] = useState<RTCIceServer[]>([
    { urls: 'stun:stun.l.google.com:19302' },
  ]);

  useEffect(() => {
    if (!consultationId || !enabled) return;
    let active = true;
    void (async () => {
      try {
        const servers = await getIceServers(consultationId);
        if (!active || !Array.isArray(servers) || servers.length === 0) return;
        setIceServers(
          servers.map((s) => ({
            urls: s.urls,
            username: s.username,
            credential: s.credential,
          }))
        );
      } catch {
        return;
      }
    })();
    return () => {
      active = false;
    };
  }, [consultationId, enabled]);

  return iceServers;
}
