import { describe, it, expect } from 'vitest';
import { TOWN } from './townMap';
import { findPath, travelHours } from './path';
import type { PlaceId } from '../engine/types';
import { B } from '../content/balance';
import { APARTMENTS } from '../content/apartments';
import { PLACES } from '../content/places';

describe('town map and pathfinding', () => {
  it('layout is 24x16 with in-bounds, non-overlapping buildings and valid doors', () => {
    expect(TOWN.cols).toBe(24);
    expect(TOWN.rows).toBe(16);
    expect(TOWN.tiles.length).toBe(16);
    for (const row of TOWN.tiles) expect(row).toMatch(/^[#.~T]{24}$/);
    const doors = new Set<string>();
    for (const b of TOWN.buildings) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w).toBeLessThanOrEqual(24);
      expect(b.y + b.h).toBeLessThanOrEqual(16);
      expect(b.w).toBeGreaterThanOrEqual(2);
      expect(b.w).toBeLessThanOrEqual(4);
      const d = b.door;
      expect(d.x >= b.x && d.x < b.x + b.w && d.y >= b.y && d.y < b.y + b.h).toBe(true);
      const onEdge = d.x === b.x || d.x === b.x + b.w - 1 || d.y === b.y || d.y === b.y + b.h - 1;
      expect(onEdge).toBe(true);
      const touchesRoad = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => TOWN.tiles[d.y + dy]?.[d.x + dx] === '#');
      expect(touchesRoad).toBe(true);
      const key = `${d.x},${d.y}`;
      expect(doors.has(key)).toBe(false);
      doors.add(key);
      for (let yy = b.y; yy < b.y + b.h; yy++) for (let xx = b.x; xx < b.x + b.w; xx++) {
        expect(TOWN.tiles[yy][xx]).toBe('.');
      }
    }
    for (const a of TOWN.buildings) for (const b of TOWN.buildings) if (a !== b) {
      const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      expect(overlap).toBe(false);
    }
  });
  it('every door is on its building bottom row with a road tile directly below', () => {
    for (const b of TOWN.buildings) {
      expect(b.door.y, b.place).toBe(b.y + b.h - 1);
      expect(TOWN.tiles[b.door.y + 1]?.[b.door.x], b.place).toBe('#');
    }
  });
  it('every building can reach every other building', () => {
    for (const a of TOWN.buildings) for (const b of TOWN.buildings) if (a !== b)
      expect(findPath(TOWN, a.place, b.place).length).toBeGreaterThan(1);
  });
  it('path starts at origin door and ends at destination door, moving one orthogonal tile per step', () => {
    for (const a of TOWN.buildings) for (const b of TOWN.buildings) if (a !== b) {
      const p = findPath(TOWN, a.place, b.place);
      expect(p[0]).toEqual(a.door);
      expect(p[p.length - 1]).toEqual(b.door);
      for (let i = 1; i < p.length; i++) {
        expect(Math.abs(p[i].x - p[i - 1].x) + Math.abs(p[i].y - p[i - 1].y)).toBe(1);
      }
      for (let i = 1; i < p.length - 1; i++) expect(TOWN.tiles[p[i].y][p[i].x]).toBe('#');
    }
  });
  it('there is exactly one building per PlaceId', () => { expect(new Set(TOWN.buildings.map(b => b.place)).size).toBe(17); expect(TOWN.buildings.length).toBe(17); });
  it('cheap housing is farther from downtown than the penthouse', () => {
    expect(travelHours(TOWN, 'apt_room', 'tower', 1)).toBeGreaterThan(travelHours(TOWN, 'apt_penthouse', 'tower', 1));
    expect(travelHours(TOWN, 'apt_room', 'tower', 1)).toBeGreaterThanOrEqual(4);
  });
  it('travelHours = ceil(steps/(TILES_PER_HOUR*speed)) + ARRIVE_COST, and no arrive cost when going to an apartment', () => {
    const steps = findPath(TOWN, 'diner', 'bank').length - 1;
    expect(travelHours(TOWN, 'diner', 'bank', 1)).toBe(Math.ceil(steps / B.TILES_PER_HOUR) + B.ARRIVE_COST);
    const s2 = findPath(TOWN, 'diner', 'apt_room').length - 1;
    expect(travelHours(TOWN, 'diner', 'apt_room', 1)).toBe(Math.ceil(s2 / B.TILES_PER_HOUR));
  });
  it('faster speed never costs more hours', () => { expect(travelHours(TOWN, 'apt_room', 'tower', 4)).toBeLessThan(travelHours(TOWN, 'apt_room', 'tower', 1)); });
  it('pricier housing is closer to town: average walk to non-apartment places falls as rent rises', () => {
    const homes = Object.values(APARTMENTS).sort((a, b) => a.rent - b.rent);
    expect(homes.length).toBe(Object.keys(APARTMENTS).length);
    expect(homes.length).toBe(4);
    const aptPlaces = new Set(homes.map(h => h.place));
    const targets = Object.keys(PLACES).filter(p => !aptPlaces.has(p as PlaceId)) as PlaceId[];
    expect(targets.length).toBe(13);
    const avg = homes.map(h => targets.reduce((s, t) => s + travelHours(TOWN, h.place, t, 1), 0) / targets.length);
    for (let i = 1; i < avg.length; i++) expect(avg[i]).toBeLessThan(avg[i - 1]);
  });
});
