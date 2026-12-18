import { describe, it, expect } from 'vitest';
import { newTestGame, setPlayer, act, fail } from './testkit';
import { applyAction } from './actions';
import { endWeek } from './week';
import { addItem, slotsUsed } from './actor';
import { placeActions } from './placeActions';
import { APARTMENTS } from '../content/apartments';
import { B } from '../content/balance';
import type { ItemId, PlaceId } from './types';

const at = (place: PlaceId, patch = {}) => setPlayer(newTestGame(), { location: place, cash: 100000, ...patch });
const studio = APARTMENTS.studio;

describe('moveApartment', () => {
  it('charges rent and hours, sets the due week, clears missed rent', () => {
    const s0 = at('rentals', { rentMissed: 1 });
    const s = act(s0, { type: 'moveApartment', apartment: 'studio' });
    expect(s.player.apartment).toBe('studio');
    expect(s.player.cash).toBe(s0.player.cash - studio.rent);
    expect(s.player.hoursLeft).toBe(s0.player.hoursLeft - B.MOVE_HOURS);
    expect(s.player.rentDueWeek).toBe(s0.week + B.RENT_PERIOD_WEEKS - 1);
    expect(s.player.rentMissed).toBe(0);
  });

  it('blocks moving to a place too small for an owned item', () => {
    const s0 = at('rentals', { apartment: 'penthouse' });
    addItem(s0.player, 'hot_tub');
    expect(fail(s0, { type: 'moveApartment', apartment: 'studio' })).toBe('Your Hot Tub needs a Flat or better');
    expect(act(s0, { type: 'moveApartment', apartment: 'flat' }).player.apartment).toBe('flat');
  });

  it('rejects moving to the current apartment', () => {
    const s0 = at('rentals');
    expect(fail(s0, { type: 'moveApartment', apartment: s0.player.apartment })).toBeTruthy();
  });

  it('rejects away from rentals', () => {
    expect(fail(at('diner'), { type: 'moveApartment', apartment: 'studio' })).toMatch(/Sunrise Rentals/);
  });

  it('rejects when short of cash', () => {
    const r = applyAction(at('rentals', { cash: studio.rent - 1 }), 'player', { type: 'moveApartment', apartment: 'studio' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/cash/i);
  });

  it('rejects when there is too much stuff for the target', () => {
    const p = newTestGame().player;
    const item: ItemId = 'lamp';
    while (slotsUsed(p) <= APARTMENTS.room.maxItems) addItem(p, item);
    const s0 = setPlayer(newTestGame(), { location: 'rentals', cash: 100000, apartment: 'studio', items: p.items, nextItemUid: p.nextItemUid });
    expect(fail(s0, { type: 'moveApartment', apartment: 'room' })).toBe('Too much stuff for that place');
  });
});

describe('payRentEarly', () => {
  const rent = APARTMENTS[newTestGame().player.apartment].rent;

  it('pays and advances the due week without hours', () => {
    const s0 = at('rentals');
    const s = act(s0, { type: 'payRentEarly' });
    expect(s.player.cash).toBe(s0.player.cash - rent);
    expect(s.player.rentDueWeek).toBe(s0.player.rentDueWeek + B.RENT_PERIOD_WEEKS);
    expect(s.player.hoursLeft).toBe(s0.player.hoursLeft);
  });

  it('is rejected when short of cash', () => {
    const r = applyAction(at('rentals', { cash: rent - 1 }), 'player', { type: 'payRentEarly' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/cash/i);
  });

  it('is rejected away from rentals', () => {
    expect(fail(at('diner'), { type: 'payRentEarly' })).toMatch(/Sunrise Rentals/);
  });

  it('clears an overdue rentMissed', () => {
    const s = act(at('rentals', { rentMissed: 1 }), { type: 'payRentEarly' });
    expect(s.player.rentMissed).toBe(0);
  });

  it('means the old due week does not charge rent again', () => {
    const s0 = at('rentals');
    const s1 = act(s0, { type: 'payRentEarly' });
    const due = s0.player.rentDueWeek;
    const s2 = setPlayer({ ...s1, week: due }, { cash: 100000 });
    const { state } = endWeek(s2);
    // rent not collected: only other costs apply, and the due week is unchanged
    expect(state.player.rentDueWeek).toBe(s1.player.rentDueWeek);
  });

  it('is offered in the rentals menu', () => {
    const opts = placeActions(at('rentals'), 'player', 'rentals');
    const o = opts.find((x) => x.label === 'Pay rent early')!;
    expect(o.enabled).toBe(true);
    expect(o.cost).toBe(rent);
    expect(o.hours).toBe(0);
  });
});
