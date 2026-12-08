import { describe, it, expect } from 'vitest';
import { hitTest } from './mapRenderer';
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
