// All art lives here as letter grids. One string per row, one letter per pixel.
// Letters are defined in palette.ts ('.' = transparent). Tiles/actors/icons are 16x16.
import type { Building } from '../map/townMap';
import type { PlaceId } from '../engine/types';
import { TILE } from './raster';

export interface SpriteDef { w: number; h: number; rows: string[] }

function sprite(rows: string[]): SpriteDef {
  return { w: rows[0].length, h: rows.length, rows };
}

export const SPRITES: Record<string, SpriteDef> = {
  // ---------------------------------------------------------------- tiles
  // grass: green with darker tufts
  grass: sprite([
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGGGGgGGGGG',
    'GGGGGGGGGGGGGGGG',
    'GGGgGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGgGGG',
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGG',
    'GGGGgGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGGGgGGGGGG',
    'GGGGGGGGGGGGGGGG',
    'GGgGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGgG',
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGG',
  ]),
  // road: grey asphalt with specks
  road: sprite([
    'DDDDDDDDDDDDDDDD',
    'DDDDDKDDDDDDDDDD',
    'DDDDDDDDDDLDDDDD',
    'DDDDDDDDDDDDDDDD',
    'DKDDDDDDDDDDDKDD',
    'DDDDDDDDDDDDDDDD',
    'DDDDDDDLDDDDDDDD',
    'DDDDDDDDDDDDDDDD',
    'DDDDKDDDDDDDDDDD',
    'DDDDDDDDDDDKDDDD',
    'DDDDDDDDDDDDDDDD',
    'DLDDDDDDDDDDDDDD',
    'DDDDDDDDKDDDDDDD',
    'DDDDDDDDDDDDDLDD',
    'DDDDDDDDDDDDDDDD',
    'DDDDKDDDDDDDDDDD',
  ]),
  // water: blue with cyan ripples
  water: sprite([
    'BBBBBBBBBBBBBBBB',
    'BBCCBBBBBBBBBBBB',
    'BBBBBBBBBBBBCCBB',
    'BBBBBBBBBBBBBBBB',
    'BBBBBBBbBBBBBBBB',
    'BBBBBCCCBBBBBBBB',
    'BBBBBBBBBBBBBBBB',
    'BBBBBBBBBBBbBBBB',
    'BBBBBBBBBBBBBBBB',
    'BBCCBBBBBBBBBBBB',
    'BBBBBBBBBBBBBBBB',
    'BBBBBBBBBBCCCBBB',
    'BBBBBBBBBBBBBBBB',
    'BBBBBbBBBBBBBBBB',
    'BBBBBBBBBBBBBBBB',
    'BBBBCCBBBBBBBBBB',
  ]),
  // tree: round green canopy, brown trunk (transparent around it; grass drawn underneath)
  tree: sprite([
    '................',
    '......KKKK......',
    '....KKggggKK....',
    '...KggGGGgggK...',
    '..KgGGGGGGgggK..',
    '..KgGGGGGGGggK..',
    '.KgGGGGGGGGgggK.',
    '.KgGGGGGGGGGggK.',
    '.KggGGGGGGGgggK.',
    '..KggGGGGGgggK..',
    '...KgggggggggK..',
    '....KKKggKKK....',
    '......KNNK......',
    '......KNNK......',
    '......KNNK......',
    '.....KKNNKK.....',
  ]),

  // -------------------------------------------------------------- actors
  // player: brown hair, blue shirt. _a = standing, _b = mid-stride
  player_a: sprite([
    '................',
    '.....KKKKKK.....',
    '....KNNNNNNK....',
    '....KNNNNNNK....',
    '....KSSSSSSK....',
    '....KSKSSKSK....',
    '.....KSSSSK.....',
    '.....KKKKKK.....',
    '...KKBBBBBBKK...',
    '..KSKBBBBBBKSK..',
    '..KSKBBBBBBKSK..',
    '...KKBBBBBBKK...',
    '.....KbbbbK.....',
    '.....KbbKbbK....',
    '.....KbbKbbK....',
    '....KKKK.KKK....',
  ]),
  player_b: sprite([
    '................',
    '.....KKKKKK.....',
    '....KNNNNNNK....',
    '....KNNNNNNK....',
    '....KSSSSSSK....',
    '....KSKSSKSK....',
    '.....KSSSSK.....',
    '.....KKKKKK.....',
    '...KKBBBBBBKK...',
    '..KSKBBBBBBKSK..',
    '..KSKBBBBBBKSK..',
    '...KKBBBBBBKK...',
    '.....KbbbbK.....',
    '....KbbK..KbbK..',
    '...KbbK....KbbK.',
    '..KKKK......KKK.',
  ]),
  // rival: purple hair, red shirt
  rival_a: sprite([
    '................',
    '.....KKKKKK.....',
    '....KPPPPPPK....',
    '....KPPPPPPK....',
    '....KSSSSSSK....',
    '....KSKSSKSK....',
    '.....KSSSSK.....',
    '.....KKKKKK.....',
    '...KKRRRRRRKK...',
    '..KSKRRRRRRKSK..',
    '..KSKRRRRRRKSK..',
    '...KKRRRRRRKK...',
    '.....KDDDDK.....',
    '.....KDDKDDK....',
    '.....KDDKDDK....',
    '....KKKK.KKK....',
  ]),
  rival_b: sprite([
    '................',
    '.....KKKKKK.....',
    '....KPPPPPPK....',
    '....KPPPPPPK....',
    '....KSSSSSSK....',
    '....KSKSSKSK....',
    '.....KSSSSK.....',
    '.....KKKKKK.....',
    '...KKRRRRRRKK...',
    '..KSKRRRRRRKSK..',
    '..KSKRRRRRRKSK..',
    '...KKRRRRRRKK...',
    '.....KDDDDK.....',
    '....KDDK..KDDK..',
    '...KDDK....KDDK.',
    '..KKKK......KKK.',
  ]),

  // --------------------------------------------------------------- icons
  // diner: burger
  icon_diner: sprite([
    '................',
    '................',
    '....KKKKKKKK....',
    '..KKOOOOOOOOKK..',
    '.KOOYOOOOOYOOOK.',
    '.KOOOOOOOOOOOOK.',
    '..KKKKKKKKKKKK..',
    '.KGGGGGGGGGGGGK.',
    '..KRRRRRRRRRRK..',
    '..KNNNNNNNNNNK..',
    '..KKKKKKKKKKKK..',
    '.KOOOOOOOOOOOOK.',
    '.KKOOOOOOOOOOKK.',
    '..KKKKKKKKKKKK..',
    '................',
    '................',
  ]),
  // college: graduation cap with gold tassel
  icon_college: sprite([
    '................',
    '................',
    '.......KK.......',
    '.....KKBBKK.....',
    '...KKBBBBBBKK...',
    '.KKBBBBBBBBBBKK.',
    'KBBBBBBBBBBBBBBK',
    '.KKBBBBBBBBBBKK.',
    '...KKBBBBBBKK.Y.',
    '....KbbbbbbK..Y.',
    '....KbbbbbbK.YYY',
    '....KKKKKKKK....',
    '................',
    '................',
    '................',
    '................',
  ]),
  // bank: columned building
  icon_bank: sprite([
    '................',
    '.......KK.......',
    '.....KKLLKK.....',
    '...KKLLLLLLKK...',
    '.KKLLLLLLLLLLKK.',
    'KKKKKKKKKKKKKKKK',
    '..KWWKWWKWWKWWK.',
    '..KWWKWWKWWKWWK.',
    '..KWWKWWKWWKWWK.',
    '..KWWKWWKWWKWWK.',
    '..KWWKWWKWWKWWK.',
    '.KKKKKKKKKKKKKK.',
    'KLLLLLLLLLLLLLLK',
    'KKKKKKKKKKKKKKKK',
    '................',
    '................',
  ]),
  // video: TV with a red play arrow
  icon_video: sprite([
    '....K......K....',
    '.....K....K.....',
    '......K..K......',
    '.KKKKKKKKKKKKKK.',
    '.KNNNNNNNNNNNNK.',
    '.KNKKKKKKKKKKNK.',
    '.KNKCCRCCCCCKNK.',
    '.KNKCCRRCCCCKNK.',
    '.KNKCCRRRCCCKNK.',
    '.KNKCCRRCCCCKNK.',
    '.KNKCCRCCCCCKNK.',
    '.KNKKKKKKKKKKNK.',
    '.KNNNNNNNNNNNNK.',
    '.KKKKKKKKKKKKKK.',
    '..KK........KK..',
    '................',
  ]),
  // computers: monitor on a keyboard
  icon_computers: sprite([
    '................',
    '................',
    '..KKKKKKKKKKKK..',
    '..KLLLLLLLLLLK..',
    '..KLKKKKKKKKLK..',
    '..KLKbbbbbbKLK..',
    '..KLKCCCCbbKLK..',
    '..KLKbbbbbbKLK..',
    '..KLKCCbbbbKLK..',
    '..KLKKKKKKKKLK..',
    '..KLLLLLLLLLLK..',
    '..KKKKKKKKKKKK..',
    '......KKKK......',
    '.....KLLLLK.....',
    '..KKKKKKKKKKKK..',
    '..KLDLDLDLDLLK..',
  ]),
  // furniture: purple sofa
  icon_furniture: sprite([
    '................',
    '................',
    '................',
    '................',
    '..KKKKKKKKKKKK..',
    '..KPPPPPPPPPPK..',
    '..KPPPPPPPPPPK..',
    'KKKPPPPPPPPPPKKK',
    'KPPKPPPPPPPPKPPK',
    'KPPKPPPPPPPPKPPK',
    'KPPKKKKKKKKKKPPK',
    'KPPPPPPPPPPPPPPK',
    'KKKKKKKKKKKKKKKK',
    '..KN........NK..',
    '..KN........NK..',
    '..KK........KK..',
  ]),
  // mart: shopping cart
  icon_mart: sprite([
    '................',
    '................',
    'KK..............',
    '.KK.............',
    '..KKKKKKKKKKKKK.',
    '...KRLLLLLLLRK..',
    '...KLKLKLKLKLK..',
    '...KLLLLLLLLLK..',
    '....KLKLKLKLK...',
    '.....KLLLLLK....',
    '.....KKKKKKK....',
    '.....KDDDDDDDK..',
    '.....KKKKKKKKK..',
    '....KYYK..KYYK..',
    '....KYYK..KYYK..',
    '.....KK....KK...',
  ]),
  // pawn: three gold balls
  icon_pawn: sprite([
    '................',
    '................',
    '.....KKKKKK.....',
    '....KYYYYYYK....',
    '....KYYWYYYK....',
    '....KYYYYYYK....',
    '.....KKKKKK.....',
    '..KKKKKKKKKKKK..',
    '..KK........KK..',
    '.KYYK......KYYK.',
    'KYYWYK....KYYYYK',
    'KYYYYK....KYYYYK',
    '.KYYK......KYYK.',
    '..KK........KK..',
    '................',
    '................',
  ]),
  // employment: brown briefcase
  icon_employment: sprite([
    '................',
    '................',
    '................',
    '.....KKKKKK.....',
    '.....K....K.....',
    '.....K....K.....',
    '..KKKKKKKKKKKK..',
    '..KNNNNNNNNNNK..',
    '..KKKKKKKKKKKK..',
    '..KNNNNYYNNNNK..',
    '..KNNNNYYNNNNK..',
    '..KNNNNNNNNNNK..',
    '..KKKKKKKKKKKK..',
    '................',
    '................',
    '................',
  ]),
  // rentals: gold key
  icon_rentals: sprite([
    '................',
    '................',
    '................',
    '................',
    '..KKKK..........',
    '.KYYYYK.........',
    'KYYKKYYKKKKKKKK.',
    'KYK..KYYYYYYYYYK',
    'KYYKKYYKKKYKKYKK',
    '.KYYYYK.....K..K',
    '..KKKK...KKK.KKK',
    '................',
    '................',
    '................',
    '................',
    '................',
  ]),
  // realty: red-roofed house
  icon_realty: sprite([
    '................',
    '................',
    '.......KK.......',
    '......KRRK......',
    '.....KRRRRK.....',
    '....KRRRRRRK....',
    '...KRRRRRRRRK...',
    '..KRRRRRRRRRRK..',
    '.KKKKKKKKKKKKKK.',
    '..KWWWWWWWWWWK..',
    '..KWBBWNNWBBWK..',
    '..KWBBWNNWBBWK..',
    '..KWWWWNNWWWWK..',
    '..KKKKKKKKKKKK..',
    '................',
    '................',
  ]),
  // tower: skyscraper with lit windows and an antenna
  icon_tower: sprite([
    '.......KK.......',
    '.......KK.......',
    '....KKKKKKKK....',
    '....KbbbbbbK....',
    '....KYbYbYbK....',
    '....KbbbbbbK....',
    '....KbYbYbYK....',
    '....KbbbbbbK....',
    '....KYbYbYbK....',
    '....KbbbbbbK....',
    '....KbYbYbYK....',
    '....KbbbbbbK....',
    '....KYbYbYbK....',
    '...KKKKKKKKKK...',
    '...KLLLNNLLLK...',
    '...KKKKKKKKKK...',
  ]),
  // wheels: red car, side view
  icon_wheels: sprite([
    '................',
    '................',
    '................',
    '................',
    '................',
    '....KKKKKKKK....',
    '...KRRCCRCCRRK..',
    '..KRRCCCRCCCRRK.',
    '.KRRRRRRRRRRRRRK',
    'KRRRRRRRRRRRRRYK',
    'KKKKKKKKKKKKKKKK',
    '..KKKK....KKKK..',
    '.KDDDDK..KDDDDK.',
    '.KDLLDK..KDLLDK.',
    '.KDDDDK..KDDDDK.',
    '..KKKK....KKKK..',
  ]),
  // apt_room: single bed
  icon_apt_room: sprite([
    '................',
    '................',
    '................',
    '................',
    '................',
    '..KKK...........',
    '..KNK...........',
    '..KNK...........',
    '..KNKKKKKKKKKK..',
    '..KNKWWKBBBBBBK.',
    '..KNKWWKBBBBBBK.',
    '..KNKKKKKKKKKKK.',
    '..KNNNNNNNNNNNK.',
    '..KNK.......KNK.',
    '..KKK.......KKK.',
    '................',
  ]),
  // apt_studio: floor lamp
  icon_apt_studio: sprite([
    '................',
    '.....KKKKKK.....',
    '....KYYYYYYK....',
    '...KYYWWYYYYK...',
    '..KYYYYYYYYYYK..',
    '..KKKKKKKKKKKK..',
    '.......KK.......',
    '......KDDK......',
    '......KDDK......',
    '......KDDK......',
    '......KDDK......',
    '......KDDK......',
    '.....KKKKKK.....',
    '....KDDDDDDK....',
    '....KKKKKKKK....',
    '................',
  ]),
  // apt_flat: orange apartment block, cyan windows, centre door
  icon_apt_flat: sprite([
    '................',
    '................',
    '..KKKKKKKKKKKK..',
    '..KOOOOOOOOOOK..',
    '..KOCCOOOOCCOK..',
    '..KOCCOOOOCCOK..',
    '..KOOOOOOOOOOK..',
    '..KOCCOOOOCCOK..',
    '..KOCCOOOOCCOK..',
    '..KOOOOOOOOOOK..',
    '..KOCCOKKOCCOK..',
    '..KOOOOKKOOOOK..',
    '..KOOOOKKOOOOK..',
    '..KKKKKKKKKKKK..',
    '................',
    '................',
  ]),
  // apt_penthouse: golden crown with red gems
  icon_apt_penthouse: sprite([
    '................',
    '................',
    '................',
    '................',
    '..K....KK....K..',
    '..KK..KYYK..KK..',
    '..KYK.KYYK.KYK..',
    '..KYYKKYYKKYYK..',
    '..KYYYYYYYYYYK..',
    '..KYYYRYYRYYYK..',
    '..KYYYYYYYYYYK..',
    '..KKKKKKKKKKKK..',
    '................',
    '................',
    '................',
    '................',
  ]),
};

// ---------------------------------------------------------------- buildings
// [roof letter, wall letter] per place. Diner's roof is a red/white striped awning (see below).
const BUILDING_COLOURS: Record<PlaceId, [string, string]> = {
  diner: ['R', 'Y'],
  college: ['b', 'N'],
  bank: ['G', 'L'],
  video: ['P', 'W'],
  computers: ['B', 'L'],
  furniture: ['O', 'N'],
  mart: ['R', 'W'],
  pawn: ['D', 'N'],
  employment: ['C', 'W'],
  rentals: ['g', 'Y'],
  realty: ['M', 'W'],
  tower: ['b', 'D'],
  wheels: ['R', 'L'],
  apt_room: ['N', 'L'],
  apt_studio: ['O', 'S'],
  apt_flat: ['D', 'O'],
  apt_penthouse: ['b', 'W'],
};

const DOOR_BODY_H = 8;
/** Height in px of the door's outline box measured up from the sprite's bottom edge (includes the bottom outline row). */
export const DOOR_OUTLINE_H = DOOR_BODY_H + 2;

/** Door outline rect in tile-pixels (scale 1), relative to the map origin. */
export function doorRect(b: Building): { x: number; y: number; w: number; h: number } {
  return { x: (b.door.x) * TILE + 3, y: (b.y + b.h) * TILE - DOOR_OUTLINE_H, w: 10, h: DOOR_OUTLINE_H - 1 };
}

const buildingCache = new Map<string, SpriteDef>();

/**
 * Procedural facade: one roof tile row at the top (icon is drawn on it), wall rows with windows,
 * and a door in the bottom row at the door tile's column. Outlined in K. Sized w*TILE x h*TILE.
 */
export function buildingSprite(b: Building): SpriteDef {
  const key = `${b.place}:${b.w}x${b.h}:${b.door.x - b.x},${b.door.y - b.y}`;
  const cached = buildingCache.get(key);
  if (cached) return cached;

  const W = b.w * TILE;
  const H = b.h * TILE;
  const [roof, wall] = BUILDING_COLOURS[b.place];
  const px: string[][] = Array.from({ length: H }, () => new Array<string>(W).fill(wall));
  const rect = (x: number, y: number, w: number, h: number, c: string) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px[j][i] = c;
  };

  const doorCol = b.door.x - b.x;

  // roof tile row at the top (diner gets alternating red/white stripes)
  rect(0, 0, W, TILE, roof);
  if (b.place === 'diner') {
    for (let i = 0; i < W; i += 4) if ((i / 4) % 2 === 1) rect(i, 0, 4, TILE, 'W');
  }
  // shadow line where roof meets wall
  rect(0, TILE - 1, W, 1, 'K');

  // windows on every wall tile that isn't the door tile (door is in the bottom row)
  for (let ty = 1; ty < b.h; ty++) {
    for (let tx = 0; tx < b.w; tx++) {
      if (tx === doorCol && ty === b.h - 1) continue;
      const x = tx * TILE + 4;
      const y = ty * TILE + 5;
      rect(x - 1, y - 1, 8, 8, 'K');
      rect(x, y, 6, 6, 'C');
      rect(x, y, 2, 2, 'W');
    }
  }

  // door: bottom wall, at the door tile's column, standing on the bottom outline
  const dx = doorCol * TILE + 4;
  // (8px body; name plates stay above DOOR_OUTLINE_H, see plateRect in mapRenderer.ts)
  const dy = H - 1 - DOOR_BODY_H;
  rect(dx - 1, dy - 1, 10, DOOR_OUTLINE_H - 1, 'K');
  rect(dx, dy, 8, DOOR_BODY_H, 'N');
  rect(dx + 5, dy + 3, 2, 2, 'Y');

  // outer outline
  rect(0, 0, W, 1, 'K');
  rect(0, H - 1, W, 1, 'K');
  rect(0, 0, 1, H, 'K');
  rect(W - 1, 0, 1, H, 'K');

  const def: SpriteDef = { w: W, h: H, rows: px.map((r) => r.join('')) };
  buildingCache.set(key, def);
  return def;
}
