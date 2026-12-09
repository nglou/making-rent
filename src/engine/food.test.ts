import { describe, it, expect } from 'vitest';
import { newTestGame, act, fail } from './testkit';
import { groceryPrice } from './career';
import { addItem } from './actor';
import { B } from '../content/balance';

describe('eatMeal', () => {
  it('at diner sets ateThisWeek, costs the meal price and 1 hour', () => {
    const s0 = newTestGame({ location: 'diner' });
    const s = act(s0, { type: 'eatMeal' });
    expect(s.player.ateThisWeek).toBe(true);
    expect(s.player.cash).toBe(s0.player.cash - B.DINER_MEAL_PRICE);
    expect(s.player.hoursLeft).toBe(s0.player.hoursLeft - 1);
  });

  it('rejected elsewhere', () => {
    fail(newTestGame({ location: 'bank' }), { type: 'eatMeal' });
  });

  it('rejected without enough cash, and cash is unchanged (no loan)', () => {
    const cash = B.DINER_MEAL_PRICE - 1;
    const s = newTestGame({ location: 'diner', cash, savings: 1000 });
    fail(s, { type: 'eatMeal' });
    expect(s.player.cash).toBe(cash);
    expect(s.player.loan).toBe(0);
  });

  it('rejected with no hours left', () => {
    fail(newTestGame({ location: 'diner', hoursLeft: 0 }), { type: 'eatMeal' });
  });
});

describe('buyGroceries', () => {
  it('1 week ok without fridge; 2 rejected without fridge', () => {
    const s = newTestGame({ location: 'mart', cash: 1000 });
    const s1 = act(s, { type: 'buyGroceries', weeks: 1 });
    expect(s1.player.groceries).toBe(1);
    expect(s1.player.cash).toBe(1000 - groceryPrice(s.player));
    expect(s1.player.hoursLeft).toBe(s.player.hoursLeft);
    fail(s, { type: 'buyGroceries', weeks: 2 });
    fail(s1, { type: 'buyGroceries', weeks: 1 });
  });

  it('fridge allows up to FRIDGE_CAPACITY_WEEKS; one more is rejected', () => {
    const s0 = newTestGame({ location: 'mart', cash: 1000 });
    addItem(s0.player, 'fridge');
    const cap = B.FRIDGE_CAPACITY_WEEKS;
    const s = act(s0, { type: 'buyGroceries', weeks: cap });
    expect(s.player.groceries).toBe(cap);
    fail(s0, { type: 'buyGroceries', weeks: cap + 1 });
    fail(s, { type: 'buyGroceries', weeks: 1 });
  });

  it('rejected for weeks < 1, non-integer weeks, elsewhere, or without enough cash', () => {
    const s = newTestGame({ location: 'mart', cash: 1000 });
    fail(s, { type: 'buyGroceries', weeks: 0 });
    fail(s, { type: 'buyGroceries', weeks: 0.5 });
    fail(newTestGame({ location: 'bank', cash: 1000 }), { type: 'buyGroceries', weeks: 1 });
    const poor = newTestGame({ location: 'mart', cash: B.GROCERY_WEEK_PRICE - 1, savings: 500 });
    fail(poor, { type: 'buyGroceries', weeks: 1 });
    expect(poor.player.loan).toBe(0);
  });

  it('microwave makes groceries cheaper', () => {
    const s = newTestGame();
    expect(groceryPrice(s.player)).toBe(B.GROCERY_WEEK_PRICE);
    addItem(s.player, 'microwave');
    const cheaper = Math.round(B.GROCERY_WEEK_PRICE * (1 - B.MICROWAVE_GROCERY_DISCOUNT));
    expect(groceryPrice(s.player)).toBe(cheaper);
    expect(cheaper).toBeLessThan(B.GROCERY_WEEK_PRICE);
  });
});
