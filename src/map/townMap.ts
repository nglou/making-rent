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
  '~~######################',
  '~~...#T....#T....#....T.',
  '~~...#.....#.....#......',
  '~~######################',
];

function b(place: PlaceId, x: number, y: number, w: number, h: number, door: Point): Building {
  return { place, x, y, w, h, door };
}

export const TOWN: TownMap = {
  cols: 24,
  rows: 16,
  tiles,
  buildings: [
    // every door is on the bottom row of its building, facing the road below
    // north band (road y=4)
    b('mart', 0, 1, 2, 3, { x: 1, y: 3 }),
    b('pawn', 3, 1, 2, 3, { x: 4, y: 3 }),
    b('college', 7, 1, 3, 3, { x: 8, y: 3 }),
    b('bank', 13, 1, 3, 3, { x: 14, y: 3 }),
    b('tower', 19, 1, 4, 3, { x: 21, y: 3 }),
    // second band (road y=8)
    b('diner', 1, 5, 3, 3, { x: 2, y: 7 }),
    b('employment', 7, 5, 3, 3, { x: 8, y: 7 }),
    b('apt_penthouse', 13, 5, 3, 3, { x: 14, y: 7 }),
    b('realty', 19, 5, 3, 3, { x: 20, y: 7 }),
    // third band (road y=12)
    b('video', 1, 9, 3, 3, { x: 2, y: 11 }),
    b('computers', 7, 9, 3, 3, { x: 8, y: 11 }),
    b('apt_flat', 13, 9, 3, 3, { x: 14, y: 11 }),
    b('furniture', 19, 9, 3, 3, { x: 20, y: 11 }),
    // south band (road y=15); Dockside sits at the far corner beside the 2-tile-wide water
    b('apt_room', 2, 13, 3, 2, { x: 3, y: 14 }),
    b('apt_studio', 7, 13, 3, 2, { x: 8, y: 14 }),
    b('wheels', 13, 13, 3, 2, { x: 14, y: 14 }),
    b('rentals', 19, 13, 3, 2, { x: 20, y: 14 }),
  ],
};
