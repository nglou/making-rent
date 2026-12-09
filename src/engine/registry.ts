import type { Action, ActorState, GameState } from './types';
import type { Rng } from './rng';

type ActionType = Action['type'];

/** Returns messages on success, or an error string (before mutating anything) on rejection. */
export type Handler<K extends ActionType = ActionType> = (
  s: GameState,
  a: ActorState,
  action: Extract<Action, { type: K }>,
  rng: Rng,
) => string[] | string;

export type HandlerMap = { [K in ActionType]?: Handler<K> };

// Heterogeneous store: each entry is only ever called with its own action type (see actions.ts).
const handlers = new Map<ActionType, Handler>();

/** Handler modules call this at module top level. */
export function registerHandlers(map: HandlerMap): void {
  for (const [type, h] of Object.entries(map) as [ActionType, Handler][]) handlers.set(type, h);
}

export function getHandler(type: ActionType): Handler | undefined {
  return handlers.get(type);
}
