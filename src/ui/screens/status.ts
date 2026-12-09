import type { GameState } from '../../engine/types';
import { measureGoals } from '../../engine/goals';
import { JOBS } from '../../content/jobs';
import { COURSES } from '../../content/courses';
import { APARTMENTS } from '../../content/apartments';
import { ITEMS } from '../../content/items';
import { PROPERTIES } from '../../content/properties';
import { h } from '../dom';
import { money } from '../hud';

const row = (label: string, value: string) =>
  h('div', { class: 'status-row' }, h('span', { class: 'status-label' }, label), h('span', {}, value));

export function renderStatus(s: GameState, onClose: () => void): HTMLElement {
  const a = s.player;
  const m = measureGoals(a);
  const g = s.settings.goals;
  const job = a.job ? JOBS[a.job] : null;
  const apt = APARTMENTS[a.apartment];
  const items = a.items.map((i) =>
    ITEMS[i.itemId].name + (i.weeksLeft === null ? '' : ` (${i.weeksLeft} wk left)`));
  const list = (xs: string[]) => (xs.length ? xs.join(', ') : 'None');
  return h('div', { class: 'screen status' },
    h('h2', {}, `${a.name}'s status`),
    row('Wealth', `${money(m.wealth)} / ${money(g.wealth)}`),
    row('Happiness', `${m.happiness} / ${g.happiness}`),
    row('Education', `${m.education} / ${g.education}`),
    row('Career', `${m.career} / ${g.career}`),
    row('Job', job ? `${job.name}, ${money(Math.round(job.wage * a.wageMultiplier))}/hr` : 'No job'),
    row('Courses', list(a.completedCourses.map((c) => COURSES[c].name))),
    row('Home', `${apt.name}, ${money(apt.rent)} rent`),
    row('Possessions', list(items)),
    row('Properties', list(a.properties.map((p) => PROPERTIES[p].name))),
    row('Cash', money(a.cash)),
    row('Savings', money(a.savings)),
    row('Loan', money(a.loan)),
    h('button', { class: 'btn', 'data-action': 'close', onclick: () => onClose() }, 'Close'),
  );
}
