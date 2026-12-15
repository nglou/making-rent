import { describe, it, expect } from 'vitest';
import { DIFFICULTY_STYLES, PROXY_STYLE } from './bot';
import type { BotStyle } from './bot';
import { simulateGame } from './sim';
import { GOAL_PRESETS } from '../content/presets';

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const MAX_WEEKS = 300;

/** Sorted weeks-to-goals on Normal goals; an unfinished seed counts as MAX_WEEKS + 1. */
function weeksFor(style: BotStyle): number[] {
  return SEEDS
    .map(seed => simulateGame({ seed, goals: GOAL_PRESETS.normal, style, maxWeeks: MAX_WEEKS }).weeksToGoals ?? MAX_WEEKS + 1)
    .sort((a, b) => a - b);
}
const median = (w: number[]) => (w[w.length / 2 - 1]! + w[w.length / 2]!) / 2;

describe('pacing (Normal goals, seeds 1..8)', () => {
  const proxy = weeksFor(PROXY_STYLE);
  const normal = weeksFor(DIFFICULTY_STYLES.normal);
  const easy = weeksFor(DIFFICULTY_STYLES.easy);

  it('orders the pace: PROXY < normal rival < easy rival', () => {
    expect(median(proxy)).toBeLessThan(median(normal));
    expect(median(normal)).toBeLessThan(median(easy));
  });

  it('lets PROXY finish every seed within 150 weeks', () => {
    expect(Math.max(...proxy)).toBeLessThanOrEqual(150);
  });
}, 60_000);
