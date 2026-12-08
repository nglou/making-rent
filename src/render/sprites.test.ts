import { describe, it, expect } from 'vitest';
import { PALETTE } from './palette';
import { SPRITES, buildingSprite } from './sprites';
import { TILE } from './raster';
import { PLACES } from '../content/places';
import { TOWN } from '../map/townMap';

describe('sprites', () => {
  it('palette has 16 colours plus transparent', () => {
    expect(PALETTE['.']).toBe('transparent');
    expect(Object.keys(PALETTE).length).toBe(17);
  });
  it('every sprite is a well-formed grid using palette keys', () => {
    for (const [key, def] of Object.entries(SPRITES)) {
      expect(def.rows.length, `${key} rows`).toBe(def.h);
      def.rows.forEach((row, i) => {
        expect(row.length, `${key} row ${i}`).toBe(def.w);
        for (const ch of row) expect(ch in PALETTE, `${key} char ${ch}`).toBe(true);
      });
    }
  });
  it('has the required tiles, actors and an icon per place', () => {
    for (const k of ['grass', 'road', 'water', 'tree', 'player_a', 'player_b', 'rival_a', 'rival_b']) {
      expect(SPRITES[k], k).toBeDefined();
    }
    for (const id of Object.keys(PLACES)) {
      const icon = SPRITES[`icon_${id}`];
      expect(icon, id).toBeDefined();
      expect([icon.w, icon.h]).toEqual([16, 16]);
    }
  });
  it('buildingSprite is sized in tiles and well-formed', () => {
    for (const b of TOWN.buildings) {
      const s = buildingSprite(b);
      expect([s.w, s.h]).toEqual([b.w * TILE, b.h * TILE]);
      expect(s.rows.length).toBe(s.h);
      for (const row of s.rows) {
        expect(row.length).toBe(s.w);
        for (const ch of row) expect(ch in PALETTE).toBe(true);
      }
    }
  });
  it('buildingSprite draws the door in the bottom tile row, in the door tile column only', () => {
    for (const b of TOWN.buildings) {
      const s = buildingSprite(b);
      const col = b.door.x - b.x;
      const row = s.rows[s.h - 3]; // door side-outline row, inside the bottom wall tile row
      for (let tx = 0; tx < b.w; tx++) {
        const tile = row.slice(tx * TILE + 1, (tx + 1) * TILE - 1); // ignore the sprite-edge outline
        if (tx === col) {
          expect(row[tx * TILE + 3], `${b.place} door left edge`).toBe('K');
          expect(row[tx * TILE + 12], `${b.place} door right edge`).toBe('K');
          expect(row.slice(tx * TILE + 4, tx * TILE + 12), `${b.place} door body`).toMatch(/^N+$/);
        } else {
          expect(tile.includes('K'), `${b.place} tile ${tx} has no door`).toBe(false);
        }
      }
    }
  });
});
