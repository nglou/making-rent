import type { PlaceId } from '../engine/types';
import type { Building, Point, TownMap } from '../map/townMap';
import { PLACES } from '../content/places';
import { TILE, rasterize } from './raster';
import { SPRITES, buildingSprite, roofRow } from './sprites';

const TILE_KEY: Record<string, string> = { '.': 'grass', '#': 'road', '~': 'water', T: 'tree' };

function drawLabel(ctx: CanvasRenderingContext2D, b: Building, scale: number): void {
  const text = PLACES[b.place].name;
  const maxW = b.w * TILE * scale - 4 * scale;
  let size = 6 * scale;
  ctx.font = `${size}px VT323, monospace`;
  while (size > 8 && ctx.measureText(text).width > maxW) {
    size -= 1;
    ctx.font = `${size}px VT323, monospace`;
  }
  const tw = Math.min(ctx.measureText(text).width, maxW);
  // h=3 buildings: label sits on the middle wall row; shorter ones: on the grass below
  const cy = b.h >= 3 ? (b.y + 1.5) * TILE * scale : (b.y + b.h) * TILE * scale + size * 0.6;
  const cx = (b.x + b.w / 2) * TILE * scale;
  ctx.fillStyle = 'rgba(16, 16, 28, 0.78)';
  ctx.fillRect(Math.round(cx - tw / 2 - 2 * scale), Math.round(cy - size * 0.5), Math.round(tw + 4 * scale), Math.round(size));
  ctx.fillStyle = '#f8f8f8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy, maxW);
}

/** Draw tiles, buildings, roof icons and name labels. Call after VT323 has loaded. */
export function drawTown(ctx: CanvasRenderingContext2D, map: TownMap, scale: number): void {
  ctx.imageSmoothingEnabled = false;
  const T = TILE * scale;
  for (let y = 0; y < map.rows; y++) {
    for (let x = 0; x < map.cols; x++) {
      const ch = map.tiles[y][x];
      if (ch === 'T') ctx.drawImage(rasterize(SPRITES.grass, scale), x * T, y * T);
      ctx.drawImage(rasterize(SPRITES[TILE_KEY[ch] ?? 'grass'], scale), x * T, y * T);
    }
  }
  for (const b of map.buildings) {
    // grass under the footprint, then the facade
    for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) {
      ctx.drawImage(rasterize(SPRITES.grass, scale), (b.x + i) * T, (b.y + j) * T);
    }
    ctx.drawImage(rasterize(buildingSprite(b), scale), b.x * T, b.y * T);
    const icon = rasterize(SPRITES[`icon_${b.place}`], scale);
    ctx.drawImage(icon, b.x * T + (b.w * T - icon.width) / 2, (b.y + roofRow(b)) * T);
  }
  for (const b of map.buildings) drawLabel(ctx, b, scale);
}

/** `px` is in tile units (as returned by positionAt). */
export function drawActor(
  ctx: CanvasRenderingContext2D, which: 'player' | 'rival', px: Point, frame: 0 | 1, scale: number,
): void {
  ctx.imageSmoothingEnabled = false;
  const sprite = rasterize(SPRITES[`${which}_${frame === 0 ? 'a' : 'b'}`], scale);
  ctx.drawImage(sprite, Math.round(px.x * TILE * scale), Math.round(px.y * TILE * scale));
}

/** Canvas pixel coordinates -> the building under them (null on roads, grass, trees, outside). */
export function hitTest(map: TownMap, x: number, y: number, scale: number): PlaceId | null {
  const tx = Math.floor(x / (TILE * scale));
  const ty = Math.floor(y / (TILE * scale));
  for (const b of map.buildings) {
    if (tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h) return b.place;
  }
  return null;
}
