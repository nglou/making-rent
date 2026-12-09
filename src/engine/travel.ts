import { registerHandlers } from './registry';
import { travelHours } from '../map/path';
import { TOWN } from '../map/townMap';
import { speedOf } from './actor';
import { PLACES } from '../content/places';

registerHandlers({
  travel(_s, a, action) {
    if (action.to === a.location) return "You're already here";
    const h = travelHours(TOWN, a.location, action.to, speedOf(a));
    if (h > a.hoursLeft) return `Not enough hours left this week (need ${h})`;
    a.location = action.to;
    a.hoursLeft -= h;
    return [`Travelled to ${PLACES[action.to].name} (${h}h)`];
  },
});
