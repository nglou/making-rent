import { registerHandlers } from './registry';
import { needPlace } from './guards';
import { netWorth } from './goals';
import { B } from '../content/balance';
import { PROPERTIES } from '../content/properties';
import type { ActorState } from './types';

export const fmtMoney = (n: number) => `$${n.toLocaleString('en-US')}`;

export function realEstateUnlocked(a: ActorState): boolean {
  return a.properties.length > 0 || netWorth(a) >= B.REAL_ESTATE_UNLOCK_NET_WORTH;
}

export const propertySaleValue = (price: number) => Math.round(price * B.PROPERTY_SELL_RATE);

registerHandlers({
  buyProperty(_s, a, { property }) {
    const p = PROPERTIES[property];
    const err = needPlace(a, 'realty');
    if (err) return err;
    if (a.properties.includes(property)) return 'You already own that';
    if (!realEstateUnlocked(a)) return `Metro Realty opens to buyers with ${fmtMoney(B.REAL_ESTATE_UNLOCK_NET_WORTH)} net worth`;
    if (a.cash + a.savings < p.price) return `Not enough money (need ${fmtMoney(p.price)})`;
    // Cash first, then savings. Never a loan, so no charge().
    const fromCash = Math.min(a.cash, p.price);
    a.cash -= fromCash;
    a.savings -= p.price - fromCash;
    a.properties.push(property);
    return [`You bought the ${p.name} for ${fmtMoney(p.price)}`];
  },

  sellProperty(_s, a, { property }) {
    const p = PROPERTIES[property];
    const err = needPlace(a, 'realty');
    if (err) return err;
    if (!a.properties.includes(property)) return "You don't own that";
    const value = propertySaleValue(p.price);
    a.properties = a.properties.filter((x) => x !== property);
    a.vacantThisWeek = a.vacantThisWeek.filter((x) => x !== property);
    a.cash += value;
    return [`You sold the ${p.name} for ${fmtMoney(value)}`];
  },
});
