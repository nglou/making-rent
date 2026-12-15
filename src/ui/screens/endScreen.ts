import type { GameState } from '../../engine/types';
import { netWorth, measureGoals } from '../../engine/goals';
import { RIVAL_NAME } from '../../content/characters';
import { JOBS, jobTitle } from '../../content/jobs';
import { APARTMENTS } from '../../content/apartments';
import { h } from '../dom';
import { money } from '../hud';

const btn = (action: string, label: string, fn: () => void) =>
  h('button', { class: 'btn', 'data-action': action, onclick: () => fn() }, label);

export function renderEndScreen(
  s: GameState, on: { retire(): void; keepLiving(): void; newGame(): void },
): HTMLElement {
  if (s.phase === 'won') {
    return h('div', { class: 'screen end won' },
      h('h1', {}, 'You made it!'),
      h('p', {}, 'Every goal reached. The rent is paid and the future is yours.'),
      h('div', { class: 'menu' }, btn('retire', 'Retire', on.retire), btn('keep-living', 'Keep living', on.keepLiving)));
  }
  return h('div', { class: 'screen end lost' },
    h('h1', {}, `${RIVAL_NAME} got there first.`),
    h('p', {}, 'Better luck next time, or carry on at your own pace.'),
    h('div', { class: 'menu' },
      btn('new-game', 'New game', on.newGame), btn('keep-living', 'Keep living anyway', on.keepLiving)));
}

export function renderRetirement(s: GameState, onTitle: () => void): HTMLElement {
  const a = s.player;
  const row = (label: string, value: string) =>
    h('div', { class: 'status-row' }, h('span', { class: 'status-label' }, label), h('span', {}, value));
  return h('div', { class: 'screen end retired' },
    h('h1', {}, `${a.name} retires`),
    row('Weeks played', String(s.week - 1)),
    row('Net worth', money(netWorth(a))),
    row('Job', a.job ? jobTitle(JOBS[a.job]) : 'No job'),
    row('Education', String(measureGoals(a).education)),
    row('Home', APARTMENTS[a.apartment].name),
    btn('to-title', 'Back to title', onTitle));
}
