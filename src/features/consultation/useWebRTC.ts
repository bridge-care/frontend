import { useCallback, useEffect, useRef, useState } from 'react';
import type { WebRTCSignalData } from './types';
import { useIceServers } from './useIceServers';
import { useLocalMedia } from './useLocalMedia';

interface UseWebRTCOptions {
  consultationId: string;
  sendSignal: (signal: WebRTCSignalData) => void;
  isOfferInitiator?: boolean;
  enabled?: boolean;
}

const MAX_PENDING_ICE_CANDIDATES = 100;

export function useWebRTC({
  consultationId,
  sendSignal,
  isOfferInitiator = false,
  enabled = true,
}: UseWebRTCOptions) {
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const iceServers = useIceServers(consultationId, enabled);
  const {
    localStream,
    localStreamRef,
    isAudioMuted,
    isVideoDisabled,
    isMediaSupported,
    initLocalMedia,
    toggleAudio,
    toggleVideo,
    stopLocalMedia,
  } = useLocalMedia();

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const enabledRef = useRef(enabled);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  const setupPeerConnection = useCallback(
    (stream: MediaStream | null) => {
      if (pcRef.current) pcRef.current.close();
      const pc = new RTCPeerConnection({ iceServers });
      pcRef.current = pc;

      if (stream) {
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));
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

  const flushPendingCandidates = useCallback(async (pc: RTCPeerConnection) => {
    const queued = pendingCandidatesRef.current.splice(0);
    for (const cand of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch {
        continue;
      }
    }
  }, []);

  const initiateOffer = useCallback(async () => {
    if (!isOfferInitiator || !enabledRef.current) return;
    let stream = localStreamRef.current;
    if (!stream) stream = await initLocalMedia();
    if (!enabledRef.current) return;
    const pc = setupPeerConnection(stream);
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      sendSignal({ consultation_id: consultationId, type: 'OFFER', sdp: offer.sdp });
    } catch {
      return;
    }
  }, [
    consultationId,
    initLocalMedia,
    isOfferInitiator,
    localStreamRef,
    sendSignal,
    setupPeerConnection,
  ]);

  const handleRemoteSignal = useCallback(
    async (signal: WebRTCSignalData) => {
      if (!enabledRef.current) return;
      if (signal.consultation_id && signal.consultation_id !== consultationId) return;

      let pc = pcRef.current;
      if (!pc) {
        const stream = localStreamRef.current || (await initLocalMedia());
        if (!enabledRef.current) return;
        pc = setupPeerConnection(stream);
      }

      try {
        if (signal.type === 'OFFER' && signal.sdp) {
          await pc.setRemoteDescription(
            new RTCSessionDescription({ type: 'offer', sdp: signal.sdp })
          );
          await flushPendingCandidates(pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendSignal({
            consultation_id: consultationId,
            type: 'ANSWER',
            sdp: answer.sdp,
          });
        } else if (signal.type === 'ANSWER' && signal.sdp) {
          await pc.setRemoteDescription(
            new RTCSessionDescription({ type: 'answer', sdp: signal.sdp })
          );
          await flushPendingCandidates(pc);
        } else if (signal.type === 'CANDIDATE' && signal.candidate) {
          if (!pc.remoteDescription) {
            if (pendingCandidatesRef.current.length < MAX_PENDING_ICE_CANDIDATES) {
              pendingCandidatesRef.current.push(signal.candidate);
            }
            return;
          }
          await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
        }
      } catch {
        return;
      }
    },
    [
      consultationId,
      flushPendingCandidates,
      initLocalMedia,
      localStreamRef,
      sendSignal,
      setupPeerConnection,
    ]
  );

  useEffect(() => {
    let cancelled = false;
    if (enabled) {
      void Promise.resolve().then(() => {
        if (!cancelled) return initLocalMedia();
        return null;
      });
    }
    return () => {
      cancelled = true;
      stopLocalMedia();
      pendingCandidatesRef.current = [];
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
    };
  }, [enabled, initLocalMedia, stopLocalMedia]);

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
