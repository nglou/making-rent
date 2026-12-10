import { describe, it, expect } from 'vitest';
import { DIFFICULTY_STYLES, PROXY_STYLE, ROUTINE_STYLE, runBotWeek, runRivalWeek, planNextAction } from './bot';
import { simulateGame } from './sim';
import type { BotStyle } from './bot';
import { createNewGame } from '../engine/state';
import { endWeek } from '../engine/week';
import { Rng } from '../engine/rng';
import { GOAL_PRESETS } from '../content/presets';
import { B } from '../content/balance';
import { addItem, getActor } from '../engine/actor';
import { PROPERTIES } from '../content/properties';

const STYLES: Record<string, BotStyle> = {
  ...DIFFICULTY_STYLES, proxy: PROXY_STYLE, routine: ROUTINE_STYLE,
};
const SEEDS = [1, 2, 3, 4, 5];

describe('bot styles', () => {
  it('uses the specified starting values', () => {
    expect(DIFFICULTY_STYLES.easy).toEqual({ efficiency: 0.55, mistakeRate: 0.15, varyRelax: false, useSales: false });
    expect(DIFFICULTY_STYLES.normal).toEqual({ efficiency: 0.7, mistakeRate: 0.08, varyRelax: true, useSales: false });
    expect(DIFFICULTY_STYLES.hard).toEqual({ efficiency: 0.9, mistakeRate: 0.02, varyRelax: true, useSales: true });
    expect(PROXY_STYLE).toEqual({ efficiency: 1, mistakeRate: 0, varyRelax: true, useSales: true });
    expect(ROUTINE_STYLE).toEqual({ efficiency: 1, mistakeRate: 0, varyRelax: false, useSales: false });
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
    expect(planNextAction(s, 'player', PROXY_STYLE, new Rng(1), { steps: [] })).toBeNull();
  });

  it('applies the efficiency cutoff', () => {
    const s = createNewGame({ playerName: 'B', goals: GOAL_PRESETS.short, difficulty: 'normal', seed: 3, withRival: false });
    s.player.hoursLeft = Math.floor(B.WEEK_HOURS * 0.45);
    expect(planNextAction(s, 'player', DIFFICULTY_STYLES.easy, new Rng(1), { steps: [] })).toBeNull();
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

  it('goes straight from the withdrawal to the property, not housing or possessions', () => {
    const cheapest = Math.min(...Object.values(PROPERTIES).map(p => p.price));
    const s = fresh();
    Object.assign(s.player, { botTrack: 'business', cash: 500, savings: cheapest + 20000, ateThisWeek: true });
    const r = runBotWeek(s, 'player', PROXY_STYLE);
    const t = types(r.steps);
    expect(r.illegal).toBe(0);
    expect(t).toContain('withdraw');
    expect(t).toContain('buyProperty');
    expect(t.indexOf('withdraw')).toBeLessThan(t.indexOf('buyProperty'));
    expect(t).not.toContain('moveApartment');
    expect(t).not.toContain('buyItem');
    expect(r.state.player.properties.length).toBe(1);
  });

  it('withdraws savings to buy the computer a job needs', () => {
    const s = fresh();
    const p = s.player;
    addItem(p, 'smart_clothes');
    Object.assign(p, {
      botTrack: 'tech', job: 'repair_tech', cash: 100, savings: 5000, ateThisWeek: true,
      completedCourses: ['ged', 'intro_computers', 'programming_diploma'],
      experience: { service: 0, business: 0, tech: 300 },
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
