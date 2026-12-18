import type { Action, ActorId, CourseId, ActorState, ApartmentId, GameState, ItemId, JobId, PlaceId, PropertyId, RelaxKind, Track } from '../engine/types';
import type { Difficulty } from '../engine/types';
import type { Point } from '../map/townMap';
import { applyAction } from '../engine/actions';
import { Rng } from '../engine/rng';
import { apartmentAllows, resaleValue, careerRank, dressLevel, eduPoints, getActor, homePlace, ownsItem, slotsUsed, speedOf } from '../engine/actor';
import { jobEligibility } from '../engine/career';
import { canEnroll, openCourses } from '../engine/education';
import { netWorth } from '../engine/goals';
import { realEstateUnlocked } from '../engine/realestate';
import { groceryPrice } from '../engine/food';
import { itemPrice } from '../engine/shopping';
import { B } from '../content/balance';
import { APARTMENT_ORDER, APARTMENTS } from '../content/apartments';
import { TRACK_COURSES, COURSES } from '../content/courses';
import { ITEMS } from '../content/items';
import { JOBS } from '../content/jobs';
import { PROPERTIES } from '../content/properties';
import { findPath, travelHours } from '../map/path';
import { TOWN } from '../map/townMap';

export interface BotStyle { efficiency: number; mistakeRate: number; varyRelax: boolean; useSales: boolean }

export const DIFFICULTY_STYLES: Record<Difficulty, BotStyle> = {
  easy: { efficiency: 0.55, mistakeRate: 0.15, varyRelax: false, useSales: false },
  normal: { efficiency: 0.7, mistakeRate: 0.08, varyRelax: true, useSales: false },
  hard: { efficiency: 0.95, mistakeRate: 0.01, varyRelax: true, useSales: true },
};
/** A good-player stand-in for balance checks. */
export const PROXY_STYLE: BotStyle = { efficiency: 1, mistakeRate: 0, varyRelax: true, useSales: true };
export const ROUTINE_STYLE: BotStyle = { efficiency: 1, mistakeRate: 0, varyRelax: false, useSales: false };

export interface BotStep { action: Action; path?: Point[]; messages: string[] }

const MAX_ACTIONS = 60;
export const SLACK_EFFICIENCY = 0.5;
export const POSSESSION_PRIORITY: ItemId[] = [
  'fridge', 'bed', 'tv', 'pager', 'bicycle', 'computer', 'vcr', 'couch', 'stereo', 'microwave', 'used_car', 'lamp', 'rug', 'art_collection', 'sports_car',
];

/**
 * The action that does `then` at `place`: the action itself when already there, a travel leg
 * when the trip plus the action fit in the hours left, otherwise null.
 */
function at(a: ActorState, place: PlaceId, hours: number, then: Action): Action | null {
  if (a.location === place) return a.hoursLeft >= hours ? then : null;
  const t = travelHours(TOWN, a.location, place, speedOf(a));
  return a.hoursLeft >= t + hours ? { type: 'travel', to: place } : null;
}

/**
 * Spend `cost` doing `then` at `place`, planned on cash + savings: the action itself when cash covers it,
 * otherwise a trip to the bank and a withdrawal of the shortfall. Needs funds of at least `need`
 * (cost plus the bot's cushion), and the hours for the bank leg, bank to place, and the action itself;
 * otherwise null (the rule falls through).
 */
function fund(a: ActorState, place: PlaceId, hours: number, need: number, cost: number, then: Action): Action | null {
  if (a.cash + a.savings < Math.max(need, cost)) return null;
  if (a.cash >= cost) return at(a, place, hours, then);
  const onward = travelHours(TOWN, 'bank', place, speedOf(a)) + hours;
  if (a.hoursLeft < legsTo(a, 'bank') + onward) return null;
  return at(a, 'bank', 0, { type: 'withdraw', amount: cost - a.cash });
}

function legsTo(a: ActorState, place: PlaceId): number {
  return a.location === place ? 0 : travelHours(TOWN, a.location, place, speedOf(a));
}

function jobRule(s: GameState, a: ActorState): Action | null {
  const track = a.botTrack as Track;
  const rank = careerRank(a);
  const outranks = (j: JobId) => j !== a.job && JOBS[j].rank > rank && jobEligibility(a, j, s.week).ok;
  const jobs = Object.values(JOBS);
  // Rank-1 jobs of other tracks are a fallback only when the track offers nothing eligible at all;
  // a failed interview this week must not push the bot onto the wrong ladder.
  const trackJobs = jobs.filter(j => j.track === track && outranks(j.id));
  const pool = trackJobs.length > 0 ? trackJobs : jobs.filter(j => j.rank === 1 && outranks(j.id));
  const pick = pool.filter(j => !a.appliedThisWeek.includes(j.id)).sort((x, y) => y.rank - x.rank || y.wage - x.wage)[0];
  if (pick) {
    const apply: Action = { type: 'applyJob', job: pick.id };
    if (ownsItem(a, 'pager')) return a.hoursLeft >= B.APPLY_HOURS ? apply : null;
    const place = legsTo(a, pick.place) <= legsTo(a, 'employment') ? pick.place : 'employment';
    return at(a, place, B.APPLY_HOURS, apply);
  }
  // The next rung of the track, blocked only by dress and/or a needed item: get them.
  const next = jobs.filter(j => j.track === track && j.rank > rank).sort((x, y) => x.rank - y.rank)[0];
  if (!next || a.appliedThisWeek.includes(next.id)) return null;
  const waived = a.headhunter !== null && a.headhunter.job === next.id && a.headhunter.expiresWeek >= s.week;
  const skillsOk = next.courses.every(c => a.completedCourses.includes(c)) && (waived || a.experience[next.track] >= next.experience);
  if (!skillsOk) return null;
  const needs: ItemId[] = [];
  if (next.needsItem && !ownsItem(a, next.needsItem)) needs.push(next.needsItem);
  if (dressLevel(a) < next.dress) {
    const clothes = Object.values(ITEMS)
      .filter(i => (i.dressLevel ?? 0) >= next.dress && !ownsItem(a, i.id))
      .sort((x, y) => x.price - y.price)[0];
    if (clothes) needs.push(clothes.id);
  }
  for (const id of needs) {
    const act = acquire(s, a, id, 0);
    if (act) return act;
  }
  return null;
}

/** Buy `id` at its shop; with short cash, first withdraw the shortfall if funds cover price + cushion (0 for job-unblocking buys). */
function acquire(s: GameState, a: ActorState, id: ItemId, cushion: number): Action | null {
  const price = itemPrice(s, id);
  if (ITEMS[id].usesSlot && slotsUsed(a) >= APARTMENTS[a.apartment].maxItems) return null;
  return fund(a, ITEMS[id].shop, 0, price + cushion, price, { type: 'buyItem', item: id });
}

function educationRule(s: GameState, a: ActorState, ctx: { steps: BotStep[] }, pending: boolean): Action | null {
  const track = a.botTrack as Track;
  if (!a.enrolled) {
    let course: CourseId | undefined = TRACK_COURSES[track].find(c => !a.completedCourses.includes(c));
    // Tuition beyond what the education and career goals need is money not made.
    const g = s.settings.goals;
    if (eduPoints(a) >= g.education && careerRank(a) >= g.career) return null;
    // Track chain exhausted (or blocked) but education still short: take the best-value open course off the track.
    if ((!course || canEnroll(a, course) !== null) && eduPoints(a) < g.education) {
      course = openCourses(a).filter(c => canEnroll(a, c) === null)
        .sort((x, y) => COURSES[y].points / COURSES[y].cost - COURSES[x].points / COURSES[x].cost || COURSES[x].cost - COURSES[y].cost)[0];
    }
    if (pending || a.loan > 0 || !course || canEnroll(a, course) !== null) return null;
    const cost = COURSES[course].cost;
    return fund(a, 'college', 0, cost + 100 + rentReserve(a), cost, { type: 'enroll', course });
  }
  if (ctx.steps.filter(st => st.action.type === 'attendClass').length >= 2) return null;
  const place = ownsItem(a, 'computer') ? homePlace(a) : 'college';
  return at(a, place, B.CLASS_SESSION_HOURS, { type: 'attendClass' });
}

/** One rent's worth of funds left untouched by discretionary spending, so rent never bounces. */
function rentReserve(a: ActorState): number {
  return APARTMENTS[a.apartment].rent;
}

/** Take the cash on hand (less a little for food) to the bank and pay the loan down. */
function repayRule(a: ActorState): Action | null {
  const amount = Math.min(a.loan, a.cash - B.DINER_MEAL_PRICE * 2);
  if (a.loan <= 0 || amount <= 0) return null;
  return at(a, 'bank', 0, { type: 'repay', amount });
}

function housingRule(a: ActorState, ctx: { steps: BotStep[] }): Action | null {
  if (a.loan > 0 || ctx.steps.some(st => st.action.type === 'moveApartment')) return null;
  const next: ApartmentId | undefined = APARTMENT_ORDER[APARTMENT_ORDER.indexOf(a.apartment) + 1];
  if (!next) return null;
  const rent = APARTMENTS[next].rent;
  return fund(a, 'rentals', B.MOVE_HOURS, rent * 3 + 500, rent, { type: 'moveApartment', apartment: next });
}

/**
 * Items that resell for much less than they cost pull net worth down when bought. The bot holds off
 * on those (loss of BIG_LOSS or more) until the wealth left after that loss is still within reach of the wealth goal.
 */
export const BIG_LOSS = 2000;
export const LUXURY_GOAL_SHARE = 0.75;
export function affordsLoss(s: GameState, a: ActorState, id: ItemId): boolean {
  const loss = itemPrice(s, id) - resaleValue(id);
  if (loss < BIG_LOSS) return true;
  return netWorth(a) - loss >= s.settings.goals.wealth * LUXURY_GOAL_SHARE;
}

function possessionRule(s: GameState, a: ActorState, style: BotStyle): Action | null {
  const wantsComputer = a.botTrack === 'tech' || a.enrolled !== null;
  const room = (id: ItemId) => !ITEMS[id].usesSlot || slotsUsed(a) < APARTMENTS[a.apartment].maxItems;
  const wanted = (id: ItemId) =>
    !ownsItem(a, id) && apartmentAllows(a.apartment, id) && (id !== 'computer' || wantsComputer) && room(id) && a.cash + a.savings >= itemPrice(s, id) + 300 + rentReserve(a) && affordsLoss(s, a, id);
  const sale = s.sale.itemId;
  const id = style.useSales && POSSESSION_PRIORITY.includes(sale) && wanted(sale)
    ? sale
    : POSSESSION_PRIORITY.find(wanted);
  return id && a.loan <= 0 ? acquire(s, a, id, 300 + rentReserve(a)) : null;
}

function nextProperty(a: ActorState): PropertyId | null {
  if (a.loan > 0 || !realEstateUnlocked(a)) return null;
  const cheapest = Object.values(PROPERTIES).filter(p => !a.properties.includes(p.id)).sort((x, y) => x.price - y.price)[0];
  return cheapest && a.cash + a.savings >= cheapest.price + 2000 ? cheapest.id : null;
}

function bankingRule(a: ActorState, ctx: { steps: BotStep[] }): Action | null {
  // Never deposit straight after a withdrawal: the withdrawn cash is for the purchase that follows.
  if (a.loan > 0 || a.cash <= 1000 || nextProperty(a) !== null || ctx.steps[ctx.steps.length - 1]?.action.type === 'withdraw') return null;
  return at(a, 'bank', 0, { type: 'deposit', amount: a.cash - 300 });
}

function realEstateRule(a: ActorState): Action | null {
  const id = nextProperty(a);
  if (!id) return null;
  const price = PROPERTIES[id].price;
  return fund(a, 'realty', 0, price + 2000, price, { type: 'buyProperty', property: id });
}

function happinessRule(s: GameState, a: ActorState, style: BotStyle): Action | null {
  if (a.happiness >= s.settings.goals.happiness || a.relaxedThisWeek.length > 0) return null;
  const kinds: RelaxKind[] = ['rest'];
  if (style.varyRelax) {
    if (ownsItem(a, 'tv')) kinds.push('tv');
    if (ownsItem(a, 'stereo')) kinds.push('music');
    if (ownsItem(a, 'tv') && ownsItem(a, 'vcr') && a.cash >= B.VIDEO_RENT_PRICE) kinds.push('video');
  }
  const placeOf = (k: RelaxKind): PlaceId => (k === 'video' ? 'video' : homePlace(a));
  const feasible = kinds.filter(k => a.hoursLeft >= legsTo(a, placeOf(k)) + B.RELAX_HOURS);
  feasible.sort((x, y) => a.relaxStreaks[x] - a.relaxStreaks[y] || B.RELAX_BASE[y] - B.RELAX_BASE[x]);
  const kind = feasible[0];
  return kind ? at(a, placeOf(kind), B.RELAX_HOURS, { type: 'relax', kind }) : null;
}

function workRule(a: ActorState): Action | null {
  if (!a.job) return null;
  const place = JOBS[a.job].place;
  if (a.location === place) return a.hoursLeft >= 1 ? { type: 'work', hours: Math.min(8, a.hoursLeft) } : null;
  return at(a, place, 1, { type: 'work', hours: 1 });
}

function foodRule(a: ActorState): Action | null {
  if (a.ateThisWeek || a.groceries > 0) return null;
  const fridgeCost = B.FRIDGE_CAPACITY_WEEKS * groceryPrice(a);
  if (ownsItem(a, 'fridge') && a.cash >= fridgeCost) {
    const buy = at(a, 'mart', 0, { type: 'buyGroceries', weeks: B.FRIDGE_CAPACITY_WEEKS });
    if (buy) return buy;
  }
  return a.cash >= B.DINER_MEAL_PRICE ? at(a, 'diner', B.MEAL_HOURS, { type: 'eatMeal' }) : null;
}

/** The next action the bot would take, or null when it is done for the week. */
export function planNextAction(s: GameState, actorId: ActorId, style: BotStyle, ctx: { steps: BotStep[] }): Action | null {
  const real = getActor(s, actorId);
  // Rules plan against a view whose hours stop at the efficiency cutoff, so no trip starts that
  // the bot would abandon on arrival. The chosen action is applied to the real state.
  const floor = Math.round(B.WEEK_HOURS * (1 - style.efficiency));
  if (real.hoursLeft <= floor) return null;
  const a: ActorState = { ...real, hoursLeft: real.hoursLeft - floor };
  if (!a.botTrack) return null;
  // While a property purchase is pending its cash is earmarked: housing, possessions and the
  // deposit sweep stand down so the bot goes straight to the realty.
  const pending = nextProperty(a) !== null;
  return foodRule(a)
    ?? jobRule(s, a)
    ?? repayRule(a)
    ?? educationRule(s, a, ctx, pending)
    ?? (pending ? null : housingRule(a, ctx))
    ?? (pending ? null : possessionRule(s, a, style))
    ?? (pending ? null : bankingRule(a, ctx))
    ?? realEstateRule(a)
    ?? happinessRule(s, a, style)
    ?? workRule(a);
}

/** Plays one week of actions for the actor. Does not call `endWeek`. */
export function runBotWeek(state: GameState, actorId: ActorId, style: BotStyle): { state: GameState; steps: BotStep[]; illegal: number } {
  let s = structuredClone(state);
  const rng = new Rng(s.rngState);
  const actor = getActor(s, actorId);
  if (!actor.botTrack) actor.botTrack = rng.pick<Track>(['business', 'tech']);
  const steps: BotStep[] = [];
  // A mistake is a slack week: the bot gives up on the week once half of it is gone.
  const weekStyle = rng.chance(style.mistakeRate) ? { ...style, efficiency: Math.min(style.efficiency, SLACK_EFFICIENCY) } : style;
  let illegal = 0;
  while (steps.length < MAX_ACTIONS) {
    const action = planNextAction(s, actorId, weekStyle, { steps });
    if (!action) break;
    const from = getActor(s, actorId).location;
    s.rngState = rng.state;
    const res = applyAction(s, actorId, action);
    if (!res.ok) { illegal++; break; }
    s = res.state;
    rng.state = s.rngState;
    steps.push({ action, messages: res.messages, ...(action.type === 'travel' ? { path: findPath(TOWN, from, action.to) } : {}) });
  }
  s.rngState = rng.state;
  return { state: s, steps, illegal };
}

/** The rival's week, with the style for this game's difficulty. A no-op without a rival or outside play. */
export function runRivalWeek(s: GameState): { state: GameState; steps: BotStep[] } {
  if (!s.rival || s.phase !== 'playing') return { state: s, steps: [] };
  const r = runBotWeek(s, 'rival', DIFFICULTY_STYLES[s.settings.difficulty]);
  return { state: r.state, steps: r.steps };
}
