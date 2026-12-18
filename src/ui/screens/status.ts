import type { GameState, Track } from '../../engine/types';
import { measureGoals } from '../../engine/goals';
import { JOBS, jobTitle } from '../../content/jobs';
import { COURSES } from '../../content/courses';
import { APARTMENTS } from '../../content/apartments';
import { ITEMS } from '../../content/items';
import { PROPERTIES } from '../../content/properties';
import { h } from '../dom';
import { money, rentLabel } from '../hud';
import { wageOf } from '../../engine/career';
import { ownsItem } from '../../engine/actor';
import { B } from '../../content/balance';
import type { ActorState } from '../../engine/types';

/** "2 weeks of groceries (fridge holds 4)"; a diner meal this week is noted too. */
export function foodLine(a: ActorState): string {
  const n = a.groceries;
  const stock = n > 0 ? `${n} week${n === 1 ? '' : 's'} of groceries` : 'No groceries';
  const keep = ownsItem(a, 'fridge')
    ? ` (fridge holds ${B.FRIDGE_CAPACITY_WEEKS})`
    : n > 0 ? ' (no fridge: spoils at End Week)' : '';
  return stock + keep + (a.ateThisWeek ? ', ate at the diner this week' : '');
}

const row = (label: string, value: string) =>
  h('div', { class: 'status-row' }, h('span', { class: 'status-label' }, label), h('span', {}, value));

export function renderStatus(s: GameState, onClose: () => void): HTMLElement {
  const a = s.player;
  const m = measureGoals(a);
  const g = s.settings.goals;
  const sandbox = s.phase === 'sandbox';
  const vs = (v: string, target: string) => (sandbox ? v : `${v} / ${target}`);
  const job = a.job ? JOBS[a.job] : null;
  const apt = APARTMENTS[a.apartment];
  const items = a.items.map((i) =>
    ITEMS[i.itemId].name + (i.weeksLeft === null ? '' : ` (${i.weeksLeft} wk left)`));
  const list = (xs: string[]) => (xs.length ? xs.join(', ') : 'None');
  const r = s.rival && s.phase !== 'sandbox' ? s.rival : null;
  const rm = r ? measureGoals(r) : null;
  const rjob = r?.job ? JOBS[r.job] : null;
  return h('div', { class: 'screen status' },
    h('h2', {}, `${a.name}'s status`),
    // Side by side on wide screens: your details, then the rival's progress.
    h('div', { class: 'status-cols' },
      h('div', { class: 'status-player' },
        row('Wealth', vs(money(m.wealth), money(g.wealth))),
        row('Happiness', vs(`${m.happiness}`, `${g.happiness}`)),
        row('Education', vs(`${m.education}`, `${g.education}`)),
        row('Career', vs(`${m.career}`, `${g.career}`)),
        row('Experience', (Object.keys(a.experience) as Track[]).map((k) => `${k} ${a.experience[k].toLocaleString('en-US')}`).join(' · ')),
        row('Job', job ? `${jobTitle(job)}, ${money(wageOf(a))}/hr` : 'No job'),
        row('Courses', list(a.completedCourses.map((c) => COURSES[c].name))),
        row('Food', foodLine(a)),
        row('Home', `${apt.name}, rent ${rentLabel(apt.rent)}`),
        row('Possessions', list(items)),
        row('Properties', list(a.properties.map((p) => PROPERTIES[p].name))),
        row('Cash', money(a.cash)),
        row('Savings', money(a.savings)),
        row('Loan', money(a.loan)),
      ),
      r && rm && h('div', { class: 'status-rival' },
        h('h3', {}, `${r.name}'s progress`),
        row('Wealth', `${money(rm.wealth)} / ${money(g.wealth)}`),
        row('Happiness', `${rm.happiness} / ${g.happiness}`),
        row('Education', `${rm.education} / ${g.education}`),
        row('Career', `${rm.career} / ${g.career}`),
        row('Job', rjob ? jobTitle(rjob) : 'No job'),
      ),
    ),
    h('button', { class: 'btn', 'data-action': 'close', onclick: () => onClose() }, 'Close'),
  );
}
