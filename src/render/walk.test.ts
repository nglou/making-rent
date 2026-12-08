import { describe, it, expect } from 'vitest';
import { positionAt } from './walk';

const path = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 }];
const RATE = 2; // tiles per second; total length 6 tiles = 3000 ms

describe('positionAt', () => {
  it('starts at the first point', () => {
    const r = positionAt(path, 0, RATE);
    expect(r.pos).toEqual({ x: 0, y: 0 });
    expect(r.done).toBe(false);
  });
  it('interpolates linearly along a segment', () => {
    expect(positionAt(path, 500, RATE).pos).toEqual({ x: 1, y: 0 });
    expect(positionAt(path, 2500, RATE).pos).toEqual({ x: 4, y: 1 });
  });
  it('is done at the last point once elapsed covers the full path', () => {
    for (const t of [3000, 9000]) {
      const r = positionAt(path, t, RATE);
      expect(r.done).toBe(true);
      expect(r.pos).toEqual({ x: 4, y: 2 });
    }
  });
  it('frame flips every half tile while moving', () => {
    // 2 tiles/s: half a tile = 250 ms
    expect(positionAt(path, 0, RATE).frame).toBe(0);
    expect(positionAt(path, 240, RATE).frame).toBe(0);
    expect(positionAt(path, 260, RATE).frame).toBe(1);
    expect(positionAt(path, 510, RATE).frame).toBe(0);
  });
  it('handles a single-point path', () => {
    const r = positionAt([{ x: 3, y: 3 }], 100, RATE);
    expect(r).toEqual({ pos: { x: 3, y: 3 }, frame: 0, done: true });
  });
});
