import React from 'react';
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFaceNoseCursor } from '../utils/mediapipe';

const vision = vi.hoisted(() => ({
  load: vi.fn(),
  createFace: vi.fn(),
  createHands: vi.fn()
}));

vi.mock('@mediapipe/tasks-vision', () => ({
  FilesetResolver: { forVisionTasks: vision.load },
  FaceLandmarker: { createFromOptions: vision.createFace },
  HandLandmarker: { createFromOptions: vision.createHands }
}));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((accept, fail) => {
    resolve = accept;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function fakeCamera() {
  const track = Object.assign(new EventTarget(), { stop: vi.fn() });
  return { track, stream: { getTracks: () => [track] } };
}

function renderTracker() {
  let tracker!: ReturnType<typeof useFaceNoseCursor>;
  function Probe() {
    tracker = useFaceNoseCursor();
    return <video ref={tracker.videoRef} />;
  }
  const { unmount } = render(<Probe />);
  const video = tracker.videoRef.current!;
  return {
    get current() { return tracker; },
    video,
    unmount,
    start: () => act(async () => { await tracker.startTracking(); }),
    stop: () => act(() => tracker.stopTracking())
  };
}

const getUserMedia = vi.fn();
const frame = vi.fn();
const play = vi.fn();

beforeEach(() => {
  vision.load.mockResolvedValue({});
  vision.createFace.mockImplementation(async () => ({ close: vi.fn() }));
  vision.createHands.mockImplementation(async () => ({ close: vi.fn() }));
  getUserMedia.mockImplementation(async () => fakeCamera().stream);
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
  vi.stubGlobal('requestAnimationFrame', frame.mockReturnValue(7));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play.mockResolvedValue(undefined));
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
  document.getElementById('exocor-mirror')?.remove();
});

describe('camera tracking lifecycle', () => {
  it('coalesces concurrent starts and stops before requesting permission when cancelled during loading', async () => {
    const files = deferred<object>();
    vision.load.mockReturnValueOnce(files.promise);
    const tracker = renderTracker();
    await act(async () => {
      const start = tracker.current.startTracking();
      await tracker.current.startTracking();
      tracker.current.stopTracking();
      files.resolve({});
      await start;
    });
    expect(vision.load).toHaveBeenCalledTimes(1);
    expect(vision.createFace).not.toHaveBeenCalled();
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(tracker.current.isLoading).toBe(false);
  });

  it('closes both models if unmounted during hand model initialization', async () => {
    const hands = deferred<object>();
    const face = { close: vi.fn() };
    const lateHands = { close: vi.fn() };
    vision.createFace.mockResolvedValueOnce(face);
    vision.createHands.mockReturnValueOnce(hands.promise);
    const tracker = renderTracker();
    let start!: Promise<void>;
    await act(async () => { start = tracker.current.startTracking(); });
    expect(vision.createHands).toHaveBeenCalledOnce();
    tracker.unmount();
    expect(face.close).toHaveBeenCalledOnce();
    hands.resolve(lateHands);
    await start;
    expect(lateHands.close).toHaveBeenCalledOnce();
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it('discards a late face model without closing the new session', async () => {
    const loading = deferred<object>();
    const lateFace = { close: vi.fn() };
    const activeFace = { close: vi.fn() };
    vision.createFace.mockReturnValueOnce(loading.promise).mockResolvedValueOnce(activeFace);
    const tracker = renderTracker();
    let start!: Promise<void>;
    await act(async () => { start = tracker.current.startTracking(); });
    tracker.stop();
    await tracker.start();
    loading.resolve(lateFace);
    await start;
    expect(lateFace.close).toHaveBeenCalledOnce();
    expect(activeFace.close).not.toHaveBeenCalled();
    expect(vision.createHands).toHaveBeenCalledOnce();
    expect(getUserMedia).toHaveBeenCalledOnce();
    expect(tracker.current.isTracking).toBe(true);
    tracker.unmount();
    expect(activeFace.close).toHaveBeenCalledOnce();
  });

  it('releases a camera granted after unmount without playing it', async () => {
    const permission = deferred<object>();
    getUserMedia.mockReturnValueOnce(permission.promise);
    const tracker = renderTracker();
    let start!: Promise<void>;
    await act(async () => { start = tracker.current.startTracking(); });
    expect(getUserMedia).toHaveBeenCalledWith(expect.objectContaining({ audio: false }));
    tracker.unmount();
    const camera = fakeCamera();
    permission.resolve(camera.stream);
    await start;
    expect(camera.track.stop).toHaveBeenCalledOnce();
    expect(play).not.toHaveBeenCalled();
    expect(frame).not.toHaveBeenCalled();
  });

  it('releases a late permission result without displacing a newer camera', async () => {
    const permission = deferred<object>();
    const old = fakeCamera();
    const active = fakeCamera();
    getUserMedia.mockReturnValueOnce(permission.promise).mockResolvedValueOnce(active.stream);
    const tracker = renderTracker();
    let start!: Promise<void>;
    await act(async () => { start = tracker.current.startTracking(); });
    tracker.stop();
    await tracker.start();
    permission.resolve(old.stream);
    await start;
    expect(old.track.stop).toHaveBeenCalledOnce();
    expect(active.track.stop).not.toHaveBeenCalled();
    expect(tracker.video.srcObject).toBe(active.stream);
    expect(tracker.current.isTracking).toBe(true);
    expect(frame).toHaveBeenCalledOnce();
    tracker.stop();
    expect(active.track.stop).toHaveBeenCalledOnce();
    expect(tracker.video.srcObject).toBeNull();
    expect(cancelAnimationFrame).toHaveBeenCalledWith(7);
  });

  it.each(['resolve', 'reject'])('ignores a late video.play() %s after a restart', async outcome => {
    const playback = deferred<void>();
    play.mockReturnValueOnce(playback.promise);
    const camera = fakeCamera();
    getUserMedia.mockResolvedValueOnce(camera.stream);
    const tracker = renderTracker();
    let start!: Promise<void>;
    await act(async () => { start = tracker.current.startTracking(); });
    expect(play).toHaveBeenCalledOnce();
    tracker.stop();
    expect(camera.track.stop).toHaveBeenCalledOnce();
    await tracker.start();
    act(() => { camera.track.dispatchEvent(new Event('ended')); });
    if (outcome === 'resolve') playback.resolve();
    else playback.reject(new Error('Playback cancelled'));
    await start;
    expect(tracker.current.error).toBe('');
    expect(tracker.current.isTracking).toBe(true);
    expect(frame).toHaveBeenCalledOnce();
  });

  it('retries both models after a partial load and stops on external camera disconnection', async () => {
    const face = { close: vi.fn() };
    vision.createFace.mockResolvedValueOnce(face);
    vision.createHands.mockRejectedValueOnce(new Error('Hands unavailable'));
    const camera = fakeCamera();
    getUserMedia.mockResolvedValueOnce(camera.stream);
    const tracker = renderTracker();
    await tracker.start();
    expect(tracker.current.error).toBe('Hands unavailable');
    expect(face.close).toHaveBeenCalledOnce();
    expect(getUserMedia).not.toHaveBeenCalled();
    await tracker.start();
    expect(vision.createHands).toHaveBeenCalledTimes(2);
    expect(tracker.current.isTracking).toBe(true);
    act(() => { camera.track.dispatchEvent(new Event('ended')); });
    expect(tracker.current.isTracking).toBe(false);
    expect(tracker.video.srcObject).toBeNull();
  });

  it('releases the active camera if frame detection fails', async () => {
    vision.createFace.mockResolvedValueOnce({
      close: vi.fn(),
      detectForVideo() { throw new Error('Detection failed'); }
    });
    const camera = fakeCamera();
    getUserMedia.mockResolvedValueOnce(camera.stream);
    const tracker = renderTracker();
    Object.defineProperty(tracker.video, 'readyState', { value: 2 });
    await tracker.start();
    act(() => { frame.mock.calls[0][0](0); });
    expect(tracker.current.error).toBe('Detection failed');
    expect(tracker.current.isTracking).toBe(false);
    expect(camera.track.stop).toHaveBeenCalledOnce();
    expect(frame).toHaveBeenCalledOnce();
  });
});
