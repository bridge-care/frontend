import { useEffect, useState } from 'react';
import { getIceServers } from './api';

export function useIceServers(): RTCIceServer[] {
  const [iceServers, setIceServers] = useState<RTCIceServer[]>([
    { urls: 'stun:stun.l.google.com:19302' },
  ]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const servers = await getIceServers();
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
  }, []);

  return iceServers;
}
