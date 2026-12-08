import type { PlaceId } from '../engine/types';

export interface Point { x: number; y: number }
export interface Building { place: PlaceId; x: number; y: number; w: number; h: number; door: Point }
export interface TownMap { cols: number; rows: number; tiles: string[]; buildings: Building[] }

// '#' road, '.' grass, '~' water, 'T' tree. Buildings sit on grass tiles.
const tiles: string[] = [
  'T...TT.....T....T.....T.',
  '........................',
  '........................',
  '........................',
  '########################',
  '.....#.....#.....#......',
  '.....#.....#.....#......',
  '.....#.....#.....#......',
  '########################',
  '.....#.....#.....#......',
  '.....#.....#.....#......',
  '.....#.....#.....#......',
  '########################',
  '........................',
  '....T.....TT.....T......',
  '~~~~~~~~~~~~~...T.......',
];

function b(place: PlaceId, x: number, y: number, w: number, h: number, door: Point): Building {
  return { place, x, y, w, h, door };
}

export const TOWN: TownMap = {
  cols: 24,
  rows: 16,
  tiles,
  buildings: [
    // north band (doors face the road below)
    b('mart', 0, 1, 2, 3, { x: 1, y: 3 }),
    b('pawn', 3, 1, 2, 3, { x: 4, y: 3 }),
    b('college', 7, 1, 3, 3, { x: 8, y: 3 }),
    b('apt_penthouse', 13, 1, 3, 3, { x: 14, y: 3 }),
    b('tower', 19, 1, 4, 3, { x: 21, y: 3 }),
    // second band (doors face the road above)
    b('diner', 1, 5, 3, 3, { x: 2, y: 5 }),
    b('employment', 7, 5, 3, 3, { x: 8, y: 5 }),
    b('bank', 13, 5, 3, 3, { x: 14, y: 5 }),
    b('realty', 19, 5, 3, 3, { x: 20, y: 5 }),
    // third band
    b('video', 1, 9, 3, 3, { x: 2, y: 9 }),
    b('computers', 7, 9, 3, 3, { x: 8, y: 9 }),
    b('furniture', 13, 9, 3, 3, { x: 14, y: 9 }),
    b('rentals', 19, 9, 3, 3, { x: 20, y: 9 }),
    // south band; Dockside sits at the far corner beside the water
    b('apt_room', 1, 13, 3, 2, { x: 2, y: 13 }),
    b('apt_studio', 7, 13, 3, 2, { x: 8, y: 13 }),
    b('wheels', 13, 13, 3, 2, { x: 14, y: 13 }),
    b('apt_flat', 19, 13, 3, 2, { x: 20, y: 13 }),
  ],
};
