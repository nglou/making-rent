import { describe, it, expect, vi } from 'vitest';
import { rollEvent, rollTheft } from './events';
import { stepEvents } from './week';
import { anywhereActions } from './placeActions';
import { addItem, ownsItem } from './actor';
import { Rng } from './rng';
import { newTestGame, setPlayer } from './testkit';
import { EVENTS, type EventDef } from '../content/events';
import { APARTMENTS } from '../content/apartments';
import { ITEMS } from '../content/items';
import { JOBS } from '../content/jobs';
import { B } from '../content/balance';
import type { ActorState, GameState } from './types';

const DENY = /Jones|Fast Lane|Monolith|Hi-Tech U|QT Clothing|Zalbank|Black's Market|Socket City|Rent Office/i;

/** An RNG whose chance() always succeeds, to force EVENT_CHANCE and theft rolls. */
const always = (seed = 1): Rng => Object.assign(new Rng(seed), { chance: () => true });

/** An actor for whom every event's `when` passes. */
function loaded(patch: Partial<ActorState> = {}): GameState {
  const s = newTestGame({
    job: 'bank_teller', cash: 5000, savings: 1000, happiness: 50, apartment: 'studio',
    properties: ['duplex'], enrolled: 'ged', sessionsDone: 0, ...patch,
  });
  for (const id of ['pager', 'fridge', 'used_car', 'bicycle', 'casual_clothes'] as const) addItem(s.player, id);
  return s;
}

describe('event table', () => {
  it('has 25 events with unique ids and positive weights', () => {
    expect(EVENTS.length).toBe(25);
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(25);
    for (const e of EVENTS) expect(e.weight).toBeGreaterThan(0);
  });

  it('contains no forbidden strings (source and produced messages)', () => {
    const s = loaded();
    const texts: string[] = [];
    for (const e of EVENTS) {
      texts.push(e.id, String(e.apply), String(e.when ?? ''));
      const c = structuredClone(s);
      texts.push(e.apply(c.player, c, new Rng(3)));
    }
    for (const t of texts) expect(t).not.toMatch(DENY);
  });
});

describe('every event', () => {
  const rich = loaded();
  it('is reachable by the loaded actor (its condition passes)', () => {
    for (const e of EVENTS) expect(!e.when || e.when(rich.player, rich), e.id).toBe(true);
  });

  for (const [label, patch] of [
    ['rich', { cash: 5000, savings: 1000, happiness: 50 }],
    ['broke', { cash: 0, savings: 0, happiness: 0 }],
    ['joyful', { cash: 5000, savings: 0, happiness: 100 }],
  ] as const) {
    it(`keeps cash >= 0 and happiness in 0-100 (${label})`, () => {
      for (const e of EVENTS) {
        const s = loaded(patch);
        if (e.when && !e.when(s.player, s)) continue; // e.g. mugging needs cash
        const msg = e.apply(s.player, s, new Rng(7));
        expect(msg.length, e.id).toBeGreaterThan(0);
        expect(s.player.cash, e.id).toBeGreaterThanOrEqual(0);
        expect(s.player.happiness, e.id).toBeGreaterThanOrEqual(0);
        expect(s.player.happiness, e.id).toBeLessThanOrEqual(100);
        expect(Number.isInteger(s.player.cash), e.id).toBe(true);
      }
    });
  }

  it('effects match the table (spot checks)', () => {
    const run = (id: string, patch: Partial<ActorState> = {}) => {
      const s = loaded(patch);
      const before = structuredClone(s.player);
      EVENTS.find((e) => e.id === id)!.apply(s.player, s, new Rng(1));
      return { before, after: s.player, s };
    };
    expect(run('raise').after.wageMultiplier).toBeCloseTo(run('raise').before.wageMultiplier + 0.1);
    expect(run('layoff').after.job).toBeNull();
    expect(run('flu').after.hoursPenaltyNextWeek).toBe(10);
    expect(run('mugging', { cash: 1000 }).after.cash).toBe(700);
    expect(run('found_money').after.cash).toBe(5020);
    expect(run('landlord_fee').after.cash).toBe(5000 - Math.round(APARTMENTS.studio.rent * 0.25));
    expect(run('dentist', { cash: 10, savings: 0 }).after.loan).toBe(70);
    expect(run('scratch_card').after.cash).toBe(5250);
    expect(run('vacancy').after.vacantThisWeek).toEqual(['duplex']);
    expect(run('study_group').after.sessionsDone).toBe(1);
    const h = run('headhunter', { job: 'shift_manager' });
    expect(h.after.headhunter).toEqual({ job: 'restaurant_manager', expiresWeek: h.s.week + 1 });
    const l = run('laundry_disaster');
    expect(l.after.items.find((i) => i.itemId === 'casual_clothes')!.weeksLeft)
      .toBe(Math.max(1, l.before.items.find((i) => i.itemId === 'casual_clothes')!.weeksLeft! - 8));
  });

  it('laundry disaster never takes clothing below 1 week', () => {
    const s = loaded();
    s.player.items.find((i) => i.itemId === 'casual_clothes')!.weeksLeft = 3;
    EVENTS.find((e) => e.id === 'laundry_disaster')!.apply(s.player, s, new Rng(1));
    expect(s.player.items.find((i) => i.itemId === 'casual_clothes')!.weeksLeft).toBe(1);
  });
});

describe('headhunter', () => {
  it('never offers a job above the headhunter rank cap', () => {
    const ev = EVENTS.find((e) => e.id === 'headhunter')!;
    const rank5 = Object.values(JOBS).filter((j) => j.rank === B.HEADHUNTER_MAX_RANK);
    expect(rank5.length).toBeGreaterThan(0);
    for (const j of rank5) {
      const s = loaded({ job: j.id });
      expect(ev.when!(s.player, s), j.id).toBe(false);
    }
  });

  it('offers a rank 4 holder with a pager a job within the cap', () => {
    const ev = EVENTS.find((e) => e.id === 'headhunter')!;
    const holder = Object.values(JOBS).find((j) => j.rank === B.HEADHUNTER_MAX_RANK - 1)!;
    const s = loaded({ job: holder.id });
    expect(ev.when!(s.player, s)).toBe(true);
    ev.apply(s.player, s, new Rng(1));
    expect(JOBS[s.player.headhunter!.job].rank).toBeLessThanOrEqual(B.HEADHUNTER_MAX_RANK);
  });
});

describe('rollEvent', () => {
  it('with the event chance forced on it always returns a message', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const s = loaded();
      expect(rollEvent(s, s.player, always(seed)), `seed ${seed}`).toEqual(expect.any(String));
    }
  });

  it('returns null when the chance roll fails', () => {
    const s = loaded();
    const never = Object.assign(new Rng(1), { chance: () => false });
    expect(rollEvent(s, s.player, never)).toBeNull();
  });

  it('never fires conditional events whose condition fails (no job)', () => {
    const jobOnly = ['raise', 'layoff', 'bonus', 'tax_refund', 'boss_praise', 'headhunter'];
    const spies = EVENTS.filter((e) => jobOnly.includes(e.id)).map((e) => vi.spyOn(e as EventDef, 'apply'));
    const s = newTestGame({ job: null, items: [] });
    for (let i = 0; i < 500; i++) rollEvent(s, structuredClone(s.player), always(i + 1));
    for (const sp of spies) expect(sp).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('property events need a property, vehicle events need the vehicle', () => {
    const gated = ['property_repair', 'vacancy', 'car_trouble', 'parking_ticket', 'flat_tire', 'broken_appliance', 'study_group', 'laundry_disaster'];
    const spies = EVENTS.filter((e) => gated.includes(e.id)).map((e) => vi.spyOn(e as EventDef, 'apply'));
    const s = newTestGame({ items: [], properties: [], enrolled: null });
    for (let i = 0; i < 500; i++) rollEvent(s, structuredClone(s.player), always(i + 1));
    for (const sp of spies) expect(sp).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('is deterministic for a seed', () => {
    const run = () => { const s = loaded(); const m = rollEvent(s, s.player, always(42)); return [m, s.player]; };
    expect(run()).toEqual(run());
  });
});

describe('rollTheft', () => {
  const furnished = (apartment: 'room' | 'studio' | 'flat' | 'penthouse') => {
    const s = newTestGame({ apartment });
    for (const id of ['tv', 'pager', 'bed', 'fridge', 'casual_clothes', 'used_car'] as const) addItem(s.player, id);
    return s;
  };

  it('removes exactly one stealable item, leaves the rest, and costs happiness', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const s = furnished('room');
      s.player.happiness = 50;
      const before = s.player.items.map((i) => i.uid);
      const msg = rollTheft(s, s.player, always(seed));
      expect(msg).toEqual(expect.any(String));
      const gone = before.filter((u) => !s.player.items.some((i) => i.uid === u));
      expect(gone.length).toBe(1);
      const stolen = ITEMS[furnished('room').player.items.find((i) => i.uid === gone[0])!.itemId];
      expect(stolen.stealable).toBe(true);
      expect(s.player.happiness).toBe(50 - B.THEFT_HAPPINESS_PENALTY);
    }
  });

  it('never takes non-stealable items', () => {
    const s = newTestGame({ apartment: 'room' });
    addItem(s.player, 'used_car');
    expect(ITEMS.used_car.stealable).toBe(false);
    expect(rollTheft(s, s.player, always())).toBeNull();
    expect(ownsItem(s.player, 'used_car')).toBe(true);
  });

  it('happiness stays clamped at 0', () => {
    const s = furnished('room');
    s.player.happiness = 1;
    rollTheft(s, s.player, always());
    expect(s.player.happiness).toBe(0);
  });

  it('never happens where theftChance is 0 (derived from data)', () => {
    const safe = Object.values(APARTMENTS).filter((a) => a.theftChance === 0);
    expect(safe.length).toBeGreaterThan(0);
    for (const apt of safe) {
      for (let seed = 1; seed <= 500; seed++) {
        const s = furnished(apt.id);
        expect(rollTheft(s, s.player, new Rng(seed)), apt.id).toBeNull();
      }
    }
  });
});

describe('stepEvents', () => {
  it('runs an event and then theft, pushing both messages', () => {
    const s = newTestGame({ apartment: 'room' });
    addItem(s.player, 'tv');
    const msgs: string[] = [];
    stepEvents(s, s.player, always(5), msgs);
    expect(msgs.length).toBe(2);
    expect(ownsItem(s.player, 'tv')).toBe(false);
  });
});

describe('anywhereActions (Pager)', () => {
  it('is empty without a pager', () => {
    expect(anywhereActions(newTestGame(), 'player')).toEqual([]);
  });

  it('with a pager lists an applyJob option for every job, usable from anywhere', () => {
    const s = newTestGame({ location: 'apt_room' });
    addItem(s.player, 'pager');
    const opts = anywhereActions(s, 'player');
    expect(opts.map((o) => o.action)).toEqual(Object.values(JOBS).map((j) => ({ type: 'applyJob', job: j.id })));
    const dish = opts.find((o) => o.action.type === 'applyJob' && o.action.job === 'dishwasher')!;
    expect(dish.enabled).toBe(true);
    expect(dish.hours).toBe(B.APPLY_HOURS);
    const cto = opts.find((o) => o.action.type === 'applyJob' && o.action.job === 'cto')!;
    expect(cto.enabled).toBe(false);
    expect(cto.reason).toBeTruthy();
  });

  it('a headhunter offer waives experience for its job', () => {
    const s = setPlayer(newTestGame({ job: 'shift_manager' }), {});
    addItem(s.player, 'pager');
    s.player.headhunter = { job: 'restaurant_manager', expiresWeek: s.week + 1 };
    const rm = anywhereActions(s, 'player').find((o) => o.action.type === 'applyJob' && o.action.job === 'restaurant_manager')!;
    expect(rm.reason ?? '').not.toMatch(/experience/);
  });
});

