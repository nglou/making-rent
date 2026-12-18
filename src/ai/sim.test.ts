import { describe, it, expect } from 'vitest';
import { PROXY_STYLE } from './bot';
import { simulateGame } from './sim';
import { GOAL_PRESETS } from '../content/presets';

describe('simulateGame goalWeeks', () => {
  it('records the week each goal was first met, none after the win', () => {
    const r = simulateGame({ seed: 1, goals: GOAL_PRESETS.short, style: PROXY_STYLE, maxWeeks: 300 });
    expect(r.weeksToGoals).not.toBeNull();
    for (const w of Object.values(r.goalWeeks)) {
      expect(w).not.toBeNull();
      expect(w!).toBeLessThanOrEqual(r.weeksToGoals!);
    }
  });
});
