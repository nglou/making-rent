import type { PlaceId } from '../engine/types';
import { B } from '../content/balance';
import { APARTMENTS } from '../content/apartments';
import type { Point, TownMap } from './townMap';

const APARTMENT_PLACES = new Set<PlaceId>(Object.values(APARTMENTS).map(a => a.place));

function doorOf(map: TownMap, place: PlaceId): Point {
  const bld = map.buildings.find(x => x.place === place);
  if (!bld) throw new Error(`unknown place ${place}`);
  return bld.door;
}

export function findPath(map: TownMap, from: PlaceId, to: PlaceId): Point[] {
  const start = doorOf(map, from);
  const goal = doorOf(map, to);
  const key = (p: Point) => p.y * map.cols + p.x;
  const prev = new Map<number, Point | null>([[key(start), null]]);
  const queue: Point[] = [start];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    if (cur.x === goal.x && cur.y === goal.y) {
      const path: Point[] = [];
      for (let p: Point | null = cur; p; p = prev.get(key(p)) ?? null) path.push(p);
      return path.reverse();
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { x: cur.x + dx, y: cur.y + dy };
      if (n.x < 0 || n.y < 0 || n.x >= map.cols || n.y >= map.rows || prev.has(key(n))) continue;
      const isGoal = n.x === goal.x && n.y === goal.y;
      if (map.tiles[n.y][n.x] !== '#' && !isGoal) continue;
      prev.set(key(n), cur);
      queue.push(n);
    }
  }
  throw new Error('no path');
}

export function travelHours(map: TownMap, from: PlaceId, to: PlaceId, speed: number): number {
  const steps = findPath(map, from, to).length - 1;
  const hours = Math.ceil(steps / (B.TILES_PER_HOUR * speed));
  return hours + (APARTMENT_PLACES.has(to) ? 0 : B.ARRIVE_COST);
}
