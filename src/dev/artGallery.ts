// Dev-only art preview page (art.html). Not part of the production build.
// Edit src/render/sprites.ts or src/render/palette.ts and save: Vite reloads this page.
import '@fontsource/vt323/latin-400.css';
import '../ui/theme.css';
import { PALETTE } from '../render/palette';
import { SPRITES, buildingSprite, type SpriteDef } from '../render/sprites';
import { TILE, rasterize } from '../render/raster';
import { drawActor, drawTown } from '../render/mapRenderer';
import { positionAt } from '../render/walk';
import { TOWN } from '../map/townMap';
import { PLACES } from '../content/places';
import type { PlaceId } from '../engine/types';
import type { Point } from '../map/townMap';

const FILE = 'src/render/sprites.ts';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, css = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (css) e.style.cssText = css;
  if (text) e.textContent = text;
  return e;
}

function section(root: HTMLElement, title: string): HTMLElement {
  root.appendChild(el('h2', 'margin:28px 0 8px;color:#fbe033;font-weight:normal;font-size:30px', title));
  const row = el('div', 'display:flex;flex-wrap:wrap;gap:20px;align-items:flex-end');
  root.appendChild(row);
  return row;
}

function card(canvas: HTMLElement, line1: string, line2: string): HTMLElement {
  const c = el('div', 'text-align:center;font-size:18px;line-height:1.1');
  canvas.style.cssText += ';display:block;margin:0 auto 4px;image-rendering:pixelated;background:' + (canvas.style.background || '#2a2a44');
  c.append(canvas, el('div', '', line1), el('div', 'color:#8a8fa8', line2));
  return c;
}

function spriteCard(key: string, def: SpriteDef, scale: number, label = key): HTMLElement {
  return card(rasterize(def, scale), label, `${key} in ${FILE}`);
}

function blank(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = el('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

const SPEED = 3; // tiles per second
// Roads: y=4 / y=8 / y=12 rows, x=5 / 11 / 17 columns.
const PLAYER_PATH: Point[] = [{ x: 2, y: 5 }, { x: 2, y: 4 }, { x: 8, y: 4 }, { x: 8, y: 5 }];
const RIVAL_PATH: Point[] = [{ x: 14, y: 5 }, { x: 14, y: 4 }, { x: 11, y: 4 }, { x: 11, y: 8 }, { x: 2, y: 8 }, { x: 2, y: 9 }];

/** Walk the path forward, then back, forever. */
function pingPong(path: Point[], t: number): { pos: Point; frame: 0 | 1 } {
  let len = 0;
  for (let i = 0; i + 1 < path.length; i++) len += Math.hypot(path[i + 1].x - path[i].x, path[i + 1].y - path[i].y);
  const dur = (len / SPEED) * 1000 + 600; // short pause at each end
  const phase = t % (2 * dur);
  const forward = phase < dur;
  const r = positionAt(forward ? path : [...path].reverse(), (forward ? phase : phase - dur), SPEED);
  return { pos: r.pos, frame: r.done ? 0 : r.frame };
}

function build(): void {
  const app = document.getElementById('app')!;
  const root = el('div', 'padding:12px 20px 60px');
  app.appendChild(root);
  root.appendChild(el('h1', 'margin:0;font-weight:normal;font-size:40px', 'Making Rent - art preview'));
  root.appendChild(el('div', 'color:#8a8fa8', `Edit ${FILE} (grids) or src/render/palette.ts (colours) and save; this page reloads.`));

  // 1. Town + walking actors
  const scale = Math.max(1, Math.floor((window.innerWidth - 40) / (TOWN.cols * TILE)));
  root.appendChild(el('h2', 'margin:28px 0 8px;color:#fbe033;font-weight:normal;font-size:30px', `Town (${scale}x)`));
  const town = blank(TOWN.cols * TILE * scale, TOWN.rows * TILE * scale);
  town.canvas.style.cssText = 'display:block;image-rendering:pixelated;border:2px solid #444';
  root.appendChild(town.canvas);

  // 2. Characters
  const chars = section(root, 'Characters (8x)');
  const walkers: { ctx: CanvasRenderingContext2D; which: 'player' | 'rival' }[] = [];
  for (const who of ['player', 'rival'] as const) {
    for (const f of ['a', 'b'] as const) chars.appendChild(spriteCard(`${who}_${f}`, SPRITES[`${who}_${f}`], 8));
    const w = blank(TILE * 8, TILE * 8);
    walkers.push({ ctx: w.ctx, which: who });
    chars.appendChild(card(w.canvas, `${who} walk cycle`, `${who}_a / ${who}_b`));
  }

  // 3. Place icons
  const icons = section(root, 'Place icons (6x)');
  for (const id of Object.keys(PLACES) as PlaceId[]) {
    icons.appendChild(spriteCard(`icon_${id}`, SPRITES[`icon_${id}`], 6, PLACES[id].name));
  }

  // 4. Buildings
  const buildings = section(root, 'Buildings (3x)');
  for (const b of TOWN.buildings) {
    buildings.appendChild(card(rasterize(buildingSprite(b), 3), PLACES[b.place].name, `buildingSprite(${b.place}) in ${FILE}`));
  }

  // 5. Tiles
  const tiles = section(root, 'Tiles (8x)');
  for (const k of ['grass', 'road', 'water', 'tree']) tiles.appendChild(spriteCard(k, SPRITES[k], 8));

  // 6. Palette
  const pal = section(root, 'Palette (letter = colour, src/render/palette.ts)');
  for (const [k, hex] of Object.entries(PALETTE)) {
    if (k === '.') continue;
    const sw = el('div', `width:72px;height:48px;background:${hex};border:2px solid #000`);
    pal.appendChild(card(sw, `${k}  ${hex}`, ''));
  }

  const t0 = performance.now();
  const frame = (now: number): void => {
    const t = now - t0;
    town.ctx.clearRect(0, 0, town.canvas.width, town.canvas.height);
    drawTown(town.ctx, TOWN, scale);
    const p = pingPong(PLAYER_PATH, t);
    const r = pingPong(RIVAL_PATH, t);
    drawActor(town.ctx, 'player', p.pos, p.frame, scale);
    drawActor(town.ctx, 'rival', r.pos, r.frame, scale);
    for (const w of walkers) {
      w.ctx.clearRect(0, 0, TILE * 8, TILE * 8);
      w.ctx.fillStyle = '#2a2a44';
      w.ctx.fillRect(0, 0, TILE * 8, TILE * 8);
      drawActor(w.ctx, w.which, { x: 0, y: 0 }, (Math.floor(t / 250) % 2) as 0 | 1, 8);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

async function main(): Promise<void> {
  try { await document.fonts.load('16px VT323'); } catch { /* fall back to monospace */ }
  build();
}
void main();
