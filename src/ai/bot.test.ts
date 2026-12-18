import { describe, it, expect } from 'vitest';
import { DIFFICULTY_STYLES, PROXY_STYLE, ROUTINE_STYLE, SLACK_EFFICIENCY, runBotWeek, runRivalWeek, planNextAction, affordsLoss, POSSESSION_PRIORITY, BIG_LOSS, LUXURY_GOAL_SHARE } from './bot';
import { simulateGame } from './sim';
import type { BotStyle } from './bot';
import { createNewGame } from '../engine/state';
import { endWeek } from '../engine/week';
import { GOAL_PRESETS } from '../content/presets';
import { B } from '../content/balance';
import { addItem, apartmentAllows, getActor, resaleValue } from '../engine/actor';
import { netWorth } from '../engine/goals';
import { itemPrice } from '../engine/shopping';
import { ITEMS } from '../content/items';
import { APARTMENTS } from '../content/apartments';
import { TRACK_COURSES } from '../content/courses';
import type { ApartmentId, CourseId } from '../engine/types';
import { PROPERTIES } from '../content/properties';

const STYLES: Record<string, BotStyle> = {
  ...DIFFICULTY_STYLES, proxy: PROXY_STYLE, routine: ROUTINE_STYLE,
};
const SEEDS = [1, 2, 3, 4, 5];
const POSSESSION_FOR_TEST = ['fridge', 'bed', 'tv'] as const;

describe('bot styles', () => {
  it('orders the difficulties by skill, below the proxy', () => {
    const { easy, normal, hard } = DIFFICULTY_STYLES;
    expect(easy.efficiency).toBeLessThan(normal.efficiency);
    expect(normal.efficiency).toBeLessThan(hard.efficiency);
    expect(hard.efficiency).toBeLessThan(PROXY_STYLE.efficiency);
    expect(easy.mistakeRate).toBeGreaterThan(normal.mistakeRate);
    expect(normal.mistakeRate).toBeGreaterThan(hard.mistakeRate);
    expect(PROXY_STYLE.mistakeRate).toBe(0);
    expect(PROXY_STYLE).toMatchObject({ varyRelax: true, useSales: true });
    expect(ROUTINE_STYLE).toMatchObject({ efficiency: 1, mistakeRate: 0, varyRelax: false, useSales: false });
  });
});

describe('bot legality', () => {
  for (const [name, style] of Object.entries(STYLES)) {
    it(`never proposes an illegal action (${name})`, () => {
      for (const seed of SEEDS) {
        const r = simulateGame({ seed, goals: GOAL_PRESETS.long, style, maxWeeks: 150 });
        expect(r.illegalActions, `seed ${seed}`).toBe(0);
      }
    });
  }
});

describe('runBotWeek', () => {
  it('ends within the cap with hoursLeft >= 0', () => {
    for (const seed of SEEDS) {
      let s = createNewGame({ playerName: 'B', goals: GOAL_PRESETS.long, difficulty: 'normal', seed, withRival: false });
      for (let w = 0; w < 40; w++) {
        const r = runBotWeek(s, 'player', PROXY_STYLE);
        expect(r.steps.length).toBeLessThanOrEqual(60);
        expect(r.state.player.hoursLeft).toBeGreaterThanOrEqual(0);
        expect(r.state.player.cash).toBeGreaterThanOrEqual(0);
        s = endWeek(r.state).state;
      }
    }
  });

  it('does not mutate its input and sets a track', () => {
    const s = createNewGame({ playerName: 'B', goals: GOAL_PRESETS.short, difficulty: 'normal', seed: 3, withRival: false });
    const before = structuredClone(s);
    const r = runBotWeek(s, 'player', PROXY_STYLE);
    expect(s).toEqual(before);
    expect(['business', 'tech']).toContain(r.state.player.botTrack);
  });

  it('gives travel steps a path', () => {
    const s = createNewGame({ playerName: 'B', goals: GOAL_PRESETS.short, difficulty: 'normal', seed: 3, withRival: false });
    const r = runBotWeek(s, 'player', PROXY_STYLE);
    const travels = r.steps.filter(st => st.action.type === 'travel');
    expect(travels.length).toBeGreaterThan(0);
    for (const t of travels) expect(t.path!.length).toBeGreaterThan(1);
  });

  it('plans null once hours are gone', () => {
    const s = createNewGame({ playerName: 'B', goals: GOAL_PRESETS.short, difficulty: 'normal', seed: 3, withRival: false });
    s.player.hoursLeft = 0;
    expect(planNextAction(s, 'player', PROXY_STYLE, { steps: [] })).toBeNull();
  });

  it('applies the efficiency cutoff', () => {
    const s = createNewGame({ playerName: 'B', goals: GOAL_PRESETS.short, difficulty: 'normal', seed: 3, withRival: false });
    s.player.hoursLeft = Math.floor(B.WEEK_HOURS * 0.45);
    expect(planNextAction(s, 'player', DIFFICULTY_STYLES.easy, { steps: [] })).toBeNull();
  });
});

describe('runRivalWeek', () => {
  const mk = () => createNewGame({ playerName: 'P', goals: GOAL_PRESETS.normal, difficulty: 'normal', seed: 7 });

  it('only changes the rival', () => {
    const s = mk();
    const r = runRivalWeek(s);
    expect(r.state.player).toEqual(s.player);
    expect(r.state.rival).not.toEqual(s.rival);
    expect(r.steps.length).toBeGreaterThan(0);
  });

  it('is deterministic', () => {
    expect(runRivalWeek(mk())).toEqual(runRivalWeek(mk()));
  });

  it('does nothing with no rival or in sandbox', () => {
    const s = mk();
    s.rival = null;
    expect(runRivalWeek(s)).toEqual({ state: s, steps: [] });
    const t = mk();
    t.phase = 'sandbox';
    expect(runRivalWeek(t)).toEqual({ state: t, steps: [] });
    expect(getActor(t, 'rival').hoursLeft).toBe(B.WEEK_HOURS);
  });
});

describe('PROXY sanity', () => {
  it('reaches short goals within 150 weeks for at least 4 of seeds 1..5', () => {
    const wins = SEEDS.filter(seed =>
      simulateGame({ seed, goals: GOAL_PRESETS.short, style: PROXY_STYLE, maxWeeks: 150 }).weeksToGoals !== null);
    expect(wins.length).toBeGreaterThanOrEqual(4);
  });
});

describe('earmarked cash and job-required items', () => {
  const fresh = () => createNewGame({ playerName: 'B', goals: GOAL_PRESETS.long, difficulty: 'normal', seed: 9, withRival: false });
  const types = (steps: { action: { type: string } }[]) => steps.map(st => st.action.type);

  it('goes straight from the withdrawal to the property, not enrolling, moving or shopping', () => {
    const cheapest = Math.min(...Object.values(PROPERTIES).map(p => p.price));
    const s = fresh();
    // Funds just above the property price + $2000 cushion; a $100 course and a $300 item are also affordable.
    Object.assign(s.player, { botTrack: 'business', cash: 500, savings: cheapest + 1600, ateThisWeek: true });
    const r = runBotWeek(s, 'player', PROXY_STYLE);
    const t = types(r.steps);
    expect(r.illegal).toBe(0);
    const buy = t.indexOf('buyProperty');
    expect(buy).toBeGreaterThan(-1);
    expect(t.indexOf('withdraw')).toBeGreaterThan(-1);
    expect(t.indexOf('withdraw')).toBeLessThan(buy);
    for (const bad of ['enroll', 'moveApartment', 'buyItem', 'deposit']) expect(t.slice(0, buy)).not.toContain(bad);
    expect(r.state.player.properties.length).toBe(1);
  });

  it('buys the clothes that unblock a job when merely affordable, then applies', () => {
    const price = ITEMS.casual_clothes.price;
    for (const [cash, savings] of [[price, 0], [0, price + 10]]) {
      const s = fresh();
      // Rank-1 Dishwasher (no dress code) so the only way up is the dress-1 Store Supervisor job.
      Object.assign(s.player, { botTrack: 'business', job: 'dishwasher', completedCourses: ['ged'], experience: { service: 0, business: 80, tech: 0 }, items: [], cash, savings, ateThisWeek: true });
      const r = runBotWeek(s, 'player', PROXY_STYLE);
      const t = types(r.steps);
      expect(r.illegal).toBe(0);
      expect(t).toContain('buyItem');
      expect(t.indexOf('buyItem')).toBeLessThan(t.indexOf('applyJob'));
      if (savings > 0) expect(t.indexOf('withdraw')).toBeLessThan(t.indexOf('buyItem'));
    }
  });

  it('does not ping-pong withdraw/deposit when the shop is out of reach', () => {
    const s = fresh();
    const p = s.player;
    addItem(p, 'smart_clothes');
    Object.assign(p, {
      botTrack: 'tech', job: 'programmer', cash: 100, savings: 5000, ateThisWeek: true, location: 'bank', hoursLeft: 2,
      completedCourses: ['ged', 'intro_computers', 'programming_diploma', 'cs_degree'],
      experience: { service: 0, business: 0, tech: 500 },
    });
    const r = runBotWeek(s, 'player', PROXY_STYLE);
    const t = types(r.steps);
    expect(r.illegal).toBe(0);
    expect(t.filter(x => x === 'withdraw').length).toBeLessThanOrEqual(1);
    expect(r.steps.length).toBeLessThan(10);
  });

  it('withdraws savings to buy the computer a job needs', () => {
    const s = fresh();
    const p = s.player;
    addItem(p, 'smart_clothes');
    Object.assign(p, {
      botTrack: 'tech', job: 'programmer', cash: 100, savings: 5000, ateThisWeek: true,
      completedCourses: ['ged', 'intro_computers', 'programming_diploma', 'cs_degree'],
      experience: { service: 0, business: 0, tech: 500 },
    });
    const r = runBotWeek(s, 'player', PROXY_STYLE);
    const t = types(r.steps);
    expect(r.illegal).toBe(0);
    expect(t.indexOf('withdraw')).toBeGreaterThanOrEqual(0);
    expect(t.indexOf('withdraw')).toBeLessThan(t.indexOf('buyItem'));
    expect(r.steps.find(st => st.action.type === 'buyItem')!.action).toEqual({ type: 'buyItem', item: 'computer' });
    expect(r.state.player.items.some(i => i.itemId === 'computer')).toBe(true);
  });
});

describe('loans, reserves and the efficiency cutoff', () => {
  const fresh = () => createNewGame({ playerName: 'B', goals: GOAL_PRESETS.normal, difficulty: 'normal', seed: 4, withRival: false });
  const types = (steps: { action: { type: string } }[]) => steps.map(st => st.action.type);
  const planned = (s: ReturnType<typeof fresh>) => planNextAction(s, 'player', PROXY_STYLE, { steps: [] });

  it('repays a loan with spare cash before anything discretionary', () => {
    const s = fresh();
    Object.assign(s.player, { botTrack: 'business', job: 'stock_clerk', cash: 400, savings: 3000, loan: 150, ateThisWeek: true });
    const r = runBotWeek(s, 'player', PROXY_STYLE);
    const t = types(r.steps);
    expect(r.illegal).toBe(0);
    expect(t).toContain('repay');
    expect(r.state.player.loan).toBe(0);
    for (const bad of ['enroll', 'moveApartment', 'buyItem', 'deposit']) expect(t.slice(0, t.indexOf('repay'))).not.toContain(bad);
  });

  it('neither enrols, deposits nor moves while a loan is outstanding', () => {
    const s = fresh();
    Object.assign(s.player, { botTrack: 'business', job: 'stock_clerk', cash: 0, savings: 5000, loan: 100, ateThisWeek: true });
    const r = runBotWeek(s, 'player', PROXY_STYLE);
    const t = types(r.steps);
    // Once the last repayment clears the loan the bot may spend again; before it, nothing discretionary.
    const whileInDebt = r.state.player.loan === 0 ? t.slice(0, t.lastIndexOf('repay')) : t;
    for (const bad of ['enroll', 'moveApartment', 'buyItem', 'deposit']) expect(whileInDebt).not.toContain(bad);
  });

  it('makes at most one housing move per week', () => {
    const s = fresh();
    Object.assign(s.player, { botTrack: 'business', cash: 20000, savings: 0, ateThisWeek: true });
    const r = runBotWeek(s, 'player', PROXY_STYLE);
    expect(types(r.steps).filter(x => x === 'moveApartment').length).toBeLessThanOrEqual(1);
  });

  it('keeps a rent in reserve instead of spending savings on a possession', () => {
    const s = fresh();
    const rent = APARTMENTS[s.player.apartment].rent;
    const price = Math.min(...POSSESSION_FOR_TEST.map(id => ITEMS[id].price));
    Object.assign(s.player, { botTrack: 'business', job: 'stock_clerk', ateThisWeek: true, cash: 0, savings: price + 300 + rent - 1, items: [] });
    const act = planned(s);
    expect(act === null || act.type !== 'buyItem' || !(POSSESSION_FOR_TEST as readonly string[]).includes(act.item)).toBe(true);
    // With a rent more in savings it does go shopping, so the reserve is what held it back.
    s.player.savings += 1;
    const next = planned(s);
    expect(next).not.toBeNull();
  });

  it('does not start a trip it would abandon on arrival (efficiency cutoff)', () => {
    const s = fresh();
    const floor = Math.round(B.WEEK_HOURS * (1 - DIFFICULTY_STYLES.easy.efficiency));
    Object.assign(s.player, { botTrack: 'business', job: 'stock_clerk', ateThisWeek: true, location: 'apt_room', hoursLeft: floor + 1 });
    const act = planNextAction(s, 'player', DIFFICULTY_STYLES.easy, { steps: [] });
    // One spare hour cannot cover the trip to the job plus an hour of work.
    expect(act === null || act.type !== 'travel').toBe(true);
    expect(planned(s)).not.toBeNull();
  });

  it('draws mistakes once a week, so a slack week still plays a part of the week', () => {
    const sloppy = { ...PROXY_STYLE, mistakeRate: 1 };
    const s = fresh();
    const r = runBotWeek(s, 'player', sloppy);
    expect(r.steps.length).toBeGreaterThan(0);
    expect(r.state.player.hoursLeft).toBeGreaterThanOrEqual(Math.round(B.WEEK_HOURS * SLACK_EFFICIENCY));
  });
});

describe('education beyond the track', () => {
  it('enrolls in an off-track course once the track chain is done but the education goal is higher', () => {
    const s = createNewGame({ playerName: 'B', goals: { ...GOAL_PRESETS.long, education: 120 }, difficulty: 'normal', seed: 9, withRival: false });
    const chain = TRACK_COURSES.business;
    Object.assign(s.player, { botTrack: 'business', cash: 20000, ateThisWeek: true, completedCourses: [...chain, 'ged'] });
    const r = runBotWeek(s, 'player', PROXY_STYLE);
    const enroll = r.steps.map(st => st.action).find(a => a.type === 'enroll');
    expect(r.illegal).toBe(0);
    expect(enroll).toBeDefined();
    expect(chain).not.toContain((enroll as { course: CourseId }).course);
  });
});

describe('luxury shopping', () => {
  const rich = (apartment: 'studio' | 'penthouse', cash: number) => {
    const s = createNewGame({ playerName: 'P', goals: GOAL_PRESETS.normal, difficulty: 'normal', seed: 11 });
    Object.assign(s.rival!, { apartment, cash, ateThisWeek: true, botTrack: 'business' });
    s.rival!.location = APARTMENTS[apartment].place;
    return s;
  };

  it('never plans to buy an item its apartment does not allow', () => {
    const s = rich('studio', 500000);
    const r = runBotWeek(s, 'rival', PROXY_STYLE);
    expect(r.illegal).toBe(0);
    let apt: ApartmentId = 'studio'; // the rival may move up during the week; check against where it lives at each purchase
    let bought = 0;
    for (const st of r.steps) {
      if (st.action.type === 'moveApartment') apt = st.action.apartment;
      if (st.action.type === 'buyItem') { bought++; expect(apartmentAllows(apt, st.action.item), st.action.item).toBe(true); }
    }
    expect(bought).toBeGreaterThan(0);
  });

  it('buys the sports car once it can afford it with its reserve', () => {
    const s = rich('penthouse', 40000);
    const car = ITEMS.sports_car;
    for (const it2 of Object.values(ITEMS)) {
      if (it2.category !== 'clothing' && it2.id !== car.id && it2.price < car.price) addItem(s.rival!, it2.id);
    }
    const r = runBotWeek(s, 'rival', PROXY_STYLE);
    expect(r.illegal).toBe(0);
    expect(r.state.rival!.items.some(i => i.itemId === car.id)).toBe(true);
  });

  it('holds off on the sports car when its loss would put the wealth goal out of reach', () => {
    const s = rich('penthouse', 40000);
    const car = ITEMS.sports_car;
    for (const it2 of Object.values(ITEMS)) {
      if (it2.category !== 'clothing' && it2.id !== car.id && it2.price < car.price) addItem(s.rival!, it2.id);
    }
    // Afford the car, but with a wealth goal so high that net worth minus the loss falls short of the share.
    s.settings.goals.wealth = 10_000_000;
    const loss = itemPrice(s, car.id) - resaleValue(car.id);
    expect(netWorth(s.rival!) - loss).toBeLessThan(s.settings.goals.wealth * LUXURY_GOAL_SHARE);
    const r = runBotWeek(s, 'rival', PROXY_STYLE);
    expect(r.steps.some(st => st.action.type === 'buyItem' && st.action.item === car.id)).toBe(false);
  });

  describe('the luxury rule keys on loss, not price', () => {
    // The contrast point of the old rule, which gated luxuries on price alone.
    const OLD_PRICE_RULE = 10000;
    const lossOf = (s: ReturnType<typeof rich>, id: keyof typeof ITEMS) => itemPrice(s, id) - resaleValue(id);
    const unreachable = (s: ReturnType<typeof rich>) => { s.settings.goals.wealth = 10_000_000; };

    it('still buys a pricey item whose loss is small', () => {
      const s = rich('penthouse', 60000);
      unreachable(s);
      // Priced at OLD_PRICE_RULE+ (gated by the old price rule) but losing less than BIG_LOSS on resale.
      const item = Object.values(ITEMS).find(i => i.price >= OLD_PRICE_RULE && lossOf(s, i.id) < BIG_LOSS && POSSESSION_PRIORITY.includes(i.id))!;
      expect(item).toBeDefined();
      for (const it2 of Object.values(ITEMS)) {
        if (it2.category !== 'clothing' && it2.id !== item.id) addItem(s.rival!, it2.id);
      }
      expect(affordsLoss(s, s.rival!, item.id)).toBe(true);
      const r = runBotWeek(s, 'rival', PROXY_STYLE);
      expect(r.state.rival!.items.some(i => i.itemId === item.id)).toBe(true);
    });

    it('holds off on a cheap item whose loss is large', () => {
      const s = rich('penthouse', 60000);
      unreachable(s);
      // Priced under OLD_PRICE_RULE (let through by the old price rule) but losing BIG_LOSS or more.
      const item = Object.values(ITEMS).find(i => i.price < OLD_PRICE_RULE && lossOf(s, i.id) >= BIG_LOSS)!;
      expect(item).toBeDefined();
      expect(netWorth(s.rival!) - lossOf(s, item.id)).toBeLessThan(s.settings.goals.wealth * LUXURY_GOAL_SHARE);
      expect(affordsLoss(s, s.rival!, item.id)).toBe(false);
    });
  });
});
