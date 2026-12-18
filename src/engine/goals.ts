import type { ActorState, Goals } from './types';
import { careerRank, eduPoints, resaleValue } from './actor';
import { PROPERTIES } from '../content/properties';

/** Cash + savings + property prices + item resale value - loan. */
export function netWorth(a: ActorState): number {
  let n = a.cash + a.savings - a.loan;
  for (const p of a.properties) n += PROPERTIES[p].price;
  for (const i of a.items) n += resaleValue(i.itemId);
  return n;
}

export function measureGoals(a: ActorState): Goals {
  return { wealth: netWorth(a), happiness: a.happiness, education: eduPoints(a), career: careerRank(a) };
}

export function meetsGoals(a: ActorState, g: Goals): boolean {
  const m = measureGoals(a);
  return m.wealth >= g.wealth && m.happiness >= g.happiness && m.education >= g.education && m.career >= g.career;
}

function ratio(measured: number, target: number): number {
  if (target <= 0) return 1;
  return Math.max(0, Math.min(1, measured / target));
}

export function goalProgress(a: ActorState, g: Goals): Goals {
  const m = measureGoals(a);
  return {
    wealth: ratio(m.wealth, g.wealth),
    happiness: ratio(m.happiness, g.happiness),
    education: ratio(m.education, g.education),
    career: ratio(m.career, g.career),
  };
}
