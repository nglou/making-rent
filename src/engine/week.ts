import type { ActorState, GameState, RelaxKind, WeekReport } from './types';
import { Rng } from './rng';
import { apartmentAllows, bonusHours, charge, homePlace, ownsItem, resaleValue } from './actor';
import { meetsGoals } from './goals';
import { rollEvent, rollTheft } from './events';
import { rollPawnStock, rollSale } from './state';
import { B } from '../content/balance';
import { PROPERTIES } from '../content/properties';
import { APARTMENTS } from '../content/apartments';
import { ITEMS } from '../content/items';
import { fmtMoney } from './realestate';

export type Step = (s: GameState, a: ActorState, rng: Rng, msgs: string[]) => void;

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** 1. Eat groceries or go hungry; groceries spoil without a fridge. */
export const stepFood: Step = (_s, a, _rng, msgs) => {
  if (!a.ateThisWeek) {
    if (a.groceries > 0) {
      a.groceries -= 1;
      a.hungry = false;
    } else {
      a.hungry = true;
      msgs.push('You went hungry');
    }
  } else {
    a.hungry = false;
  }
  if (!ownsItem(a, 'fridge')) a.groceries = 0;
};

/** 2. Random event, then theft. */
export const stepEvents: Step = (s, a, rng, msgs) => {
  const ev = rollEvent(s, a, rng);
  if (ev) msgs.push(ev);
  const theft = rollTheft(s, a, rng);
  if (theft) msgs.push(theft);
};

/** Remove slot items beyond `max`, cheapest first. Slot items are those `slotsUsed` counts. */
function trimSlotItems(a: ActorState, max: number): number {
  const slotItems = a.items.filter(i => ITEMS[i.itemId].usesSlot);
  const excess = slotItems.length - max;
  if (excess <= 0) return 0;
  // stable: cheapest first, oldest (lowest uid) first on ties
  const doomed = new Set(
    [...slotItems].sort((x, y) => ITEMS[x.itemId].price - ITEMS[y.itemId].price || x.uid - y.uid)
      .slice(0, excess).map(i => i.uid),
  );
  a.items = a.items.filter(i => !doomed.has(i.uid));
  return excess;
}

/** 3. Collect rent; late fee, then eviction (or loan if already in the room). */
export const stepRent: Step = (s, a, _rng, msgs) => {
  if (s.week < a.rentDueWeek) return;
  const apt = APARTMENTS[a.apartment];
  if (a.cash + a.savings >= apt.rent) {
    const fromCash = Math.min(a.cash, apt.rent);
    a.cash -= fromCash;
    a.savings -= apt.rent - fromCash;
    a.rentDueWeek += B.RENT_PERIOD_WEEKS;
    a.rentMissed = 0;
    msgs.push(`Rent paid: $${apt.rent}`);
    return;
  }
  a.rentMissed += 1;
  if (a.rentMissed === 1) {
    charge(a, B.LATE_FEE);
    a.rentDueWeek = s.week + 1;
    msgs.push(`Rent is overdue — pay by next week or be evicted (late fee $${B.LATE_FEE})`);
    return;
  }
  if (a.apartment !== 'room') {
    a.apartment = 'room';
    const toSell = a.items.filter(i => !apartmentAllows('room', i.itemId));
    // The eviction line comes first; the item count is filled in once the slot trim has run.
    const evictionAt = msgs.length;
    msgs.push('');
    for (const i of toSell) {
      const value = resaleValue(i.itemId);
      a.cash += value;
      msgs.push(`Sold your ${ITEMS[i.itemId].name} for ${fmtMoney(value)} (no room for it)`);
    }
    a.items = a.items.filter(i => apartmentAllows('room', i.itemId));
    const removed = trimSlotItems(a, APARTMENTS.room.maxItems);
    msgs[evictionAt] = `You were evicted and moved to ${APARTMENTS.room.name}` +
      (removed > 0 ? `; ${removed} item${removed === 1 ? '' : 's'} had to go` : '');
  } else {
    // By design: when even the cheapest room can't be paid, the rent rolls onto the loan instead of going through charge().
    a.loan += apt.rent;
    msgs.push(`You couldn't pay rent; $${apt.rent} was added to your loan`);
  }
  a.happiness = clamp(a.happiness - B.EVICTION_HAPPINESS_PENALTY, 0, 100);
  a.rentDueWeek = s.week + B.RENT_PERIOD_WEEKS;
  a.rentMissed = 0;
};

/** 4. Property income: rent (unless vacant) minus upkeep. */
export const stepPropertyIncome: Step = (_s, a, _rng, msgs) => {
  for (const id of a.properties) {
    const p = PROPERTIES[id];
    if (a.vacantThisWeek.includes(id)) {
      msgs.push(`${p.name} was vacant: no rent`);
    } else {
      a.cash += p.weeklyRent;
      msgs.push(`${p.name} rent: $${p.weeklyRent}`);
    }
    charge(a, p.upkeep);
    if (p.upkeep > 0) msgs.push(`${p.name} upkeep: $${p.upkeep}`);
  }
};

/** 5. Vehicle upkeep: owned items with a weekly upkeep cost. */
export const stepVehicleUpkeep: Step = (_s, a, _rng, msgs) => {
  for (const i of a.items) {
    const upkeep = ITEMS[i.itemId].upkeep;
    if (upkeep) {
      charge(a, upkeep);
      msgs.push(`${ITEMS[i.itemId].name} upkeep: $${upkeep}`);
    }
  }
};

/** 6. Savings and loan interest. */
export const stepInterest: Step = (_s, a, _rng, msgs) => {
  const earned = Math.round(a.savings * B.SAVINGS_RATE_WEEKLY);
  const owed = Math.round(a.loan * B.LOAN_RATE_WEEKLY);
  a.savings += earned;
  a.loan += owed;
  if (earned > 0) msgs.push(`Savings interest: $${earned}`);
  if (owed > 0) msgs.push(`Loan interest: $${owed}`);
};

/** 7. Clothing wears down and is removed at 0. */
export const stepWear: Step = (_s, a, _rng, msgs) => {
  for (const i of a.items) {
    if (i.weeksLeft !== null) i.weeksLeft -= 1;
  }
  a.items = a.items.filter(i => {
    if (i.weeksLeft !== null && i.weeksLeft <= 0) {
      msgs.push(`Your ${ITEMS[i.itemId].name} wore out`);
      return false;
    }
    return true;
  });
};

/** 8. Weekly happiness change. */
export const stepHappiness: Step = (_s, a) => {
  const comfort = a.items.reduce((n, i) => n + ITEMS[i.itemId].comfort, 0);
  const delta =
    -B.HAPPINESS_DRIFT +
    APARTMENTS[a.apartment].weeklyHappiness +
    Math.min(comfort, APARTMENTS[a.apartment].comfortCap) -
    (a.workedThisWeek > B.OVERWORK_HOURS ? B.OVERWORK_PENALTY : 0) -
    (a.hungry ? B.HUNGRY_HAPPINESS_PENALTY : 0) -
    (a.loan > 0 ? B.LOAN_HAPPINESS_PENALTY : 0) +
    (a.location === homePlace(a) ? B.END_AT_HOME_BONUS : 0);
  a.happiness = clamp(Math.round(a.happiness + delta), 0, 100);
};

/** 9. Relax streaks: grow for kinds used this week, reset for the rest. */
export const stepRelaxStreaks: Step = (_s, a) => {
  for (const kind of Object.keys(a.relaxStreaks) as RelaxKind[]) {
    a.relaxStreaks[kind] = a.relaxedThisWeek.includes(kind) ? a.relaxStreaks[kind] + 1 : 0;
  }
};

/** 10. A headhunter offer lapses once its week has passed. */
export const stepHeadhunter: Step = (s, a) => {
  if (a.headhunter && a.headhunter.expiresWeek < s.week + 1) a.headhunter = null;
};

/** 11. Reset weekly state. */
export const stepReset: Step = (_s, a, rng) => {
  a.hoursLeft = Math.max(0, B.WEEK_HOURS + bonusHours(a) - (a.hungry ? B.HUNGRY_HOURS_PENALTY : 0) - a.hoursPenaltyNextWeek);
  a.hoursPenaltyNextWeek = 0;
  a.ateThisWeek = false;
  a.workedThisWeek = 0;
  a.appliedThisWeek = [];
  a.relaxedThisWeek = [];
  a.vacantThisWeek = [];
  a.location = homePlace(a);
  a.pawnStock = rollPawnStock(rng);
};

const STEPS: Step[] = [
  stepFood, stepEvents, stepRent, stepPropertyIncome, stepVehicleUpkeep, stepInterest,
  stepWear, stepHappiness, stepRelaxStreaks, stepHeadhunter, stepReset,
];

function processActor(s: GameState, a: ActorState, rng: Rng): string[] {
  const msgs: string[] = [];
  for (const step of STEPS) step(s, a, rng, msgs);
  return msgs;
}

export function endWeek(state: GameState): { state: GameState; report: WeekReport } {
  const s = structuredClone(state);
  const rng = new Rng(s.rngState);
  const report: WeekReport = { week: s.week, player: [], rival: [], sale: s.sale, phase: s.phase };
  report.player = processActor(s, s.player, rng);
  if (s.rival) report.rival = processActor(s, s.rival, rng);
  s.week += 1;
  s.sale = rollSale(rng);
  if (s.phase === 'playing') {
    if (meetsGoals(s.player, s.settings.goals)) s.phase = 'won';
    else if (s.rival && meetsGoals(s.rival, s.settings.goals)) s.phase = 'lost';
  }
  s.rngState = rng.state;
  report.sale = s.sale;
  report.phase = s.phase;
  return { state: s, report };
}
