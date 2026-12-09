import type { ActionResult, Action, ActorId, ActorState, PlaceId } from './types';
import type { GameState } from './types';
import { Rng } from './rng';
import { getHandler } from './registry';
import { getActor } from './actor';
import { PLACES } from '../content/places';

export { registerHandlers } from './registry';
export type { Handler } from './registry';

// Handler modules register themselves on import. Later tasks add their imports here.
import './travel';
import './career';
import './food';

export function ok(messages: string[]): string[] {
  return messages;
}

export function needPlace(a: ActorState, place: PlaceId): string | null {
  return a.location === place ? null : `You need to be at ${PLACES[place].name}`;
}

export function needHours(a: ActorState, h: number): string | null {
  return a.hoursLeft >= h ? null : `Not enough hours left this week (need ${h})`;
}

export function needCash(a: ActorState, n: number): string | null {
  return a.cash >= n ? null : `Not enough cash (need $${n})`;
}

export function applyAction(state: GameState, actorId: ActorId, action: Action): ActionResult {
  if (state.phase === 'won' || state.phase === 'lost') {
    return { ok: false, error: "The game is over — choose what's next" };
  }
  const handler = getHandler(action.type);
  if (!handler) return { ok: false, error: `Unknown action: ${action.type}` };
  const clone = structuredClone(state);
  const actor = getActor(clone, actorId);
  const rng = new Rng(clone.rngState);
  const res = handler(clone, actor, action as never, rng);
  if (typeof res === 'string') return { ok: false, error: res };
  clone.rngState = rng.state;
  return { ok: true, state: clone, messages: res };
}
