import { useCallback, useRef, useState } from 'react';

export function useLocalMedia() {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoDisabled, setIsVideoDisabled] = useState(false);
  const [isMediaSupported, setIsMediaSupported] = useState(true);
  const localStreamRef = useRef<MediaStream | null>(null);

  const initLocalMedia = useCallback(async (): Promise<MediaStream | null> => {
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

  const toggleAudio = useCallback(() => {
    if (!localStreamRef.current) return;
    const tracks = localStreamRef.current.getAudioTracks();
    if (tracks.length > 0) {
      const next = !tracks[0].enabled;
      tracks[0].enabled = next;
      setIsAudioMuted(!next);
    }
  }, []);

  const toggleVideo = useCallback(() => {
    if (!localStreamRef.current) return;
    const tracks = localStreamRef.current.getVideoTracks();
    if (tracks.length > 0) {
      const next = !tracks[0].enabled;
      tracks[0].enabled = next;
      setIsVideoDisabled(!next);
    }
  }, []);

  const stopLocalMedia = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    setLocalStream(null);
  }, []);

  return {
    localStream,
    localStreamRef,
    isAudioMuted,
    isVideoDisabled,
    isMediaSupported,
    initLocalMedia,
    toggleAudio,
    toggleVideo,
    stopLocalMedia,
  };
}
