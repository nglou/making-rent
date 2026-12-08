import { PALETTE } from './palette';
import type { SpriteDef } from './sprites';

export const TILE = 16;

const cache = new WeakMap<SpriteDef, Map<number, HTMLCanvasElement>>();

/** Draw a sprite grid onto a canvas, `scale` device pixels per sprite pixel. Cached by def + scale. */
export function rasterize(def: SpriteDef, scale: number): HTMLCanvasElement {
  let byScale = cache.get(def);
  if (!byScale) { byScale = new Map(); cache.set(def, byScale); }
  const hit = byScale.get(scale);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = def.w * scale;
  canvas.height = def.h * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  def.rows.forEach((row, y) => {
    for (let x = 0; x < def.w; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      ctx.fillStyle = PALETTE[ch];
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  });
  byScale.set(scale, canvas);
  return canvas;
}
