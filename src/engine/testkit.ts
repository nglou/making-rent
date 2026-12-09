import type { Action, ActorId, ActorState, GameState, NewGameOptions } from './types';
import { createNewGame } from './state';
import { applyAction } from './actions';
import { GOAL_PRESETS } from '../content/presets';

export function newTestGame(patch: Partial<ActorState> = {}, opts: Partial<NewGameOptions> = {}): GameState {
  const s = createNewGame({
    playerName: 'Tester', goals: GOAL_PRESETS.normal, difficulty: 'normal', seed: 1, withRival: false, ...opts,
  });
  return setPlayer(s, patch);
}

export function setPlayer(s: GameState, patch: Partial<ActorState>): GameState {
  const c = structuredClone(s);
  Object.assign(c.player, patch);
  return c;
}

export function act(s: GameState, action: Action, actor: ActorId = 'player'): GameState {
  const r = applyAction(s, actor, action);
  if (!r.ok) throw new Error(`expected ok, got error: ${r.error}`);
  return r.state;
}

export function fail(s: GameState, action: Action, actor: ActorId = 'player'): string {
  const r = applyAction(s, actor, action);
  if (r.ok) throw new Error('expected failure, but action succeeded');
  return r.error;
}
