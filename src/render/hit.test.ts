import { describe, it, expect } from 'vitest';
import { hitTest, plateRect, labelLineHeight } from './mapRenderer';
import { doorRect } from './sprites';
import { TILE } from './raster';
import { TOWN } from '../map/townMap';

describe('hitTest', () => {
  for (const scale of [1, 3]) {
    it(`finds each building at its centre (scale ${scale})`, () => {
      for (const b of TOWN.buildings) {
        const x = (b.x + b.w / 2) * TILE * scale;
        const y = (b.y + b.h / 2) * TILE * scale;
        expect(hitTest(TOWN, x, y, scale)).toBe(b.place);
      }
    });
  }
  it('returns null on road, grass and outside the map', () => {
    expect(hitTest(TOWN, 2 * TILE, 4.5 * TILE, 1)).toBeNull(); // road row
    expect(hitTest(TOWN, 12 * TILE, 2 * TILE, 1)).toBeNull(); // grass
    expect(hitTest(TOWN, -5, 10, 1)).toBeNull();
    expect(hitTest(TOWN, 99999, 10, 1)).toBeNull();
  });
});

describe('name plates', () => {
  for (const scale of [1, 2, 3, 4]) {
    for (const lines of [1, 2]) {
      it(`never overlap a door (scale ${scale}, ${lines} line(s))`, () => {
        for (const b of TOWN.buildings) {
          const lineH = labelLineHeight(6 * scale); // largest possible line
          const plate = plateRect(b, scale, b.w * TILE * scale, lineH, lines); // widest possible plate
          const d = doorRect(b);
          const [dx, dy, dw, dh] = [d.x * scale, d.y * scale, d.w * scale, d.h * scale];
          const hit = plate.x < dx + dw && dx < plate.x + plate.w && plate.y < dy + dh && dy < plate.y + plate.h;
          expect(hit, `${b.place}`).toBe(false);
          expect(plate.y).toBeGreaterThanOrEqual(b.y * TILE * scale);
          expect(plate.y + plate.h).toBeLessThanOrEqual((b.y + b.h) * TILE * scale);
        }
      });
    }
  }
});
