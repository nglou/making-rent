import type { Goals } from '../engine/types';
import { createNewGame } from '../engine/state';
import { endWeek } from '../engine/week';
import { measureGoals } from '../engine/goals';
import { runBotWeek } from './bot';
import type { BotStyle } from './bot';

/** Headless run: the bot plays as the player (no rival) until it meets the goals or runs out of weeks. */
export function simulateGame(opts: { seed: number; goals: Goals; style: BotStyle; maxWeeks: number }):
  { weeksToGoals: number | null; final: Goals; illegalActions: number } {
  let s = createNewGame({ playerName: 'Bot', goals: opts.goals, difficulty: 'normal', seed: opts.seed, withRival: false });
  let illegalActions = 0;
  let weeksToGoals: number | null = null;
  for (let w = 1; w <= opts.maxWeeks; w++) {
    const r = runBotWeek(s, 'player', opts.style);
    illegalActions += r.illegal;
    s = endWeek(r.state).state;
    if (s.phase === 'won') { weeksToGoals = w; break; }
  }
  return { weeksToGoals, final: measureGoals(s.player), illegalActions };
}
