import { describe, it, expect } from 'vitest';
import { netWorth, measureGoals, meetsGoals, goalProgress } from './goals';
import { newTestGame } from './testkit';
import { addItem, eduPoints, careerRank, resaleValue } from './actor';
import { B } from '../content/balance';
import { ITEMS } from '../content/items';
import { PROPERTIES } from '../content/properties';
import type { Goals } from './types';

describe('netWorth', () => {
  it('sums cash, savings, properties and item pawn value, minus loan', () => {
    const a = newTestGame({ cash: 100, savings: 50, loan: 30, properties: ['duplex'] }).player;
    // starting clothes are an item too
    const base = a.items.reduce((n, i) => n + Math.round(ITEMS[i.itemId].price * B.PAWN_SELL_RATE), 0);
    addItem(a, 'tv');
    const expected = 100 + 50 - 30 + PROPERTIES.duplex.price + base + Math.round(ITEMS.tv.price * B.PAWN_SELL_RATE);
    expect(netWorth(a)).toBe(expected);
  });
});

describe('netWorth items', () => {
  it('net worth counts items at their resale value', () => {
    const item = Object.values(ITEMS).find(i => i.resale !== undefined && i.resale !== B.PAWN_SELL_RATE)!;
    const a = newTestGame({ cash: 0, items: [] }).player;
    addItem(a, item.id);
    expect(netWorth(a)).toBe(resaleValue(item.id));
    expect(netWorth(a)).toBe(Math.round(item.price * item.resale!));
  });
});

describe('goals', () => {
  const target: Goals = { wealth: 1000, happiness: 50, education: 10, career: 2 };

  it('measureGoals reads the four measures', () => {
    const a = newTestGame({ cash: 700, happiness: 61 }).player;
    const m = measureGoals(a);
    expect(m.wealth).toBe(netWorth(a));
    expect(m.happiness).toBe(61);
    expect(m.education).toBe(eduPoints(a));
    expect(m.career).toBe(careerRank(a));
  });

  it('meetsGoals only when all four are met', () => {
    const a = newTestGame({ cash: 5000, happiness: 80, completedCourses: ['ged'], job: 'line_cook' }).player;
    const g: Goals = { wealth: 1000, happiness: 50, education: eduPoints(a), career: careerRank(a) };
    expect(meetsGoals(a, g)).toBe(true);
    for (const k of Object.keys(g) as (keyof Goals)[]) {
      expect(meetsGoals(a, { ...g, [k]: g[k] + 1e9 })).toBe(false);
    }
  });

  it('goalProgress is clamped to 1 and a zero target counts as 1', () => {
    const a = newTestGame({ cash: 100000, happiness: 10 }).player;
    const p = goalProgress(a, { wealth: 1000, happiness: 50, education: 0, career: 0 });
    expect(p.wealth).toBe(1);
    expect(p.happiness).toBeCloseTo(10 / 50);
    expect(p.education).toBe(1);
    expect(p.career).toBe(1);
    expect(target.wealth).toBe(1000);
  });
});
