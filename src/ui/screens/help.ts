import type { PlaceId } from '../../engine/types';
import { h } from '../dom';
import { PLACES } from '../../content/places';
import { ITEMS } from '../../content/items';
import { JOBS } from '../../content/jobs';
import { APARTMENTS } from '../../content/apartments';
import { ABOUT_TEXT, HOW_TO_PLAY, KEYBOARD_HELP, PLACE_HELP } from '../../content/help';

export type HelpTopic = 'howto' | 'places' | 'keyboard' | 'about';

export const HELP_TOPICS: { id: HelpTopic; label: string }[] = [
  { id: 'howto', label: 'How to Play' },
  { id: 'places', label: 'Places' },
  { id: 'keyboard', label: 'Keyboard' },
  { id: 'about', label: 'About' },
];

const homePlaces = new Set<PlaceId>(Object.values(APARTMENTS).map((a) => a.place));

function placeLine(p: PlaceId): HTMLElement {
  const sells = Object.values(ITEMS).filter((i) => i.shop === p).map((i) => i.name);
  const jobs = Object.values(JOBS).filter((j) => j.place === p).map((j) => j.name);
  return h('div', { class: 'help-place', 'data-place': p },
    h('span', { class: 'status-label' }, PLACES[p].name), ` ${PLACE_HELP[p]}`,
    sells.length > 0 && h('div', { class: 'help-detail' }, `Sells: ${sells.join(', ')}`),
    jobs.length > 0 && h('div', { class: 'help-detail' }, `Jobs: ${jobs.join(', ')}`));
}

function body(topic: HelpTopic): HTMLElement {
  switch (topic) {
    case 'howto':
      return h('div', {}, ...HOW_TO_PLAY.map((s) => h('p', {}, h('span', { class: 'status-label' }, `${s.title}. `), s.body)));
    case 'places': {
      const places = (Object.keys(PLACES) as PlaceId[]).filter((p) => !homePlaces.has(p));
      const homes = Object.values(APARTMENTS).map((a) => a.name).join(', ');
      return h('div', {}, ...places.map(placeLine),
        h('div', { class: 'help-place' }, h('span', { class: 'status-label' }, 'Apartments'), ` (${homes}) ${PLACE_HELP.apt_room}`));
    }
    case 'keyboard':
      return h('div', {}, ...KEYBOARD_HELP.map(([k, what]) => h('div', { class: 'status-row' }, h('span', { class: 'status-label' }, k), h('span', {}, what))));
    case 'about':
      return h('div', {}, ...ABOUT_TEXT.map((t) => h('p', {}, t)));
  }
}

/** Help window with a tab per topic; switching tabs re-renders in place. */
export function renderHelp(topic: HelpTopic, onClose: () => void): HTMLElement {
  const el = h('div', { class: 'help' });
  const show = (t: HelpTopic) => {
    el.replaceChildren(
      h('div', { class: 'help-tabs' }, ...HELP_TOPICS.map((x) =>
        h('button', { class: `btn${x.id === t ? ' selected' : ''}`, 'data-topic': x.id, onclick: () => show(x.id) }, x.label))),
      h('div', { class: 'help-body', 'data-help': t }, body(t)),
      h('button', { class: 'btn', 'data-action': 'help-close', onclick: () => onClose() }, 'Close'),
    );
  };
  show(topic);
  return el;
}
