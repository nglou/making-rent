import type { ActorId, ActorState, GameState, ItemId, ItemInstance, PlaceId } from './types';
import { ITEMS } from '../content/items';
import { JOBS } from '../content/jobs';
import { COURSES } from '../content/courses';
import { APARTMENTS } from '../content/apartments';

export function ownsItem(a: ActorState, id: ItemId): boolean {
  return a.items.some(i => i.itemId === id);
}

export function countItem(a: ActorState, id: ItemId): number {
  return a.items.filter(i => i.itemId === id).length;
}

/** Highest dress level among clothing that has not worn out. */
export function dressLevel(a: ActorState): 0 | 1 | 2 | 3 {
  let best = 0;
  for (const i of a.items) {
    const lvl = ITEMS[i.itemId].dressLevel ?? 0;
    if (lvl > best && i.weeksLeft !== null && i.weeksLeft > 0) best = lvl;
  }
  return best as 0 | 1 | 2 | 3;
}

/** Fastest owned vehicle, or 1 on foot. */
export function speedOf(a: ActorState): number {
  let best = 1;
  for (const i of a.items) best = Math.max(best, ITEMS[i.itemId].speed ?? 1);
  return best;
}

export function homePlace(a: ActorState): PlaceId {
  return APARTMENTS[a.apartment].place;
}

/**
 * Mutates `a`: pays from cash, then savings, then adds the remainder to the loan.
 * Only call on a cloned state inside handlers.
 */
export function charge(a: ActorState, amount: number): void {
  let rest = Math.round(amount);
  const fromCash = Math.min(a.cash, rest);
  a.cash -= fromCash;
  rest -= fromCash;
  const fromSavings = Math.min(a.savings, rest);
  a.savings -= fromSavings;
  rest -= fromSavings;
  a.loan += rest;
}

export function careerRank(a: ActorState): number {
  return a.job ? JOBS[a.job].rank : 0;
}

export function eduPoints(a: ActorState): number {
  return a.completedCourses.reduce((sum, c) => sum + COURSES[c].points, 0);
}

export function slotsUsed(a: ActorState): number {
  return a.items.filter(i => ITEMS[i.itemId].usesSlot).length;
}

/**
 * Mutates `a`: appends a new item instance. Only call on a cloned state inside handlers.
 */
export function addItem(a: ActorState, id: ItemId): ItemInstance {
  const inst: ItemInstance = { uid: a.nextItemUid++, itemId: id, weeksLeft: ITEMS[id].wearWeeks ?? null };
  a.items.push(inst);
  return inst;
}

export function getActor(s: GameState, id: ActorId): ActorState {
  if (id === 'player') return s.player;
  if (!s.rival) throw new Error('no rival in this game');
  return s.rival;
}
