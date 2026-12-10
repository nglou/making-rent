import type { ActorState, GameState } from './types';
import type { Rng } from './rng';
import { B } from '../content/balance';
import { APARTMENTS } from '../content/apartments';
import { ITEMS } from '../content/items';
import { EVENTS } from '../content/events';

/** With EVENT_CHANCE, one weighted pick among the events whose condition holds. Returns its message. */
export function rollEvent(s: GameState, a: ActorState, rng: Rng): string | null {
  if (!rng.chance(B.EVENT_CHANCE)) return null;
  const pool = EVENTS.filter((e) => !e.when || e.when(a, s));
  const total = pool.reduce((n, e) => n + e.weight, 0);
  if (total <= 0) return null;
  let roll = rng.next() * total;
  for (const e of pool) {
    roll -= e.weight;
    if (roll < 0) return e.apply(a, s, rng);
  }
  return pool[pool.length - 1].apply(a, s, rng);
}

/** With the apartment's theftChance, a burglar takes one random stealable item. */
export function rollTheft(_s: GameState, a: ActorState, rng: Rng): string | null {
  if (!rng.chance(APARTMENTS[a.apartment].theftChance)) return null;
  const loot = a.items.filter((i) => ITEMS[i.itemId].stealable);
  if (loot.length === 0) return null;
  const taken = rng.pick(loot);
  a.items = a.items.filter((i) => i.uid !== taken.uid);
  a.happiness = Math.max(0, Math.min(100, a.happiness - B.THEFT_HAPPINESS_PENALTY));
  return `Burglars hit your place and took your ${ITEMS[taken.itemId].name}`;
}
