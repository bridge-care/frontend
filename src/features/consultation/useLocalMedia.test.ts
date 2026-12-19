import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useLocalMedia } from './useLocalMedia';

function makeStream(withVideo: boolean) {
  const audioTrack = { enabled: true, stop: vi.fn() };
  const videoTrack = { enabled: true, stop: vi.fn() };
  return {
    audioTrack,
    videoTrack,
    stream: {
      getAudioTracks: () => [audioTrack],
      getVideoTracks: () => (withVideo ? [videoTrack] : []),
      getTracks: () => (withVideo ? [audioTrack, videoTrack] : [audioTrack]),
    } as unknown as MediaStream,
  };
}

describe('useLocalMedia', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('menginisialisasi media audio/video, toggle track, dan stop', async () => {
    const mock = makeStream(true);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValueOnce(mock.stream) },
    });

    const { result } = renderHook(() => useLocalMedia());
    await act(async () => {
      await result.current.initLocalMedia();
    });
    expect(result.current.isMediaSupported).toBe(true);
    expect(result.current.localStream).toBe(mock.stream);

    act(() => {
      result.current.toggleAudio();
      result.current.toggleVideo();
    });
    expect(result.current.isAudioMuted).toBe(true);
    expect(result.current.isVideoDisabled).toBe(true);
    expect(mock.audioTrack.enabled).toBe(false);
    expect(mock.videoTrack.enabled).toBe(false);

    act(() => {
      result.current.stopLocalMedia();
    });
    expect(mock.audioTrack.stop).toHaveBeenCalledTimes(1);
    expect(mock.videoTrack.stop).toHaveBeenCalledTimes(1);
  });

  it('melakukan fallback audio-only saat kamera gagal lalu menandai tidak didukung jika semua gagal', async () => {
    const audioMock = makeStream(false);
    const getUserMedia = vi
      .fn()
      .mockRejectedValueOnce(new Error('No camera'))
      .mockResolvedValueOnce(audioMock.stream)
      .mockRejectedValueOnce(new Error('No cam'))
      .mockRejectedValueOnce(new Error('No mic'));
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });

    const { result } = renderHook(() => useLocalMedia());
    await act(async () => {
      await result.current.initLocalMedia();
    });
    expect(result.current.isVideoDisabled).toBe(true);
    expect(result.current.localStream).toBe(audioMock.stream);

    await act(async () => {
      const none = await result.current.initLocalMedia();
      expect(none).toBeNull();
    });
    expect(result.current.isMediaSupported).toBe(false);
  });

  it('menandai tidak didukung ketika mediaDevices tidak tersedia', async () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    });
    const { result } = renderHook(() => useLocalMedia());
    await act(async () => {
      expect(await result.current.initLocalMedia()).toBeNull();
    });
    expect(result.current.isMediaSupported).toBe(false);
  });
});
