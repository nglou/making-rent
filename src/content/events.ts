import type { ActorState, GameState } from '../engine/types';
import type { Rng } from '../engine/rng';
import { charge, careerRank, ownsItem } from '../engine/actor';
import { wageOf } from '../engine/career';
import { sessionsLeft } from '../engine/education';
import { APARTMENTS } from './apartments';
import { B } from './balance';
import { ITEMS } from './items';
import { JOBS } from './jobs';
import { PROPERTIES } from './properties';

export interface EventDef {
  id: string;
  weight: number;
  when?: (a: ActorState, s: GameState) => boolean;
  /** Mutates the actor (a clone, inside endWeek) and returns the message for the week summary. */
  apply: (a: ActorState, s: GameState, rng: Rng) => string;
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const mood = (a: ActorState, d: number) => { a.happiness = clamp(a.happiness + d, 0, 100); };

/** The next rung up the actor's current track, if there is one. */
function nextRung(a: ActorState) {
  if (!a.job) return undefined;
  const cur = JOBS[a.job];
  if (cur.rank + 1 > B.HEADHUNTER_MAX_RANK) return undefined;
  return Object.values(JOBS).find((j) => j.track === cur.track && j.rank === cur.rank + 1);
}

/** Owned clothing with the highest dress level (first one on ties). */
function bestClothing(a: ActorState) {
  let best: ActorState['items'][number] | undefined;
  for (const i of a.items) {
    if (ITEMS[i.itemId].category !== 'clothing') continue;
    if (!best || (ITEMS[i.itemId].dressLevel ?? 0) > (ITEMS[best.itemId].dressLevel ?? 0)) best = i;
  }
  return best;
}

export const EVENTS: EventDef[] = [
  { id: 'raise', weight: 3, when: (a) => a.job !== null,
    apply: (a) => { a.wageMultiplier = Math.round((a.wageMultiplier + 0.1) * 100) / 100; return 'Your boss noticed the extra effort: you got a 10% raise'; } },
  { id: 'layoff', weight: 1, when: (a) => a.job !== null && careerRank(a) <= 4,
    apply: (a) => { a.job = null; mood(a, -5); return 'The company "restructured" and your job went with it. You are laid off'; } },
  { id: 'flu', weight: 3,
    apply: (a) => { a.hoursPenaltyNextWeek += 10; return 'You caught the flu going around. Next week you are 10 hours short'; } },
  { id: 'mugging', weight: 2, when: (a) => a.cash >= 100,
    apply: (a) => { const lost = Math.round(a.cash * 0.3); a.cash -= lost; return `Someone lifted your wallet on the way home: -$${lost}`; } },
  { id: 'found_money', weight: 3,
    apply: (a) => { a.cash += 20; return 'You found $20 in an old coat pocket'; } },
  { id: 'party', weight: 3,
    apply: (a) => { mood(a, 5); return 'A neighbour threw a party and you got an invite. Fun was had'; } },
  { id: 'landlord_fee', weight: 2,
    apply: (a) => { const fee = Math.round(APARTMENTS[a.apartment].rent * 0.25); charge(a, fee); return `The landlord found a clause about "administrative costs": -$${fee}`; } },
  { id: 'property_repair', weight: 2, when: (a) => a.properties.length > 0,
    apply: (a, _s, rng) => {
      const p = PROPERTIES[rng.pick(a.properties)];
      const cost = Math.round(p.price * 0.02);
      charge(a, cost);
      return `${p.name} needed repairs: -$${cost}`;
    } },
  { id: 'vacancy', weight: 2, when: (a) => a.properties.length > 0,
    apply: (a, _s, rng) => {
      const id = rng.pick(a.properties);
      if (!a.vacantThisWeek.includes(id)) a.vacantThisWeek.push(id);
      return `Your tenants at ${PROPERTIES[id].name} skipped town. No rent this week`;
    } },
  { id: 'headhunter', weight: 2, when: (a) => ownsItem(a, 'pager') && a.job !== null && nextRung(a) !== undefined,
    apply: (a, s) => {
      const job = nextRung(a)!;
      a.headhunter = { job: job.id, expiresWeek: s.week + 1 };
      return `Your pager buzzed: a recruiter has a ${job.name} opening and will skip the experience check, but only for a week. Use the Pager`;
    } },
  { id: 'power_cut', weight: 2,
    apply: (a) => { mood(a, -3); return 'The power was out for two days. Cold dinners and candles'; } },
  { id: 'tax_refund', weight: 2, when: (a) => a.job !== null,
    apply: (a) => { a.cash += 100; return 'A tax refund cheque arrived: +$100'; } },
  { id: 'bonus', weight: 1, when: (a) => careerRank(a) >= 3,
    apply: (a) => { const b = Math.round(wageOf(a) * 20); a.cash += b; return `A year-end style bonus landed early: +$${b}`; } },
  { id: 'broken_appliance', weight: 2, when: (a) => ownsItem(a, 'fridge') || ownsItem(a, 'microwave'),
    apply: (a) => { charge(a, 50); return 'Something in the kitchen started smoking. Repair bill: -$50'; } },
  { id: 'concert', weight: 2,
    apply: (a) => { mood(a, 6); charge(a, 30); return 'You caught a loud band at the all-ages club: +6 happiness, -$30'; } },
  { id: 'scratch_card', weight: 1,
    apply: (a) => { a.cash += 250; return 'You scratched a card at the corner store and it paid out: +$250'; } },
  { id: 'car_trouble', weight: 2, when: (a) => ownsItem(a, 'used_car'),
    apply: (a) => { charge(a, 150); return 'The car made a noise like a dying walrus. Mechanic: -$150'; } },
  { id: 'flat_tire', weight: 2, when: (a) => ownsItem(a, 'bicycle'),
    apply: (a) => { charge(a, 15); return 'Flat tire on the bicycle. Patch kit: -$15'; } },
  { id: 'study_group', weight: 2, when: (a) => a.enrolled !== null && sessionsLeft(a) > 1,
    apply: (a) => { a.sessionsDone += 1; return 'A study group swapped notes with you. One class session counted for free'; } },
  { id: 'overslept', weight: 2,
    apply: (a) => { a.hoursPenaltyNextWeek += 4; return 'Alarm clock died. You lose 4 hours next week catching up'; } },
  { id: 'boss_praise', weight: 2, when: (a) => a.job !== null,
    apply: (a) => { mood(a, 3); return 'Your boss said "nice work" in front of everyone'; } },
  { id: 'parking_ticket', weight: 2, when: (a) => ownsItem(a, 'used_car'),
    apply: (a) => { charge(a, 40); return 'Parking ticket under the wiper: -$40'; } },
  { id: 'old_friend', weight: 2,
    apply: (a) => { mood(a, 4); return 'An old friend called out of the blue. You talked for hours'; } },
  { id: 'dentist', weight: 2,
    apply: (a) => { charge(a, 80); return 'A tooth had opinions. Dentist: -$80'; } },
  { id: 'laundry_disaster', weight: 2, when: (a) => bestClothing(a) !== undefined,
    apply: (a) => {
      const c = bestClothing(a)!;
      if (c.weeksLeft !== null) c.weeksLeft = Math.max(1, c.weeksLeft - 8);
      return `Red sock, white wash: your ${ITEMS[c.itemId].name} is looking rough`;
    } },
];
