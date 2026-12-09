import { registerHandlers } from './registry';
import { travelHours } from '../map/path';
import { TOWN } from '../map/townMap';
import { speedOf } from './actor';
import { PLACES } from '../content/places';

/** Prefix of the travel error when the trip costs more hours than are left. */
export const NOT_ENOUGH_HOURS = 'Not enough hours left this week';

registerHandlers({
  travel(_s, a, action) {
    if (action.to === a.location) return "You're already here";
    const h = travelHours(TOWN, a.location, action.to, speedOf(a));
    if (h > a.hoursLeft) return `${NOT_ENOUGH_HOURS} (need ${h})`;
    a.location = action.to;
    a.hoursLeft -= h;
    return [`Travelled to ${PLACES[action.to].name} (${h}h)`];
  },
});
