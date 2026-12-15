import type { Action, MoneyActionType, ActorId, ActorState, GameState, PlaceId, RelaxKind } from './types';
import { applyAction } from './actions';
import { getActor, homePlace, ownsItem } from './actor';
import { COURSES } from '../content/courses';
import { APARTMENTS } from '../content/apartments';
import { jobEligibility } from './career';
import { openCourses } from './education';
import { fmtMoney } from './realestate';
import { JOBS, jobTitle } from '../content/jobs';
import { ITEMS } from '../content/items';
import { PROPERTIES } from '../content/properties';

export interface ActionOption {
  label: string;
  action: Action;
  hours: number;
  cost: number;
  enabled: boolean;
  reason?: string;
  group: string;
}

export type MenuEntry = { label: string; action: Action; group: string };

const ATTEND: MenuEntry = { label: 'Attend class', action: { type: 'attendClass' }, group: 'Study' };

const relaxEntry = (label: string, kind: RelaxKind): MenuEntry => ({ label, action: { type: 'relax', kind }, group: 'Relax' });

/** Home: rest, TV and music (always listed; measure() disables what you can't do), plus classes with a computer. */
const homeMenu = (place: PlaceId) => (_s: GameState, a: ActorState): MenuEntry[] =>
  homePlace(a) !== place ? [] : [
    relaxEntry('Rest', 'rest'), relaxEntry('Watch TV', 'tv'), relaxEntry('Listen to music', 'music'),
    ...(ownsItem(a, 'computer') ? [ATTEND] : []),
  ];

/** One buy entry per item the shop stocks. */
const shopMenu = (place: PlaceId): MenuEntry[] =>
  Object.values(ITEMS).filter((i) => i.shop === place).map((i): MenuEntry => ({
    label: `Buy ${i.name}`, action: { type: 'buyItem', item: i.id }, group: place === 'mart' ? 'Clothing & appliances' : 'Shop',
  }));

/** Place-specific menus. Later tasks add entries; places without one get only the generic job options. */
export const MENU_BUILDERS: Partial<Record<PlaceId, (s: GameState, a: ActorState) => MenuEntry[]>> = {
  // Only the next step on each ladder: completed and still-locked courses stay off the list.
  college: (_s, a) => [
    ...openCourses(a).map((id): MenuEntry => ({
      label: `Enroll: ${COURSES[id].name}`, action: { type: 'enroll', course: id }, group: 'Courses',
    })),
    ATTEND,
  ],
  ...Object.fromEntries(Object.values(APARTMENTS).map((apt) => [apt.place, homeMenu(apt.place)])),
  rentals: (_s, a) => [
    { label: 'Pay rent early', action: { type: 'payRentEarly' }, group: 'Rent' },
    ...Object.values(APARTMENTS).filter((apt) => apt.id !== a.apartment).map((apt): MenuEntry => ({
      label: `Move to ${apt.name}`, action: { type: 'moveApartment', apartment: apt.id }, group: 'Move',
    })),
  ],
  bank: (_s, a) => {
    const m = (label: string, type: MoneyActionType, amount: number): MenuEntry =>
      ({ label, action: { type, amount }, group: type === 'deposit' || type === 'withdraw' ? 'Savings' : 'Loans' });
    return [
      m('Deposit $100', 'deposit', 100), m('Deposit $500', 'deposit', 500), m('Deposit all', 'deposit', a.cash),
      m('Withdraw $100', 'withdraw', 100), m('Withdraw $500', 'withdraw', 500), m('Withdraw all', 'withdraw', a.savings),
      m('Borrow $100', 'borrow', 100), m('Borrow $500', 'borrow', 500),
      m('Repay $100', 'repay', 100), m('Repay all', 'repay', Math.min(a.loan, a.cash)),
    ];
  },
  realty: () => Object.values(PROPERTIES).flatMap((p): MenuEntry[] => [
    { label: `Buy ${p.name}`, action: { type: 'buyProperty', property: p.id }, group: 'Buy' },
    { label: `Sell ${p.name}`, action: { type: 'sellProperty', property: p.id }, group: 'Sell' },
  ]),
  video: () => [relaxEntry('Rent a video', 'video')],
  diner: () => [{ label: 'Eat meal', action: { type: 'eatMeal' }, group: 'Food' }],
  furniture: () => shopMenu('furniture'),
  computers: () => shopMenu('computers'),
  wheels: () => shopMenu('wheels'),
  pawn: (_s, a) => [
    ...a.pawnStock.map((o, index): MenuEntry => ({
      label: `Buy ${ITEMS[o.itemId].name} (pawned)`, action: { type: 'buyPawnItem', index }, group: 'For sale',
    })),
    ...a.items.map((i): MenuEntry => ({
      label: `Sell ${ITEMS[i.itemId].name}`, action: { type: 'sellItem', uid: i.uid }, group: 'Sell',
    })),
  ],
  mart: (_s, a) => [
    ...shopMenu('mart'),
    { label: 'Buy groceries (1 week)', action: { type: 'buyGroceries', weeks: 1 }, group: 'Food' },
    ...(ownsItem(a, 'fridge')
      ? [{ label: 'Buy groceries (4 weeks)', action: { type: 'buyGroceries', weeks: 4 } as Action, group: 'Food' }]
      : []),
  ],
};

const WORK_CHOICES = [4, 8];

/** Hours and cash an action would take, measured by running the real rules on a copy. */
function measure(s: GameState, actorId: ActorId, action: Action, place: PlaceId) {
  const before = getActor(s, actorId);
  const r = applyAction(s, actorId, action);
  if (r.ok) {
    const after = getActor(r.state, actorId);
    return { ok: true as const, error: '', hours: before.hoursLeft - after.hoursLeft, cost: before.cash - after.cash };
  }
  // Rejected: re-run on a well-off copy standing in the right place, to learn the nominal price.
  const rich = structuredClone(s);
  const ra = getActor(rich, actorId);
  ra.cash = 1_000_000_000;
  ra.hoursLeft = 1000;
  ra.location = place;
  const rr = applyAction(rich, actorId, action);
  const hours = rr.ok ? 1000 - getActor(rr.state, actorId).hoursLeft : 0;
  const cost = rr.ok ? 1_000_000_000 - getActor(rr.state, actorId).cash : 0;
  return { ok: false as const, error: r.error, hours, cost };
}

function genericCandidates(s: GameState, a: ActorState, place: PlaceId): MenuEntry[] {
  // Work (at your own workplace) comes before the Apply buttons; Quit sits apart at the very end
  // so it can't be hit by mistake next to a Work button.
  const out: MenuEntry[] = [];
  const atWorkplace = !!a.job && JOBS[a.job].place === place;
  if (atWorkplace) {
    const amounts = [...WORK_CHOICES];
    if (a.hoursLeft > 0 && !amounts.includes(a.hoursLeft)) amounts.push(a.hoursLeft);
    for (const n of amounts) {
      const all = n === a.hoursLeft && !WORK_CHOICES.includes(n);
      out.push({ label: all ? `Work all ${n} hrs` : `Work ${n} hrs`, action: { type: 'work', hours: n }, group: 'Work' });
    }
  }
  for (const job of Object.values(JOBS)) {
    if (place === 'employment' || job.place === place) {
      out.push({ label: `Apply: ${jobTitle(job)}, ${fmtMoney(job.wage)}/hr`, action: { type: 'applyJob', job: job.id }, group: 'Jobs' });
    }
  }
  if (atWorkplace) out.push({ label: 'Quit job', action: { type: 'quitJob' }, group: 'Quit' });
  return out;
}

export function placeActions(s: GameState, actorId: ActorId, place: PlaceId): ActionOption[] {
  const a = getActor(s, actorId);
  return buildOptions(s, actorId, a, place, [...(MENU_BUILDERS[place]?.(s, a) ?? []), ...genericCandidates(s, a, place)]);
}

function buildOptions(s: GameState, actorId: ActorId, a: ActorState, place: PlaceId, candidates: MenuEntry[]): ActionOption[] {
  return candidates.map((c) => {
    const m = measure(s, actorId, c.action, place);
    let enabled = m.ok;
    let reason = m.ok ? undefined : m.error;
    if (c.action.type === 'applyJob') {
      const el = jobEligibility(a, c.action.job, s.week);
      if (!el.ok) { enabled = false; reason = el.missing.join('; '); }
    }
    return { label: c.label, action: c.action, hours: m.hours, cost: m.cost, enabled, ...(enabled ? {} : { reason }), group: c.group };
  });
}

/** Options available from anywhere: with a pager, apply for any job without travelling. */
export function anywhereActions(s: GameState, actorId: ActorId): ActionOption[] {
  const a = getActor(s, actorId);
  if (!ownsItem(a, 'pager')) return [];
  return buildOptions(s, actorId, a, a.location, genericCandidates(s, a, 'employment').filter((c) => c.action.type === 'applyJob'));
}
