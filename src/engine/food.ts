import { registerHandlers } from './registry';
import { needCash, needHours, needPlace } from './guards';
import { ownsItem } from './actor';
import type { ActorState } from './types';
import { B } from '../content/balance';

/** Price of one week of groceries. */
export function groceryPrice(a: ActorState): number {
  const discount = ownsItem(a, 'microwave') ? B.MICROWAVE_GROCERY_DISCOUNT : 0;
  return Math.round(B.GROCERY_WEEK_PRICE * (1 - discount));
}

registerHandlers({
  eatMeal(_s, a) {
    const err = needPlace(a, 'diner') ?? needHours(a, B.MEAL_HOURS) ?? needCash(a, B.DINER_MEAL_PRICE);
    if (err) return err;
    a.cash -= B.DINER_MEAL_PRICE;
    a.hoursLeft -= B.MEAL_HOURS;
    a.ateThisWeek = true;
    return [`You ate a meal at the diner ($${B.DINER_MEAL_PRICE})`];
  },

  buyGroceries(_s, a, action) {
    const w = action.weeks;
    if (!Number.isInteger(w) || w < 1) return 'Choose a whole number of weeks';
    const place = needPlace(a, 'mart');
    if (place) return place;
    const hasFridge = ownsItem(a, 'fridge');
    const cap = hasFridge ? B.FRIDGE_CAPACITY_WEEKS : 1;
    if (a.groceries + w > cap) {
      return hasFridge
        ? `Your fridge only holds ${cap} weeks of groceries`
        : 'Without a fridge you can only keep 1 week of groceries';
    }
    const cost = w * groceryPrice(a);
    const cash = needCash(a, cost);
    if (cash) return cash;
    a.cash -= cost;
    a.groceries += w;
    return [`Bought ${w} week${w === 1 ? '' : 's'} of groceries ($${cost})`];
  },
});
