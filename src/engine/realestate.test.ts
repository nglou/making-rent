import { describe, it, expect } from 'vitest';
import { newTestGame, setPlayer, act, fail } from './testkit';
import { realEstateUnlocked, fmtMoney } from './realestate';
import { placeActions } from './placeActions';
import { applyAction } from './actions';
import { B } from '../content/balance';
import { PROPERTIES } from '../content/properties';

const duplex = PROPERTIES.duplex;
const threshold = `$${B.REAL_ESTATE_UNLOCK_NET_WORTH.toLocaleString('en-US')}`;
const rich = (patch = {}) => setPlayer(newTestGame(), { location: 'realty', cash: duplex.price, ...patch });

describe('realEstateUnlocked', () => {
  it('needs net worth at the threshold, or owning a property', () => {
    const p = newTestGame().player;
    expect(realEstateUnlocked({ ...p, cash: B.REAL_ESTATE_UNLOCK_NET_WORTH - 1, items: [] })).toBe(false);
    expect(realEstateUnlocked({ ...p, cash: B.REAL_ESTATE_UNLOCK_NET_WORTH, items: [] })).toBe(true);
    expect(realEstateUnlocked({ ...p, cash: 0, items: [], properties: ['duplex'] })).toBe(true);
  });
});

describe('buyProperty / sellProperty', () => {
  it('rejects below the net-worth unlock, mentioning the threshold', () => {
    const s = setPlayer(newTestGame(), { location: 'realty', cash: B.REAL_ESTATE_UNLOCK_NET_WORTH - 1, items: [] });
    expect(fail(s, { type: 'buyProperty', property: 'duplex' })).toContain(threshold);
  });

  it('buys with enough cash and unlock', () => {
    const s = act(rich(), { type: 'buyProperty', property: 'duplex' });
    expect(s.player.properties).toEqual(['duplex']);
    expect(s.player.cash).toBe(0);
  });

  it('rejects short cash, double buy, wrong place', () => {
    const unlocked = rich({ properties: ['garage_unit'], savings: 0, cash: duplex.price - 1 });
    expect(fail(unlocked, { type: 'buyProperty', property: 'duplex' })).toBeTruthy();
    const owned = rich({ properties: ['duplex'] });
    expect(fail(owned, { type: 'buyProperty', property: 'duplex' })).toBeTruthy();
    expect(fail(rich({ location: 'diner' }), { type: 'buyProperty', property: 'duplex' })).toBeTruthy();
  });

  it('pays from cash, then savings, never a loan', () => {
    const price = PROPERTIES.strip_mall.price;
    const s = act(rich({ cash: 50_000, savings: 100_000 }), { type: 'buyProperty', property: 'strip_mall' });
    expect(s.player.cash).toBe(0);
    expect(s.player.savings).toBe(150_000 - price);
    expect(s.player.loan).toBe(0);
    expect(s.player.properties).toEqual(['strip_mall']);
  });

  it('refuses when cash plus savings fall short', () => {
    const price = PROPERTIES.strip_mall.price;
    const s = rich({ cash: 50_000, savings: price - 50_000 - 1, location: 'realty', properties: ['duplex'] });
    expect(fail(s, { type: 'buyProperty', property: 'strip_mall' })).toBe(`Not enough money (need ${fmtMoney(price)})`);
    const after = applyAction(s, 'player', { type: 'buyProperty', property: 'strip_mall' });
    expect(after.ok).toBe(false);
    const p = s.player;
    expect({ cash: p.cash, savings: p.savings, loan: p.loan, properties: p.properties })
      .toEqual({ cash: 50_000, savings: price - 50_000 - 1, loan: 0, properties: ['duplex'] });
  });

  it('sells for the sell rate of the price', () => {
    const s0 = rich({ cash: 0, properties: ['duplex'], vacantThisWeek: ['duplex'] });
    const s = act(s0, { type: 'sellProperty', property: 'duplex' });
    expect(s.player.cash).toBe(Math.round(duplex.price * B.PROPERTY_SELL_RATE));
    expect(s.player.properties).toEqual([]);
    expect(s.player.vacantThisWeek).toEqual([]);
  });

  it('rejects selling what you do not own', () => {
    expect(fail(rich(), { type: 'sellProperty', property: 'duplex' })).toBeTruthy();
  });

  it('menu lists buy and sell for each property', () => {
    const opts = placeActions(rich(), 'player', 'realty');
    expect(opts.filter((o) => o.action.type === 'buyProperty')).toHaveLength(Object.keys(PROPERTIES).length);
    expect(opts.filter((o) => o.action.type === 'sellProperty')).toHaveLength(Object.keys(PROPERTIES).length);
  });
});
