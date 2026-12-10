import type { GameState } from '../../engine/types';
import { h } from '../dom';
import { renderHud, renderGoalsPanel } from '../hud';

export interface TownHandlers { onEndWeek(): void; onStatus(): void; onPager?(): void }

export interface TownScreen {
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  /** Re-render HUD, goals panel and the message log. */
  refresh(s: GameState, log: string[]): void;
  /** Show a modal over the town; returns a function that removes it. */
  modal(content: HTMLElement): () => void;
}

export function renderTown(s: GameState, log: string[], on: TownHandlers): TownScreen {
  const canvas = document.createElement('canvas');
  const hudSlot = h('div', { class: 'hud-slot' });
  const panelSlot = h('div', { class: 'panel-slot' });
  const logEl = h('div', { class: 'message-log' });
  const mapWrap = h('div', { class: 'map-wrap' }, canvas);
  const el = h('div', { class: 'screen town' }, hudSlot, h('div', { class: 'town-main' }, mapWrap, panelSlot), logEl);
  const refresh = (st: GameState, lines: string[]) => {
    hudSlot.replaceChildren(renderHud(st, { onPager: on.onPager }));
    panelSlot.replaceChildren(renderGoalsPanel(st, on));
    logEl.replaceChildren(...lines.map((l) => h('div', {}, l)));
  };
  const modal = (content: HTMLElement) => {
    const m = h('div', { class: 'modal' }, h('div', { class: 'modal-box' }, content));
    el.append(m);
    return () => m.remove();
  };
  refresh(s, log);
  return { el, canvas, refresh, modal };
}
