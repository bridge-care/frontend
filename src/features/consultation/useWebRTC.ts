import { useState, useEffect, useRef, useCallback } from 'react';
import { apiClient } from '@/lib/apiClient';
import type { WebRTCSignalData, ICEServerConfig } from './types';

interface UseWebRTCOptions {
  consultationId: string;
  sendSignal: (signal: WebRTCSignalData) => void;
  enabled?: boolean;
}

export function useWebRTC({
  consultationId,
  sendSignal,
  enabled = true,
}: UseWebRTCOptions) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoDisabled, setIsVideoDisabled] = useState(false);
  const [isMediaSupported, setIsMediaSupported] = useState(true);
  const [iceServers, setIceServers] = useState<RTCIceServer[]>([
    { urls: 'stun:stun.l.google.com:19302' },
  ]);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function fetchICEServers() {
      try {
        const servers = await apiClient.get<ICEServerConfig[]>(
          '/api/v1/consultations/ice-servers'
        );
        if (Array.isArray(servers) && isMounted) {
          const formatted: RTCIceServer[] = servers.map((s) => ({
            urls: s.urls,
            username: s.username,
            credential: s.credential,
          }));
          if (formatted.length > 0) {
            setIceServers(formatted);
          }
        }
      } catch (e) {
        console.error(e);
      }
    }
    void fetchICEServers();
    return () => {
      isMounted = false;
    };
  }, []);

  const initLocalMedia = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setIsMediaSupported(false);
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: true,
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      setIsMediaSupported(true);
      return stream;
    } catch {
      try {
        const audioOnlyStream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: false,
        });
        localStreamRef.current = audioOnlyStream;
        setLocalStream(audioOnlyStream);
        setIsVideoDisabled(true);
        setIsMediaSupported(true);
        return audioOnlyStream;
      } catch {
        setIsMediaSupported(false);
        return null;
      }
    }
  }, []);

  const setupPeerConnection = useCallback(
    (stream: MediaStream | null) => {
      if (pcRef.current) {
        pcRef.current.close();
      }

      const pc = new RTCPeerConnection({ iceServers });
      pcRef.current = pc;

      if (stream) {
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });
      }

      pc.ontrack = (event) => {
        if (event.streams && event.streams[0]) {
          setRemoteStream(event.streams[0]);
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal({
            consultation_id: consultationId,
            type: 'CANDIDATE',
            candidate: event.candidate.toJSON(),
          });
        }
      };

      return pc;
    },
    [consultationId, iceServers, sendSignal]
  );

  const initiateOffer = useCallback(async () => {
    let stream = localStreamRef.current;
    if (!stream) {
      stream = await initLocalMedia();
    }
    const pc = setupPeerConnection(stream);
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      sendSignal({
        consultation_id: consultationId,
        type: 'OFFER',
        sdp: offer.sdp,
      });
    } catch (e) {
      console.error(e);
    }
  }, [consultationId, initLocalMedia, sendSignal, setupPeerConnection]);

  const handleRemoteSignal = useCallback(
    async (signal: WebRTCSignalData) => {
      let pc = pcRef.current;
      if (!pc) {
        let stream = localStreamRef.current;
        if (!stream) {
          stream = await initLocalMedia();
        }
        pc = setupPeerConnection(stream);
      }

      if (signal.type === 'OFFER' && signal.sdp) {
        try {
          await pc.setRemoteDescription(
            new RTCSessionDescription({ type: 'offer', sdp: signal.sdp })
          );
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendSignal({
            consultation_id: consultationId,
            type: 'ANSWER',
            sdp: answer.sdp,
          });
        } catch (e) {
          console.error(e);
        }
      } else if (signal.type === 'ANSWER' && signal.sdp) {
        try {
          await pc.setRemoteDescription(
            new RTCSessionDescription({ type: 'answer', sdp: signal.sdp })
          );
        } catch (e) {
          console.error(e);
        }
      } else if (signal.type === 'CANDIDATE' && signal.candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
        } catch (e) {
          console.error(e);
        }
      }
    },
    [consultationId, initLocalMedia, sendSignal, setupPeerConnection]
  );

  const toggleAudio = useCallback(() => {
    if (localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks();
      if (audioTracks.length > 0) {
        const nextState = !audioTracks[0].enabled;
        audioTracks[0].enabled = nextState;
        setIsAudioMuted(!nextState);
      }
    }
  }, []);

  const toggleVideo = useCallback(() => {
    if (localStreamRef.current) {
      const videoTracks = localStreamRef.current.getVideoTracks();
      if (videoTracks.length > 0) {
        const nextState = !videoTracks[0].enabled;
        videoTracks[0].enabled = nextState;
        setIsVideoDisabled(!nextState);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (enabled) {
      void Promise.resolve().then(() => {
        if (!cancelled) {
          return initLocalMedia();
        }
        return null;
      });
    }
    return () => {
      cancelled = true;
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (pcRef.current) {
        pcRef.current.close();
      }
    };
  }, [enabled, initLocalMedia]);

  return {
    localStream,
    remoteStream,
    isAudioMuted,
    isVideoDisabled,
    isMediaSupported,
    toggleAudio,
    toggleVideo,
    initiateOffer,
    handleRemoteSignal,
  };
}
