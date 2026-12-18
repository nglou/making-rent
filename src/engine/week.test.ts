import { describe, it, expect, vi } from 'vitest';
import { endWeek } from './week';
import { newTestGame, setPlayer } from './testkit';
import { addItem, homePlace, resaleValue, slotsUsed } from './actor';
import { B } from '../content/balance';
import { APARTMENTS } from '../content/apartments';
import { ITEMS } from '../content/items';
import { PROPERTIES } from '../content/properties';
import type { ActorState, GameState, Goals } from './types';

// These tests pin rent, wear and interest arithmetic, so random events and theft are off here (events.test.ts covers them).
vi.mock('./events', () => ({ rollEvent: () => null, rollTheft: () => null }));

const player = (s: GameState): ActorState => s.player;

/** Game with the player already fed, so that food does not interfere. */
function fed(patch: Partial<ActorState> = {}, opts = {}): GameState {
  return newTestGame({ ateThisWeek: true, ...patch }, opts);
}

describe('stepFood', () => {
  it('no meal + no groceries -> hungry; next week has fewer hours and happiness drops', () => {
    const s = newTestGame({ ateThisWeek: false, groceries: 0, happiness: 50 });
    const fedNext = endWeek(fed({ happiness: 50 })).state.player;
    const { state } = endWeek(s);
    expect(state.player.hungry).toBe(true);
    expect(state.player.hoursLeft).toBe(B.WEEK_HOURS - B.HUNGRY_HOURS_PENALTY);
    expect(state.player.happiness).toBe(fedNext.happiness - B.HUNGRY_HAPPINESS_PENALTY);
  });

  it('groceries are eaten automatically', () => {
    const s = newTestGame({ ateThisWeek: false, groceries: 2, items: [] });
    const p = endWeek(addFridge(s)).state.player;
    expect(p.hungry).toBe(false);
    expect(p.groceries).toBe(1);
    expect(p.hoursLeft).toBe(B.WEEK_HOURS);
  });

  it('groceries spoil without a fridge', () => {
    const s = newTestGame({ ateThisWeek: false, groceries: 1 });
    const p = endWeek(s).state.player;
    expect(p.hungry).toBe(false);
    expect(p.groceries).toBe(0);
  });

  it('a meal at the diner keeps groceries with a fridge, clears hungry', () => {
    const s = addFridge(newTestGame({ ateThisWeek: true, hungry: true, groceries: 3 }));
    const p = endWeek(s).state.player;
    expect(p.hungry).toBe(false);
    expect(p.groceries).toBe(3);
  });
});

function addFridge(s: GameState): GameState {
  const c = structuredClone(s);
  addItem(c.player, 'fridge');
  return c;
}

describe('stepRent', () => {
  it('is not collected before it is due', () => {
    const s = fed({ cash: 1000, apartment: 'studio', rentDueWeek: 3 });
    const p = endWeek(s).state.player;
    expect(p.cash).toBe(1000);
    expect(p.rentDueWeek).toBe(3);
  });

  it('paid on due week from cash then savings; rentDueWeek advances by the period', () => {
    const rent = APARTMENTS.studio.rent;
    const s = fed({ cash: 100, savings: rent, apartment: 'studio', rentDueWeek: 1 });
    const p = endWeek(s).state.player;
    expect(p.cash).toBe(0);
    expect(p.savings).toBe(100);
    expect(p.rentDueWeek).toBe(1 + B.RENT_PERIOD_WEEKS);
    expect(p.rentMissed).toBe(0);
    expect(p.loan).toBe(0);
  });

  it('eviction path: late fee to loan + warning, then evicted to the room with items trimmed', () => {
    const room = APARTMENTS.room;
    let s = fed({ cash: 0, savings: 0, apartment: 'studio', rentDueWeek: 1, items: [] });
    s = structuredClone(s);
    // slot items of ascending price, more than the room holds
    const slotIds = (Object.keys(ITEMS) as (keyof typeof ITEMS)[])
      .filter(id => ITEMS[id].usesSlot)
      .sort((x, y) => ITEMS[x].price - ITEMS[y].price);
    for (let i = 0; i < room.maxItems + 2; i++) addItem(s.player, slotIds[i % slotIds.length]);
    addItem(s.player, 'pager'); // non-slot: never trimmed
    const slotsBefore = slotsUsed(s.player);
    expect(slotsBefore).toBeGreaterThan(room.maxItems);

    const w1 = endWeek(s);
    const p1 = w1.state.player;
    expect(p1.rentMissed).toBe(1);
    expect(p1.loan).toBe(B.LATE_FEE + Math.round(B.LATE_FEE * B.LOAN_RATE_WEEKLY)); // fee, then a week's interest
    expect(p1.rentDueWeek).toBe(s.week + 1);
    expect(p1.apartment).toBe('studio');
    expect(w1.report.player.some(m => /overdue/i.test(m))).toBe(true);

    const before = structuredClone(p1.items);
    const w2 = endWeek(setPlayer(w1.state, { ateThisWeek: true, cash: 0, savings: 0 }));
    const p2 = w2.state.player;
    expect(p2.apartment).toBe('room');
    expect(p2.rentMissed).toBe(0);
    expect(p2.rentDueWeek).toBe(w1.state.week + B.RENT_PERIOD_WEEKS);
    expect(slotsUsed(p2)).toBe(room.maxItems);
    expect(p2.items.some(i => i.itemId === 'pager')).toBe(true);
    // cheapest removed first: every removed slot item costs <= every kept slot item
    const kept = new Set(p2.items.map(i => i.uid));
    const removed = before.filter(i => ITEMS[i.itemId].usesSlot && !kept.has(i.uid));
    const keptSlot = p2.items.filter(i => ITEMS[i.itemId].usesSlot);
    expect(removed.length).toBe(slotsBefore - room.maxItems);
    const maxRemoved = Math.max(...removed.map(i => ITEMS[i.itemId].price));
    const minKept = Math.min(...keptSlot.map(i => ITEMS[i.itemId].price));
    expect(maxRemoved).toBeLessThanOrEqual(minKept);
    expect(p2.location).toBe(homePlace(p2));
    expect(p2.happiness).toBeLessThan(p1.happiness);
  });

  it('eviction sells items the room does not allow at resale value, then trims', () => {
    const s = fed({ cash: 0, savings: 0, apartment: 'penthouse', rentDueWeek: 1, rentMissed: 1, items: [] });
    addItem(s.player, 'art_collection');
    addItem(s.player, 'hot_tub');
    const w = endWeek(s);
    const p = w.state.player;
    expect(p.apartment).toBe('room');
    expect(p.items.some(i => i.itemId === 'art_collection' || i.itemId === 'hot_tub')).toBe(false);
    expect(p.cash).toBe(resaleValue('art_collection') + resaleValue('hot_tub'));
    expect(w.report.player).toContain('Sold your Art Collection for $10,800 (no room for it)');
  });

  it('eviction message order: evicted line first, then sales; the count excludes sold items', () => {
    const room = APARTMENTS.room;
    const s = fed({ cash: 0, savings: 0, apartment: 'penthouse', rentDueWeek: 1, rentMissed: 1, items: [] });
    const cheap = (Object.keys(ITEMS) as (keyof typeof ITEMS)[])
      .filter(id => ITEMS[id].usesSlot && !ITEMS[id].minApartment)
      .sort((x, y) => ITEMS[x].price - ITEMS[y].price)[0];
    addItem(s.player, 'art_collection');
    for (let i = 0; i < room.maxItems + 2; i++) addItem(s.player, cheap);
    const w = endWeek(s);
    const msgs = w.report.player;
    const evicted = msgs.findIndex(m => m.startsWith(`You were evicted and moved to ${room.name}`));
    const sold = msgs.findIndex(m => m.startsWith('Sold your Art Collection'));
    expect(evicted).toBeGreaterThanOrEqual(0);
    expect(sold).toBeGreaterThan(evicted);
    expect(msgs[evicted]).toContain('; 2 items had to go');
    expect(w.state.player.cash).toBe(resaleValue('art_collection'));
  });

  it('evicted while already in the room adds rent to the loan', () => {
    const rent = APARTMENTS.room.rent;
    const s = fed({ cash: 0, savings: 0, apartment: 'room', rentDueWeek: 1, rentMissed: 1, loan: 0 });
    const p = endWeek(s).state.player;
    expect(p.loan).toBe(rent + Math.round(rent * B.LOAN_RATE_WEEKLY)); // rent, then a week's interest
    expect(p.apartment).toBe('room');
    expect(p.rentMissed).toBe(0);
    expect(p.rentDueWeek).toBe(s.week + B.RENT_PERIOD_WEEKS);
  });
});

describe('stepWear', () => {
  it('clothing wears out and is removed at 0', () => {
    const s = fed();
    const uid = s.player.items.find(i => ITEMS[i.itemId].category === 'clothing')!.uid;
    const c = structuredClone(s);
    const cloth = c.player.items.find(i => i.uid === uid)!;
    cloth.weeksLeft = 2;
    const w1 = endWeek(c);
    expect(w1.state.player.items.find(i => i.uid === uid)!.weeksLeft).toBe(1);
    const w2 = endWeek(setPlayer(w1.state, { ateThisWeek: true, cash: 10000, rentDueWeek: 99 }));
    expect(w2.state.player.items.find(i => i.uid === uid)).toBeUndefined();
    expect(w2.report.player.some(m => /wore out/i.test(m))).toBe(true);
  });
});

describe('stepHappiness', () => {
  it('overwork costs happiness; ending at home gives the bonus', () => {
    const base = { happiness: 50, rentDueWeek: 99, location: 'diner' as const };
    const rest = endWeek(fed({ ...base, workedThisWeek: 0 })).state.player;
    const over = endWeek(fed({ ...base, workedThisWeek: B.OVERWORK_HOURS + 1 })).state.player;
    expect(over.happiness).toBe(rest.happiness - B.OVERWORK_PENALTY);
    const home = endWeek(fed({ ...base, location: 'apt_room' })).state.player;
    expect(home.happiness).toBe(rest.happiness + B.END_AT_HOME_BONUS);
  });

  it('clamps to 0-100', () => {
    const lo = endWeek(fed({ happiness: 0, rentDueWeek: 99 })).state.player;
    expect(lo.happiness).toBe(0);
    const hi = endWeek(fed({ happiness: 100, rentDueWeek: 99, apartment: 'penthouse' })).state.player;
    expect(hi.happiness).toBeLessThanOrEqual(100);
  });
});

describe('comfort cap and bonus hours', () => {
  const comfortGain = (apartment: 'studio' | 'penthouse') => {
    const s = fed({ happiness: 50, rentDueWeek: 99, apartment, items: [] });
    s.player.location = APARTMENTS[apartment].place;
    for (const it2 of Object.values(ITEMS)) if (it2.comfort > 0 && !s.player.items.some(i => i.itemId === it2.id)) addItem(s.player, it2.id);
    const comfort = s.player.items.reduce((n, i) => n + ITEMS[i.itemId].comfort, 0);
    const end = endWeek(s).state.player;
    return { comfort, delta: end.happiness - 50 + B.HAPPINESS_DRIFT - APARTMENTS[apartment].weeklyHappiness - B.END_AT_HOME_BONUS };
  };

  it("comfort counts up to the apartment's comfortCap", () => {
    for (const apt of ['studio', 'penthouse'] as const) {
      const { comfort, delta } = comfortGain(apt);
      expect(comfort).toBeGreaterThan(APARTMENTS[apt].comfortCap);
      expect(delta).toBe(APARTMENTS[apt].comfortCap);
    }
    expect(APARTMENTS.penthouse.comfortCap).toBeGreaterThan(APARTMENTS.studio.comfortCap);
  });

  it("owned bonusHours add to next week's hours", () => {
    const item = Object.values(ITEMS).find(i => i.bonusHours)!;
    const s = fed({ rentDueWeek: 99, items: [] });
    addItem(s.player, item.id);
    expect(endWeek(s).state.player.hoursLeft).toBe(B.WEEK_HOURS + item.bonusHours!);
  });
});

describe('stepReset and week advance', () => {
  it('increments week, resets location, clears weekly lists, rerolls pawn stock', () => {
    const s = fed({
      location: 'diner', appliedThisWeek: ['dishwasher'], relaxedThisWeek: ['tv'],
      vacantThisWeek: ['duplex'], workedThisWeek: 10, hoursPenaltyNextWeek: 5, hoursLeft: 3,
      properties: ['duplex'], rentDueWeek: 99, pawnStock: [],
    });
    const w = endWeek(s);
    const p = w.state.player;
    expect(w.state.week).toBe(s.week + 1);
    expect(p.location).toBe(homePlace(p));
    expect(p.appliedThisWeek).toEqual([]);
    expect(p.relaxedThisWeek).toEqual([]);
    expect(p.vacantThisWeek).toEqual([]);
    expect(p.workedThisWeek).toBe(0);
    expect(p.ateThisWeek).toBe(false);
    expect(p.hoursPenaltyNextWeek).toBe(0);
    expect(p.hoursLeft).toBe(B.WEEK_HOURS - 5);
    expect(p.pawnStock.length).toBe(B.PAWN_STOCK_SIZE);
    expect(w.report.week).toBe(s.week);
    expect(w.report.sale).toEqual(w.state.sale);
  });

  it('hoursLeft never goes below 0', () => {
    const p = endWeek(fed({ hoursPenaltyNextWeek: 1000, rentDueWeek: 99 })).state.player;
    expect(p.hoursLeft).toBe(0);
  });

  it('processes the rival too when present', () => {
    const s = newTestGame({ ateThisWeek: true }, { withRival: true });
    const r = structuredClone(s);
    r.rival!.location = 'diner';
    const w = endWeek(r);
    expect(w.state.rival!.location).toBe(homePlace(w.state.rival!));
    expect(w.state.rival!.hoursLeft).toBe(B.WEEK_HOURS - B.HUNGRY_HOURS_PENALTY);
  });
});

describe('phase transitions', () => {
  const easy: Goals = { wealth: 0, happiness: 0, education: 0, career: 0 };
  const hard: Goals = { wealth: 1e12, happiness: 101, education: 1e9, career: 99 };

  function withGoals(g: Goals, rival: boolean): GameState {
    const s = newTestGame({ ateThisWeek: true }, { withRival: rival });
    s.settings.goals = g;
    return s;
  }

  it('player meeting goals -> won', () => {
    const s = withGoals(easy, false);
    expect(endWeek(s).state.phase).toBe('won');
  });

  it('rival meeting goals -> lost', () => {
    const s = withGoals(hard, true);
    s.rival!.cash = 1e13;
    s.rival!.happiness = 100;
    s.settings.goals = { wealth: 1e12, happiness: 0, education: 0, career: 0 };
    expect(endWeek(s).state.phase).toBe('lost');
  });

  it('both meeting goals -> won (player wins ties)', () => {
    const s = withGoals(easy, true);
    expect(endWeek(s).state.phase).toBe('won');
  });

  it('nobody meeting goals -> still playing', () => {
    expect(endWeek(withGoals(hard, true)).state.phase).toBe('playing');
  });

  it('sandbox never changes phase', () => {
    const s = withGoals(easy, true);
    s.phase = 'sandbox';
    expect(endWeek(s).state.phase).toBe('sandbox');
  });
});

describe('purity', () => {
  it('endWeek does not mutate its input and is deterministic', () => {
    const s = newTestGame({}, { withRival: true });
    const snap = structuredClone(s);
    const a = endWeek(s);
    expect(s).toEqual(snap);
    const b = endWeek(s);
    expect(b.state).toEqual(a.state);
    expect(a.state.rngState).not.toBe(s.rngState);
  });
});

describe('stepVehicleUpkeep', () => {
  it('charges the upkeep of owned items that have one', () => {
    const car = Object.values(ITEMS).find((i) => i.upkeep)!;
    const base = fed({ cash: 100000 });
    const withCar = structuredClone(base);
    addItem(withCar.player, car.id);
    const a = endWeek(base).state.player;
    const b = endWeek(withCar).state.player;
    expect(a.cash - b.cash).toBe(car.upkeep);
  });
});

describe('stepPropertyIncome', () => {
  const base = { rentDueWeek: 99, cash: 1000, savings: 0, loan: 0, location: 'diner' as const };
  it('adds rent minus upkeep; vacancy skips rent but not upkeep', () => {
    const d = PROPERTIES.duplex;
    const none = endWeek(fed(base)).state.player;
    const owned = endWeek(fed({ ...base, properties: ['duplex'] })).state.player;
    expect(owned.cash).toBe(none.cash + d.weeklyRent - d.upkeep);
    const vacant = endWeek(fed({ ...base, properties: ['duplex'], vacantThisWeek: ['duplex'] })).state.player;
    expect(vacant.cash).toBe(none.cash - d.upkeep);
  });
  it('reports property upkeep in the week report', () => {
    const d = PROPERTIES.duplex;
    const r = endWeek(fed({ ...base, properties: ['duplex'] }));
    expect(r.report.player.join('\n')).toContain(`${d.name} upkeep: $${d.upkeep}`);
  });
});

describe('stepInterest', () => {
  const base = { rentDueWeek: 99, cash: 1000, location: 'diner' as const };
  it('pays interest on savings and charges it on the loan', () => {
    const p = endWeek(fed({ ...base, savings: 5000, loan: 2000 })).state.player;
    expect(p.savings).toBe(5000 + Math.round(5000 * B.SAVINGS_RATE_WEEKLY));
    expect(p.loan).toBe(2000 + Math.round(2000 * B.LOAN_RATE_WEEKLY));
  });
  it('having a loan lowers happiness by the penalty constant', () => {
    const none = endWeek(fed({ ...base, happiness: 50, loan: 0 })).state.player;
    const owing = endWeek(fed({ ...base, happiness: 50, loan: 100 })).state.player;
    expect(owing.happiness).toBe(none.happiness - B.LOAN_HAPPINESS_PENALTY);
  });
});

describe('stepHeadhunter', () => {
  it('an offer lasts through the week it is made for, then expires', () => {
    const s = fed({ headhunter: { job: 'restaurant_manager', expiresWeek: 4 } });
    s.week = 3;
    const w1 = endWeek(s).state; // now week 4: the offer is still live
    expect(w1.week).toBe(4);
    expect(w1.player.headhunter).toEqual({ job: 'restaurant_manager', expiresWeek: 4 });
    const w2 = endWeek(setPlayer(w1, { ateThisWeek: true })).state;
    expect(w2.player.headhunter).toBeNull();
  });
  it('an already-lapsed offer is cleared', () => {
    const s = fed({ headhunter: { job: 'cto', expiresWeek: 2 } });
    s.week = 3;
    expect(endWeek(s).state.player.headhunter).toBeNull();
  });
});
