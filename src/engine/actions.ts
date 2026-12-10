import type { ActionResult, Action, ActorId } from './types';
import type { GameState } from './types';
import { Rng } from './rng';
import { getHandler } from './registry';
import { getActor } from './actor';

export { registerHandlers } from './registry';
export type { Handler } from './registry';
export { ok, needPlace, needHours, needCash } from './guards';

// Handler modules register themselves on import. Later tasks add their imports here.
import './travel';
import './career';
import './food';
import './education';
import './shopping';
import './housing';
import './relax';
import './bank';
import './realestate';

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
