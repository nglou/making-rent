import type { ActorId, GameState, PlaceId } from '../engine/types';
import type { Point } from '../map/townMap';
import { TOWN } from '../map/townMap';
import { TILE } from '../render/raster';
import { drawActor, drawTown, hitTest } from '../render/mapRenderer';
import { positionAt } from '../render/walk';

export const WALK_TILES_PER_SEC = 8;

/** Canvas town view. Safe without a 2D context (happy-dom): drawing and walking become no-ops. */
export class MapView {
  private ctx: CanvasRenderingContext2D | null | undefined;
  private layer: HTMLCanvasElement | null = null;
  private layerScale = 0;
  private scale = 1;
  private last: GameState | null = null;
  private cb: (p: PlaceId) => void = () => {};
  private finish: (() => void) | null = null;

  constructor(private canvas: HTMLCanvasElement) {
    canvas.addEventListener('click', (e) => this.onClick(e));
  }

  private context(): CanvasRenderingContext2D | null {
    if (this.ctx === undefined) {
      try { this.ctx = this.canvas.getContext('2d'); } catch { this.ctx = null; }
    }
    return this.ctx ?? null;
  }

  onBuildingClick(cb: (p: PlaceId) => void): void { this.cb = cb; }

  /** Largest integer scale that fits the container (width) and the window (height). */
  private fitScale(): number {
    const w = this.canvas.parentElement?.clientWidth || 0;
    const hgt = (typeof window !== 'undefined' ? window.innerHeight : 0) - 220;
    let s = w > 0 ? Math.floor(w / (TOWN.cols * TILE)) : 1;
    if (hgt > 0) s = Math.min(s, Math.floor(hgt / (TOWN.rows * TILE)));
    return Math.max(1, s);
  }

  private doorOf(place: PlaceId): Point {
    return TOWN.buildings.find((b) => b.place === place)!.door;
  }

  private paint(moving: { actor: ActorId; pos: Point; frame: 0 | 1 } | null): void {
    const ctx = this.context();
    if (!ctx || !this.last) return;
    const scale = this.scale;
    if (this.layerScale !== scale || !this.layer) {
      this.layer = this.canvas.ownerDocument.createElement('canvas');
      this.layer.width = TOWN.cols * TILE * scale;
      this.layer.height = TOWN.rows * TILE * scale;
      const lctx = this.layer.getContext('2d');
      if (!lctx) return;
      drawTown(lctx, TOWN, scale);
      this.layerScale = scale;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.layer, 0, 0);
    const rest = (who: ActorId): { pos: Point; frame: 0 | 1 } | null => {
      const st = who === 'player' ? this.last!.player : this.last!.rival;
      return st ? { pos: this.doorOf(st.location), frame: 0 } : null;
    };
    const at = (who: ActorId) => (moving?.actor === who ? moving : rest(who));
    const rival = at('rival');
    const player = at('player');
    if (rival) {
      let pos = rival.pos;
      // Same tile as the player: nudge the rival aside so both stay visible.
      if (player && Math.abs(player.pos.x - pos.x) < 0.5 && Math.abs(player.pos.y - pos.y) < 0.5) pos = { x: pos.x + 0.4, y: pos.y };
      drawActor(ctx, 'rival', pos, rival.frame, scale);
    }
    if (player) drawActor(ctx, 'player', player.pos, player.frame, scale);
  }

  draw(s: GameState): void {
    this.last = s;
    const ctx = this.context();
    if (!ctx) return;
    this.scale = this.fitScale();
    const w = TOWN.cols * TILE * this.scale;
    const hgt = TOWN.rows * TILE * this.scale;
    if (this.canvas.width !== w || this.canvas.height !== hgt) {
      this.canvas.width = w;
      this.canvas.height = hgt;
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${hgt}px`;
    }
    this.paint(null);
  }

  animateWalk(actor: ActorId, path: Point[], speed: number): Promise<void> {
    if (!this.context() || path.length < 2 || !this.last) return Promise.resolve();
    return new Promise<void>((resolve) => {
      const t0 = performance.now();
      this.finish = () => { this.finish = null; resolve(); };
      const frame = (now: number) => {
        if (!this.finish) return;
        const r = positionAt(path, now - t0, WALK_TILES_PER_SEC * speed);
        this.paint({ actor, pos: r.pos, frame: r.frame });
        if (r.done) this.finish();
        else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  }

  /** Stop for good: end any walk without painting. Call when the town screen is replaced. */
  dispose(): void {
    this.last = null;
    this.finish?.();
  }

  /** End a walk in progress at once. */
  skip(): void {
    const f = this.finish;
    if (f) { f(); if (this.last) this.paint(null); }
  }

  private onClick(e: MouseEvent): void {
    if (this.finish) { this.skip(); return; }
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width) return;
    const x = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (this.canvas.height / rect.height);
    const place = hitTest(TOWN, x, y, this.scale);
    if (place) this.cb(place);
  }
}
