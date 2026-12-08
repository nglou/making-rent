import type { Point } from '../map/townMap';

/** The walk frame flips every half tile travelled. */
export const FRAME_DISTANCE = 0.5;

/**
 * Where a walker is after `elapsedMs` along `path` (tile units) at `tilesPerSec`.
 * `pos` is linearly interpolated; `done` once the whole path is covered (pos = last point).
 */
export function positionAt(
  path: Point[], elapsedMs: number, tilesPerSec: number,
): { pos: Point; frame: 0 | 1; done: boolean } {
  const last = path[path.length - 1];
  const dist = Math.max(0, elapsedMs) / 1000 * tilesPerSec;
  let remaining = dist;
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i];
    const b = path[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (remaining < len) {
      const t = remaining / len;
      return {
        pos: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t },
        frame: (Math.floor(dist / FRAME_DISTANCE) % 2) as 0 | 1,
        done: false,
      };
    }
    remaining -= len;
  }
  return { pos: { x: last.x, y: last.y }, frame: 0, done: true };
}
