import type { PlaceId } from '../engine/types';
import type { Building, Point, TownMap } from '../map/townMap';
import { PLACES } from '../content/places';
import { TILE, rasterize } from './raster';
import { SPRITES, buildingSprite, doorRect } from './sprites';

const TILE_KEY: Record<string, string> = { '.': 'grass', '#': 'road', '~': 'water', T: 'tree' };

/** Split `text` into two lines at the space closest to the middle (one line if it has no space). */
function splitLabel(text: string): string[] {
  const mid = text.length / 2;
  let best = -1;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  }
  return best < 0 ? [text] : [text.slice(0, best), text.slice(best + 1)];
}

export interface PlateRect { x: number; y: number; w: number; h: number }

/** Height in px of one label line at font size `size`. */
export function labelLineHeight(size: number): number {
  return Math.round(size * 0.85);
}

/**
 * Where the name plate goes, in canvas px at `scale`. It sits on the wall band just under the roof
 * seam; if that would reach the door's outline (short buildings) it moves up onto the roof row.
 * `trim` is the thin top line of the plate. Pure: no canvas needed.
 */
export function plateRect(b: Building, scale: number, plateW: number, lineH: number, lineCount: number): PlateRect {
  const trim = Math.max(1, Math.round(scale / 2));
  const h = lineH * lineCount + trim;
  const wallTop = (b.y + 1) * TILE * scale;
  const doorTop = doorRect(b).y * scale;
  const y = wallTop + h <= doorTop ? wallTop : b.y * TILE * scale;
  const x = Math.round((b.x + b.w / 2) * TILE * scale - plateW / 2);
  return { x, y, w: plateW, h };
}

/**
 * Name label ON the building: a dark sign plate under the roof, clear of the door. The font shrinks
 * in whole-pixel steps from 6 tile-px down to a minimum; if the name still does not fit it wraps to
 * two lines (only on 3-tall buildings, where the plate has room; short ones keep shrinking instead).
 */
function drawLabel(ctx: CanvasRenderingContext2D, b: Building, scale: number): void {
  const text = PLACES[b.place].name;
  const maxW = b.w * TILE * scale - 4 * scale;
  const maxSize = 6 * scale;
  const canWrap = b.h >= 3;
  const minSize = Math.min(maxSize, canWrap ? Math.max(8, 4 * scale) : 8);
  const widest = (lines: string[]) => Math.max(...lines.map((l) => ctx.measureText(l).width));
  let size = maxSize;
  let lines = [text];
  ctx.font = `${size}px VT323, monospace`;
  while (size > minSize && widest(lines) > maxW) {
    size -= 1;
    ctx.font = `${size}px VT323, monospace`;
  }
  if (canWrap && widest(lines) > maxW) {
    lines = splitLabel(text);
    size = maxSize;
    ctx.font = `${size}px VT323, monospace`;
    while (size > minSize && widest(lines) > maxW) {
      size -= 1;
      ctx.font = `${size}px VT323, monospace`;
    }
  }
  const lineH = labelLineHeight(size);
  const tw = Math.min(widest(lines), maxW);
  const plate = plateRect(b, scale, Math.round(tw + 4 * scale), lineH, lines.length);
  const trim = Math.max(1, Math.round(scale / 2));
  ctx.fillStyle = '#10101c';
  ctx.fillRect(plate.x, plate.y, plate.w, plate.h);
  ctx.fillStyle = '#fbe033';
  ctx.fillRect(plate.x, plate.y, plate.w, trim); // thin trim line
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = plate.x + plate.w / 2;
  lines.forEach((line, i) => {
    const y = Math.round(plate.y + trim + lineH * (i + 0.5));
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, Math.round(scale * 0.8));
    ctx.strokeStyle = '#10101c';
    ctx.strokeText(line, cx, y);
    ctx.fillStyle = '#f8f8f8';
    ctx.fillText(line, cx, y);
  });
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
    ctx.drawImage(icon, b.x * T + (b.w * T - icon.width) / 2, b.y * T);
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
