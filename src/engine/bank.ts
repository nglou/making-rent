import { registerHandlers } from './registry';
import { needPlace } from './guards';
import { wageOf } from './career';
import { B } from '../content/balance';
import type { ActorState } from './types';

/** Most the bank will have lent to this actor at once. */
export function loanLimit(a: ActorState): number {
  return a.job ? Math.round(wageOf(a) * B.FULL_TIME_HOURS * B.LOAN_MAX_WAGE_WEEKS) : B.LOAN_MAX_NO_JOB;
}

const badAmount = (n: number) => (Number.isInteger(n) && n >= 1 ? null : 'Enter a whole amount of at least $1');

registerHandlers({
  deposit(_s, a, { amount }) {
    const err = needPlace(a, 'bank') ?? badAmount(amount);
    if (err) return err;
    if (amount > a.cash) return `You only have $${a.cash} in cash`;
    a.cash -= amount;
    a.savings += amount;
    return [`Deposited $${amount}`];
  },

  withdraw(_s, a, { amount }) {
    const err = needPlace(a, 'bank') ?? badAmount(amount);
    if (err) return err;
    if (amount > a.savings) return `You only have $${a.savings} in savings`;
    a.savings -= amount;
    a.cash += amount;
    return [`Withdrew $${amount}`];
  },

  borrow(_s, a, { amount }) {
    const err = needPlace(a, 'bank') ?? badAmount(amount);
    if (err) return err;
    const limit = loanLimit(a);
    if (a.loan + amount > limit) return `Loan limit is $${limit} (you owe $${a.loan})`;
    a.loan += amount;
    a.cash += amount;
    return [`Borrowed $${amount}`];
  },

  repay(_s, a, { amount }) {
    const err = needPlace(a, 'bank') ?? badAmount(amount);
    if (err) return err;
    if (amount > a.loan) return `You only owe $${a.loan}`;
    if (amount > a.cash) return `Not enough cash (need $${amount})`;
    a.loan -= amount;
    a.cash -= amount;
    return [`Repaid $${amount}`];
  },
});
