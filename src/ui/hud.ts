import type { GameState } from '../engine/types';
import { goalProgress } from '../engine/goals';
import { ownsItem, bonusHours } from '../engine/actor';
import { B } from '../content/balance';
import { APARTMENTS } from '../content/apartments';
import { h } from './dom';

export function money(n: number): string {
  return `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US')}`;
}

/** "$640 / 4 wks ($160/wk)": the bill and what it comes to each week. */
export function rentLabel(rent: number): string {
  return `${money(rent)} / ${B.RENT_PERIOD_WEEKS} wks (${money(Math.round(rent / B.RENT_PERIOD_WEEKS))}/wk)`;
}

function rentText(s: GameState): string {
  const a = s.player;
  if (a.rentMissed > 0) return 'Rent OVERDUE';
  const n = a.rentDueWeek - s.week;
  const amt = money(APARTMENTS[a.apartment].rent);
  return n <= 0 ? `Rent due this week (${amt})` : `Rent due in ${n} wk (${amt})`;
}

export interface HudHandlers { onPager?(): void }

/** The Pager button appears only for an owner of a pager, and only when the screen can open it. */
export function renderHud(s: GameState, on: HudHandlers = {}): HTMLElement {
  const a = s.player;
  const maxHours = B.WEEK_HOURS + bonusHours(a);
  const pct = Math.max(0, Math.min(100, (a.hoursLeft / maxHours) * 100));
  return h('div', { class: 'hud' },
    h('span', { class: 'hud-week' }, `WEEK ${s.week}`),
    h('span', { class: 'hud-hours' },
      h('span', { class: 'bar' }, h('span', { class: 'bar-fill', style: `width:${pct}%` })),
      ` ${a.hoursLeft}h/${maxHours}`),
    h('span', { class: 'hud-cash' }, money(a.cash)),
    h('span', { class: `hud-rent${a.rentMissed > 0 ? ' warn' : ''}` }, rentText(s)),
    a.hungry && h('span', { class: 'tag warn' }, 'HUNGRY'),
    !!on.onPager && ownsItem(a, 'pager') && h('button', { class: 'btn', 'data-action': 'pager', onclick: () => on.onPager?.() }, 'Pager'),
    s.phase === 'sandbox' && h('span', { class: 'tag' }, 'SANDBOX'),
  );
}

const GOAL_LABELS = [
  ['wealth', 'Wealth'], ['happiness', 'Happiness'], ['education', 'Education'], ['career', 'Career'],
] as const;

export interface PanelHandlers { onEndWeek(): void; onStatus(): void }

export function renderGoalsPanel(s: GameState, on: PanelHandlers = { onEndWeek() {}, onStatus() {} }): HTMLElement {
  const prog = goalProgress(s.player, s.settings.goals);
  const rprog = s.rival ? goalProgress(s.rival, s.settings.goals) : null;
  return h('div', { class: 'goals-panel' },
    ...(s.phase === 'sandbox' ? [] : GOAL_LABELS.map(([k, label]) =>
      h('div', { class: 'goal-row', 'data-goal': k },
        h('span', { class: 'goal-label' }, label),
        h('span', { class: 'bar' }, h('span', { class: 'bar-fill', style: `width:${Math.round(prog[k] * 100)}%` })),
        rprog && h('span', { class: 'bar rival-bar', title: s.rival!.name },
          h('span', { class: 'bar-fill', style: `width:${Math.round(rprog[k] * 100)}%` })),
      ))),
    h('div', { class: 'panel-buttons' },
      h('button', { class: 'btn', 'data-action': 'end-week', onclick: () => on.onEndWeek() }, 'End Week'),
      h('button', { class: 'btn', 'data-action': 'status', onclick: () => on.onStatus() }, 'Status'),
    ),
  );
}
