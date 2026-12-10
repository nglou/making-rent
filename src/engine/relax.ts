import { registerHandlers } from './registry';
import { needCash, needHours, needPlace } from './guards';
import { homePlace, ownsItem } from './actor';
import type { ActorState, ItemId, RelaxKind } from './types';
import { B } from '../content/balance';
import { ITEMS } from '../content/items';

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** Happiness gained from one relax session, shrinking while the same kind is repeated week after week. */
export function relaxGain(a: ActorState, kind: RelaxKind): number {
  const base = B.RELAX_BASE[kind] + (kind === 'rest' && ownsItem(a, 'bed') ? B.BED_REST_BONUS : 0);
  return Math.round(base * Math.max(B.RELAX_MIN_MULT, 1 - B.RELAX_STREAK_STEP * a.relaxStreaks[kind]));
}

const needItem = (a: ActorState, id: ItemId): string | null =>
  ownsItem(a, id) ? null : `You need a ${ITEMS[id].name}`;

registerHandlers({
  relax(_s, a, action) {
    const kind = action.kind;
    let err: string | null;
    let price = 0;
    if (kind === 'video') {
      price = B.VIDEO_RENT_PRICE;
      err = needPlace(a, 'video') ?? needItem(a, 'tv') ?? needItem(a, 'vcr') ?? needHours(a, B.RELAX_HOURS) ?? needCash(a, price);
    } else {
      err = needPlace(a, homePlace(a))
        ?? (kind === 'tv' ? needItem(a, 'tv') : kind === 'music' ? needItem(a, 'stereo') : null)
        ?? needHours(a, B.RELAX_HOURS);
    }
    if (err) return err;
    const gain = relaxGain(a, kind);
    a.cash -= price;
    a.hoursLeft -= B.RELAX_HOURS;
    a.happiness = clamp(a.happiness + gain, 0, 100);
    if (!a.relaxedThisWeek.includes(kind)) a.relaxedThisWeek.push(kind);
    return [`You relaxed (+${gain} happiness)`];
  },
});
