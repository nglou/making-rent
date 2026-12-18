import { registerHandlers } from './registry';
import { needCash, needHours, needPlace } from './guards';
import { apartmentAllows, slotsUsed } from './actor';
import { B } from '../content/balance';
import { APARTMENTS, APARTMENT_TIER } from '../content/apartments';
import { ITEMS } from '../content/items';

registerHandlers({
  moveApartment(s, a, action) {
    const target = APARTMENTS[action.apartment];
    const err = needPlace(a, 'rentals');
    if (err) return err;
    if (a.apartment === target.id) return 'You already live there';
    const blocker = a.items.find(i => !apartmentAllows(target.id, i.itemId));
    if (blocker) {
      const item = ITEMS[blocker.itemId];
      return `Your ${item.name} needs a ${APARTMENT_TIER[item.minApartment!]} or better`;
    }
    if (slotsUsed(a) > target.maxItems) return 'Too much stuff for that place';
    const err2 = needHours(a, B.MOVE_HOURS) ?? needCash(a, target.rent);
    if (err2) return err2;
    a.cash -= target.rent;
    a.hoursLeft -= B.MOVE_HOURS;
    a.apartment = target.id;
    a.rentDueWeek = s.week + B.RENT_PERIOD_WEEKS - 1;
    a.rentMissed = 0;
    return [`You moved to ${target.name} (rent $${target.rent})`];
  },

  payRentEarly(_s, a) {
    const err = needPlace(a, 'rentals');
    if (err) return err;
    const rent = APARTMENTS[a.apartment].rent;
    const err2 = needCash(a, rent);
    if (err2) return err2;
    a.cash -= rent;
    a.rentDueWeek += B.RENT_PERIOD_WEEKS;
    a.rentMissed = 0;
    return [`Paid $${rent} rent. Next rent due in week ${a.rentDueWeek}.`];
  },
});
