import { describe, it, expect } from 'vitest';
import { newTestGame, setPlayer, act, fail } from './testkit';
import { applyAction } from './actions';
import { itemPrice, pawnValue } from './shopping';
import { addItem, getActor, ownsItem, slotsUsed } from './actor';
import { placeActions } from './placeActions';
import { travelHours } from '../map/path';
import { TOWN } from '../map/townMap';
import { ITEMS } from '../content/items';
import { APARTMENTS, APARTMENT_TIER } from '../content/apartments';
import { PLACES } from '../content/places';
import { B } from '../content/balance';
import type { GameState, PlaceId } from './types';

const at = (place: PlaceId, patch = {}) => setPlayer(newTestGame(), { location: place, cash: 100000, ...patch });
const withSale = (s: GameState, itemId: keyof typeof ITEMS, pct: number): GameState => {
  const c = structuredClone(s);
  c.sale = { itemId, pct };
  return c;
};

describe('minimum apartment', () => {
  const gated = Object.values(ITEMS).find(i => i.minApartment)!;
  it("refuses an item above the actor's apartment with \"Needs a Flat or better\"", () => {
    const min = gated.minApartment!;
    const studio = at(gated.shop, { apartment: 'studio' });
    expect(fail(studio, { type: 'buyItem', item: gated.id })).toBe(`Needs a ${APARTMENT_TIER[min]} or better`);
    const ok = act(at(gated.shop, { apartment: min }), { type: 'buyItem', item: gated.id });
    expect(ownsItem(ok.player, gated.id)).toBe(true);
  });
});

describe('buyItem', () => {
  it('charges itemPrice and raises happiness by comfort', () => {
    const s0 = at('computers', { happiness: 10 });
    const s = act(s0, { type: 'buyItem', item: 'tv' });
    expect(s.player.cash).toBe(s0.player.cash - itemPrice(s0, 'tv'));
    expect(ownsItem(s.player, 'tv')).toBe(true);
    expect(s.player.happiness).toBe(10 + ITEMS.tv.comfort);
  });

  it('applies the weekly sale', () => {
    const s0 = withSale(at('computers'), 'tv', 0.25);
    expect(itemPrice(s0, 'tv')).toBe(Math.round(ITEMS.tv.price * 0.75));
    expect(itemPrice(s0, 'vcr')).toBe(ITEMS.vcr.price);
    const s = act(s0, { type: 'buyItem', item: 'tv' });
    expect(s.player.cash).toBe(s0.player.cash - Math.round(ITEMS.tv.price * 0.75));
  });

  it('rejects for lack of cash and returns no state', () => {
    const base = at('computers');
    const price = itemPrice(base, 'tv');
    const s0 = setPlayer(base, { cash: price - 1 });
    const r = applyAction(s0, 'player', { type: 'buyItem', item: 'tv' });
    expect(r.ok).toBe(false);
    expect('state' in r).toBe(false);
    expect(fail(s0, { type: 'buyItem', item: 'tv' })).toMatch(/cash/i);
  });

  it('succeeds at exactly the price, leaving cash at 0', () => {
    const base = at('computers');
    const s = act(setPlayer(base, { cash: itemPrice(base, 'tv') }), { type: 'buyItem', item: 'tv' });
    expect(s.player.cash).toBe(0);
    expect(ownsItem(s.player, 'tv')).toBe(true);
  });

  it('rejects at the wrong shop', () => {
    expect(fail(at('furniture'), { type: 'buyItem', item: 'tv' })).toMatch(/need to be at/i);
  });

  it('rejects when the apartment is full', () => {
    let s = at('computers');
    for (let i = 0; i < APARTMENTS[s.player.apartment].maxItems; i++) addItem(s.player, 'lamp');
    // fill with distinct slot items regardless of count
    s = structuredClone(s);
    while (slotsUsed(s.player) < APARTMENTS[s.player.apartment].maxItems) addItem(s.player, 'rug');
    expect(fail(s, { type: 'buyItem', item: 'tv' })).toMatch(/room/i);
  });

  it('does not use a slot for non-slot items', () => {
    let s = at('computers');
    while (slotsUsed(s.player) < APARTMENTS[s.player.apartment].maxItems) addItem(s.player, 'rug');
    expect(ownsItem(act(s, { type: 'buyItem', item: 'pager' }).player, 'pager')).toBe(true);
  });

  it('rejects a duplicate', () => {
    const s = act(at('computers'), { type: 'buyItem', item: 'tv' });
    expect(fail(s, { type: 'buyItem', item: 'tv' })).toMatch(/already own/i);
  });
});

describe('pawn', () => {
  const stocked = (): GameState => {
    const s = at('pawn');
    s.player.pawnStock = [{ itemId: 'tv', price: 123 }, { itemId: 'vcr', price: 77 }];
    return s;
  };

  it('buys at the listed price and removes the offer', () => {
    const s0 = stocked();
    const s = act(s0, { type: 'buyPawnItem', index: 1 });
    expect(s.player.cash).toBe(s0.player.cash - 77);
    expect(ownsItem(s.player, 'vcr')).toBe(true);
    expect(s.player.pawnStock).toEqual([{ itemId: 'tv', price: 123 }]);
  });

  it('rejects bad index, short cash, duplicates, wrong place', () => {
    expect(fail(stocked(), { type: 'buyPawnItem', index: 9 })).toBeTruthy();
    const poor = setPlayer(stocked(), { cash: 10 });
    expect(applyAction(poor, 'player', { type: 'buyPawnItem', index: 0 }).ok).toBe(false);
    const dup = act(stocked(), { type: 'buyPawnItem', index: 0 });
    dup.player.pawnStock.push({ itemId: 'tv', price: 50 });
    expect(fail(dup, { type: 'buyPawnItem', index: 1 })).toMatch(/already own/i);
    expect(fail(setPlayer(stocked(), { location: 'mart' }), { type: 'buyPawnItem', index: 0 })).toMatch(/need to be at/i);
  });

  it('rejects a pawn buy with a full apartment', () => {
    const s = stocked();
    while (slotsUsed(s.player) < APARTMENTS[s.player.apartment].maxItems) addItem(s.player, 'rug');
    expect(fail(s, { type: 'buyPawnItem', index: 0 })).toMatch(/room/i);
  });

  it('sells for the pawn rate', () => {
    const s0 = stocked();
    const inst = addItem(s0.player, 'tv');
    const s = act(s0, { type: 'sellItem', uid: inst.uid });
    expect(pawnValue('tv')).toBe(Math.round(ITEMS.tv.price * B.PAWN_SELL_RATE));
    expect(s.player.cash).toBe(s0.player.cash + pawnValue('tv'));
    expect(ownsItem(s.player, 'tv')).toBe(false);
  });

  it('rejects selling an unknown uid', () => {
    expect(fail(stocked(), { type: 'sellItem', uid: 999 })).toBeTruthy();
  });
});

describe('vehicles', () => {
  it('a bicycle shortens a long walk', () => {
    const places = Object.keys(PLACES) as PlaceId[];
    let best = { from: places[0], to: places[1], foot: 0 };
    for (const from of places) for (const to of places) {
      if (from === to) continue;
      const foot = travelHours(TOWN, from, to, 1);
      if (foot > best.foot) best = { from, to, foot };
    }
    const s0 = setPlayer(newTestGame(), { location: best.from, hoursLeft: 100 });
    const walk = 100 - act(s0, { type: 'travel', to: best.to }).player.hoursLeft;
    const withBike = structuredClone(s0);
    addItem(withBike.player, 'bicycle');
    const ride = 100 - act(withBike, { type: 'travel', to: best.to }).player.hoursLeft;
    expect(walk).toBe(best.foot);
    expect(ride).toBe(travelHours(TOWN, best.from, best.to, ITEMS.bicycle.speed!));
    expect(ride).toBeLessThan(walk);
  });
});

describe('shop menus', () => {
  it.each(['furniture', 'computers', 'wheels', 'mart'] as PlaceId[])('%s lists every item it sells', (place) => {
    const opts = placeActions(at(place), 'player', place);
    for (const it of Object.values(ITEMS).filter((i) => i.shop === place)) {
      expect(opts.some((o) => o.action.type === 'buyItem' && o.action.item === it.id)).toBe(true);
    }
  });

  it('the mart still sells groceries', () => {
    expect(placeActions(at('mart'), 'player', 'mart').some((o) => o.action.type === 'buyGroceries')).toBe(true);
  });

  it('the pawn shop lists offers and owned items to sell', () => {
    const s = at('pawn');
    const inst = addItem(s.player, 'lamp');
    const opts = placeActions(s, 'player', 'pawn');
    expect(opts.filter((o) => o.action.type === 'buyPawnItem')).toHaveLength(s.player.pawnStock.length);
    const sell = opts.find((o) => o.action.type === 'sellItem' && o.action.uid === inst.uid)!;
    expect(sell.cost).toBe(-pawnValue('lamp'));
    expect(getActor(s, 'player').pawnStock.length).toBeGreaterThan(0);
  });
});
