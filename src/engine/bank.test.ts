import { describe, it, expect } from 'vitest';
import { newTestGame, setPlayer, act, fail } from './testkit';
import { applyAction } from './actions';
import { loanLimit } from './bank';
import { wageOf } from './career';
import { placeActions } from './placeActions';
import { B } from '../content/balance';
import type { PlaceId } from './types';

const at = (patch = {}, place: PlaceId = 'bank') => setPlayer(newTestGame(), { location: place, cash: 1000, savings: 0, loan: 0, ...patch });

describe('deposit / withdraw', () => {
  it('moves money between cash and savings, costing no hours', () => {
    const s0 = at({ savings: 200 });
    const d = act(s0, { type: 'deposit', amount: 300 });
    expect(d.player.cash).toBe(700);
    expect(d.player.savings).toBe(500);
    expect(d.player.hoursLeft).toBe(s0.player.hoursLeft);
    const w = act(d, { type: 'withdraw', amount: 500 });
    expect(w.player.cash).toBe(1200);
    expect(w.player.savings).toBe(0);
  });

  it('rejects over-amounts, bad amounts and the wrong place', () => {
    const s0 = at({ savings: 50 });
    expect(fail(s0, { type: 'deposit', amount: 1001 })).toBeTruthy();
    expect(fail(s0, { type: 'withdraw', amount: 51 })).toBeTruthy();
    for (const amount of [0, -5, 1.5, NaN]) {
      expect(fail(s0, { type: 'deposit', amount })).toBeTruthy();
      expect(fail(s0, { type: 'withdraw', amount })).toBeTruthy();
    }
    expect(fail(at({}, 'diner'), { type: 'deposit', amount: 10 })).toMatch(/need to be at/i);
  });
});

describe('borrow / repay', () => {
  it('without a job the limit is LOAN_MAX_NO_JOB', () => {
    const s0 = at({ job: null });
    expect(loanLimit(s0.player)).toBe(B.LOAN_MAX_NO_JOB);
    const s = act(s0, { type: 'borrow', amount: B.LOAN_MAX_NO_JOB });
    expect(s.player.loan).toBe(B.LOAN_MAX_NO_JOB);
    expect(s.player.cash).toBe(1000 + B.LOAN_MAX_NO_JOB);
    expect(fail(s, { type: 'borrow', amount: 1 })).toMatch(/limit/i);
  });

  it('with a job the limit scales with wage', () => {
    const s0 = at({ job: 'stock_clerk' });
    const lim = Math.round(wageOf(s0.player) * B.FULL_TIME_HOURS * B.LOAN_MAX_WAGE_WEEKS);
    expect(loanLimit(s0.player)).toBe(lim);
    expect(act(s0, { type: 'borrow', amount: lim }).player.loan).toBe(lim);
    expect(fail(s0, { type: 'borrow', amount: lim + 1 })).toBeTruthy();
  });

  it('rejects bad borrow amounts', () => {
    for (const amount of [0, -1, 2.5]) expect(fail(at(), { type: 'borrow', amount })).toBeTruthy();
  });

  it('repay is capped by loan and cash', () => {
    const s0 = at({ loan: 400, cash: 300 });
    const s = act(s0, { type: 'repay', amount: 300 });
    expect(s.player.loan).toBe(100);
    expect(s.player.cash).toBe(0);
    expect(fail(s0, { type: 'repay', amount: 301 })).toBeTruthy();
    expect(fail(at({ loan: 50, cash: 500 }), { type: 'repay', amount: 51 })).toBeTruthy();
    expect(fail(s0, { type: 'repay', amount: 0 })).toBeTruthy();
  });
});

describe('bank menu', () => {
  it('"all" entries use current state and disable at zero', () => {
    const s = at({ cash: 250, savings: 0, loan: 80 });
    const opts = placeActions(s, 'player', 'bank');
    const find = (label: string) => opts.find((o) => o.label === label)!;
    expect(find('Deposit all').action).toEqual({ type: 'deposit', amount: 250 });
    expect(find('Repay all').action).toEqual({ type: 'repay', amount: 80 });
    expect(find('Withdraw all').enabled).toBe(false);
    expect(find('Deposit all').enabled).toBe(true);
    expect(applyAction(s, 'player', find('Repay all').action).ok).toBe(true);
  });
});
