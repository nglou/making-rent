import { describe, it, expect } from 'vitest';
import { placeActions } from './placeActions';
import { newTestGame, setPlayer } from './testkit';
import { B } from '../content/balance';
import { JOBS } from '../content/jobs';

const at = (place: Parameters<typeof placeActions>[2], patch = {}) =>
  setPlayer(newTestGame(), { location: place, cash: 100, ...patch });

describe('placeActions', () => {
  it('diner shows Eat meal enabled with its hours and cost from the engine', () => {
    const o = placeActions(at('diner'), 'player', 'diner').find((x) => x.action.type === 'eatMeal')!;
    expect(o.enabled).toBe(true);
    expect(o.hours).toBe(1);
    expect(o.cost).toBe(B.DINER_MEAL_PRICE);
    expect(o.group).toBe('Food');
  });

  it('a disabled option still reports its cost', () => {
    const o = placeActions(at('diner', { cash: 0 }), 'player', 'diner').find((x) => x.action.type === 'eatMeal')!;
    expect(o.enabled).toBe(false);
    expect(o.reason).toBeTruthy();
    expect(o.cost).toBe(B.DINER_MEAL_PRICE);
  });

  it('a disabled job option carries the missing reason', () => {
    const o = placeActions(at('employment'), 'player', 'employment')
      .find((x) => x.action.type === 'applyJob' && x.action.job === 'line_cook')!;
    expect(o.enabled).toBe(false);
    expect(o.reason).toMatch(/Food Safety/);
  });

  it('an eligible job option is enabled', () => {
    const o = placeActions(at('employment'), 'player', 'employment')
      .find((x) => x.action.type === 'applyJob' && x.action.job === 'dishwasher')!;
    expect(o.enabled).toBe(true);
  });

  it('employment offers every job; a workplace offers only its own jobs', () => {
    const applies = (p: Parameters<typeof placeActions>[2]) =>
      placeActions(at(p), 'player', p).filter((x) => x.action.type === 'applyJob').length;
    expect(applies('employment')).toBe(Object.keys(JOBS).length);
    expect(applies('diner')).toBe(Object.values(JOBS).filter((j) => j.place === 'diner').length);
  });

  it('work options only at the actor\'s workplace; "all" equals hoursLeft', () => {
    const s = at('diner', { job: 'dishwasher', hoursLeft: 37 });
    const work = placeActions(s, 'player', 'diner').filter((x) => x.action.type === 'work');
    expect(work.length).toBeGreaterThan(0);
    expect(work.some((x) => x.action.type === 'work' && x.action.hours === 37)).toBe(true);
    expect(placeActions(s, 'player', 'diner').some((x) => x.action.type === 'quitJob')).toBe(true);
    const elsewhere = placeActions(at('mart', { job: 'dishwasher' }), 'player', 'mart');
    expect(elsewhere.some((x) => x.action.type === 'work' || x.action.type === 'quitJob')).toBe(false);
  });

  it('Quit job is alone in its own group, after Work and the Apply buttons', () => {
    const opts = placeActions(at('diner', { job: 'dishwasher' }), 'player', 'diner');
    const last = opts[opts.length - 1];
    expect(last.action.type).toBe('quitJob');
    expect(opts.filter((o) => o.group === last.group)).toHaveLength(1);
    expect(opts.findIndex((o) => o.group === 'Jobs')).toBeLessThan(opts.length - 1);
  });

  it('omits "all" when no hours are left', () => {
    const s = at('diner', { job: 'dishwasher', hoursLeft: 0 });
    const hours = placeActions(s, 'player', 'diner').flatMap((x) => (x.action.type === 'work' ? [x.action.hours] : []));
    expect(hours.includes(0)).toBe(false);
  });

  it('mart offers 4 weeks of groceries only with a fridge', () => {
    const weeks = (s: ReturnType<typeof at>) => placeActions(s, 'player', 'mart')
      .flatMap((x) => (x.action.type === 'buyGroceries' ? [x.action.weeks] : []));
    expect(weeks(at('mart'))).toEqual([1]);
    const withFridge = at('mart');
    withFridge.player.items.push({ uid: 99, itemId: 'fridge', weeksLeft: null });
    expect(weeks(withFridge)).toEqual([1, 4]);
  });

  it('does not change state', () => {
    const s = at('employment', { job: 'dishwasher' });
    const before = JSON.stringify(s);
    placeActions(s, 'player', 'employment');
    placeActions(s, 'player', 'diner');
    expect(JSON.stringify(s)).toBe(before);
  });
});
