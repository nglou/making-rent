import type { GameState, WeekReport } from '../../engine/types';
import { ITEMS } from '../../content/items';
import { PLACES } from '../../content/places';
import { h } from '../dom';

export function renderWeekSummary(r: WeekReport, _s: GameState, onClose: () => void): HTMLElement {
  const item = ITEMS[r.sale.itemId];
  return h('div', { class: 'screen week-summary' },
    h('h2', {}, `Week ${r.week}`),
    ...(r.player.length ? r.player : ['A quiet week.']).map((m) => h('div', { class: 'summary-line' }, m)),
    h('p', { class: 'sale' },
      `This week's sale: ${item.name} ${Math.round(r.sale.pct * 100)}% off at ${PLACES[item.shop].name}`),
    h('button', { class: 'btn', 'data-action': 'close-summary', onclick: () => onClose() }, 'Continue'),
  );
}
