// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { MapView } from './mapView';
import { newTestGame } from '../engine/testkit';

afterEach(() => vi.unstubAllGlobals());

describe('MapView.dispose', () => {
  it('resolves a walk in flight and stops the animation loop', async () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { frames.push(cb); return frames.length; });
    const canvas = document.createElement('canvas');
    const ctx = new Proxy({}, { get: () => () => {}, set: () => true });
    (canvas as unknown as { getContext: () => unknown }).getContext = () => ctx;
    const view = new MapView(canvas);
    view.draw(newTestGame());
    const walk = view.animateWalk('player', [{ x: 0, y: 0 }, { x: 5, y: 0 }], 1);
    expect(frames.length).toBe(1);
    view.dispose();
    await walk;
    frames.shift()!(performance.now() + 10);
    expect(frames.length).toBe(0);
  });
});
