import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/apiClient';
import { useWebRTC } from './useWebRTC';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
  },
}));

const peerConnections: MockRTCPeerConnection[] = [];

class MockRTCPeerConnection {
  remoteDescription: RTCSessionDescription | null = null;
  ontrack: ((ev: { streams: MediaStream[] }) => void) | null = null;
  onicecandidate: ((ev: { candidate: RTCIceCandidate | null }) => void) | null = null;
  addTrack = vi.fn();
  createOffer = vi.fn().mockResolvedValue({ type: 'offer', sdp: 'sdp-offer' });
  createAnswer = vi.fn().mockResolvedValue({ type: 'answer', sdp: 'sdp-answer' });
  setLocalDescription = vi.fn().mockResolvedValue(undefined);
  setRemoteDescription = vi
    .fn()
    .mockImplementation(async (desc: RTCSessionDescription) => {
      this.remoteDescription = desc;
    });
  addIceCandidate = vi.fn().mockResolvedValue(undefined);
  close = vi.fn();

  constructor() {
    peerConnections.push(this);
  }
}

describe('useWebRTC Hook', () => {
  beforeEach(() => {
    peerConnections.length = 0;
    vi.stubGlobal('RTCPeerConnection', MockRTCPeerConnection);
    vi.stubGlobal(
      'RTCSessionDescription',
      class {
        type: string;
        sdp: string;
        constructor(init: { type: string; sdp: string }) {
          this.type = init.type;
          this.sdp = init.sdp;
        }
      }
    );
    vi.stubGlobal(
      'RTCIceCandidate',
      class {
        candidate?: string;
        constructor(init: RTCIceCandidateInit) {
          this.candidate = init.candidate;
        }
      }
    );
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [],
          getAudioTracks: () => [],
          getVideoTracks: () => [],
        }),
      },
    });
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('prevents non-initiator (PATIENT) from sending SDP offer and queues early ICE candidates', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce([
      { urls: ['turn:turn.bridgecare.local:3478'], username: 'u', credential: 'p' },
    ]);
    const sendSignal = vi.fn();

    const { result } = renderHook(() =>
      useWebRTC({
        consultationId: 'cons-webrtc-1',
        sendSignal,
        isOfferInitiator: false,
        enabled: true,
      })
    );

    await waitFor(() => {
      expect(apiClient.get).toHaveBeenCalledWith(
        '/api/v1/consultations/cons-webrtc-1/ice-servers'
      );
    });

    await act(async () => {
      await result.current.initiateOffer();
    });
    expect(sendSignal).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.handleRemoteSignal({
        consultation_id: 'cons-webrtc-1',
        type: 'CANDIDATE',
        candidate: { candidate: 'cand-early' },
      });
    });

    expect(peerConnections[0].addIceCandidate).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.handleRemoteSignal({
        consultation_id: 'cons-webrtc-1',
        type: 'OFFER',
        sdp: 'remote-offer-sdp',
      });
    });

    expect(peerConnections[0].setRemoteDescription).toHaveBeenCalled();
    expect(peerConnections[0].addIceCandidate).toHaveBeenCalledTimes(1);
    expect(sendSignal).toHaveBeenCalledWith({
      consultation_id: 'cons-webrtc-1',
      type: 'ANSWER',
      sdp: 'sdp-answer',
    });
  });

  it('allows DOCTOR initiator to create and dispatch SDP offer', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce([]);
    const sendSignal = vi.fn();

    const { result } = renderHook(() =>
      useWebRTC({
        consultationId: 'cons-webrtc-2',
        sendSignal,
        isOfferInitiator: true,
        enabled: true,
      })
    );

    await act(async () => {
      await result.current.initiateOffer();
    });

    expect(sendSignal).toHaveBeenCalledWith({
      consultation_id: 'cons-webrtc-2',
      type: 'OFFER',
      sdp: 'sdp-offer',
    });
  });

  it('ignores OFFER signal when enabled is false without calling getUserMedia', async () => {
    const sendSignal = vi.fn();
    const { result } = renderHook(() =>
      useWebRTC({
        consultationId: 'cons-webrtc-disabled',
        sendSignal,
        isOfferInitiator: false,
        enabled: false,
      })
    );

    await act(async () => {
      await result.current.handleRemoteSignal({
        consultation_id: 'cons-webrtc-disabled',
        type: 'OFFER',
        sdp: 'remote-offer-sdp',
      });
    });

    expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled();
    expect(sendSignal).not.toHaveBeenCalled();
    expect(apiClient.get).not.toHaveBeenCalled();
  });
});
