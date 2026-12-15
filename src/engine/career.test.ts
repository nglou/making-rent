import { describe, it, expect } from 'vitest';
import { newTestGame, act, fail, setPlayer } from './testkit';
import { applyAction } from './actions';
import { jobEligibility, wageOf } from './career';
import { addItem } from './actor';
import { B } from '../content/balance';
import { JOBS } from '../content/jobs';
import { COURSES } from '../content/courses';
import { ITEMS } from '../content/items';

const HIRE_SEED = 1; // probed: seed 1's first roll is < JOB_ACCEPT_CHANCE
const REJECT_SEED = 5; // probed: seed 5's first roll is >= JOB_ACCEPT_CHANCE
const REJECT_MSG = 'They went with someone else. Try again next week.';

function applyAt(seed: number, job: 'dishwasher' = 'dishwasher') {
  const s = newTestGame({ location: JOBS[job].place }, { seed });
  return act(s, { type: 'applyJob', job });
}

describe('applyJob', () => {
  it('a broke new player can get the dishwasher job', () => {
    const hired = [];
    for (let seed = 1; seed <= 20; seed++) {
      const s = applyAt(seed);
      if (s.player.job === 'dishwasher') hired.push(seed);
    }
    expect(hired.length).toBeGreaterThan(0);
  });

  // FIXED_HIRE_SEED: first roll under JOB_ACCEPT_CHANCE, so the application succeeds.
  it('hires on a known seed (job set, multiplier 1, headhunter cleared, hour spent)', () => {
    const s0 = newTestGame({ location: 'diner', wageMultiplier: 1.5, headhunter: { job: 'dishwasher', expiresWeek: 9 } }, { seed: HIRE_SEED });
    const s = act(s0, { type: 'applyJob', job: 'dishwasher' });
    expect(s.player.job).toBe('dishwasher');
    expect(s.player.wageMultiplier).toBe(1);
    expect(s.player.headhunter).toBeNull();
    expect(s.player.hoursLeft).toBe(s0.player.hoursLeft - B.APPLY_HOURS);
    expect(s.player.appliedThisWeek).toEqual(['dishwasher']);
  });

  // REJECT_SEED: first roll at or above JOB_ACCEPT_CHANCE, so an eligible applicant is turned down.
  it('rejection on a known seed gives the try-again message but still spends the hour', () => {
    const s0 = newTestGame({ location: 'diner' }, { seed: REJECT_SEED });
    const r = applyAction(s0, 'player', { type: 'applyJob', job: 'dishwasher' });
    if (!r.ok) throw new Error(r.error);
    expect(r.messages.join(' ')).toContain(REJECT_MSG);
    expect(r.state.player.job).toBeNull();
    expect(r.state.player.hoursLeft).toBe(s0.player.hoursLeft - B.APPLY_HOURS);
    expect(r.state.player.appliedThisWeek).toEqual(['dishwasher']);
  });

  it('ineligible application spends 1 hour and lists missing requirements', () => {
    const s0 = newTestGame({ location: 'diner' });
    const r = applyAction(s0, 'player', { type: 'applyJob', job: 'line_cook' });
    if (!r.ok) throw new Error(r.error);
    expect(r.messages.join(' ')).toContain(COURSES.food_safety.name);
    expect(r.state.player.job).toBeNull();
    expect(r.state.player.hoursLeft).toBe(s0.player.hoursLeft - B.APPLY_HOURS);
    expect(r.state.player.appliedThisWeek).toContain('line_cook');
  });

  it('second application to same job in a week is rejected', () => {
    const s = applyAt(REJECT_SEED);
    expect(fail(s, { type: 'applyJob', job: 'dishwasher' })).toBe('You already applied this week');
  });

  it('cannot apply for the job you already hold', () => {
    const s = newTestGame({ location: 'diner', job: 'dishwasher' });
    expect(fail(s, { type: 'applyJob', job: 'dishwasher' })).toMatch(/already/i);
  });

  it('pager allows applying from anywhere; without pager, applying for a diner job from the bank is rejected', () => {
    const s0 = newTestGame({ location: 'bank' });
    fail(s0, { type: 'applyJob', job: 'dishwasher' });
    const withPager = structuredClone(s0);
    addItem(withPager.player, 'pager');
    const r = applyAction(withPager, 'player', { type: 'applyJob', job: 'dishwasher' });
    expect(r.ok).toBe(true);
  });

  it('employment office can apply for any job', () => {
    const s = newTestGame({ location: 'employment' });
    const r = applyAction(s, 'player', { type: 'applyJob', job: 'stock_clerk' });
    expect(r.ok).toBe(true);
  });

  it('rejected with no hours left', () => {
    const s = newTestGame({ location: 'diner', hoursLeft: 0 });
    fail(s, { type: 'applyJob', job: 'dishwasher' });
  });
});

describe('jobEligibility', () => {
  it('lists course, experience, dress and item requirements by display name', () => {
    const s = newTestGame({ items: [] });
    const e = jobEligibility(s.player, 'senior_engineer', s.week);
    expect(e.ok).toBe(false);
    expect(e.missing).toContain(`Needs ${COURSES.cs_degree.name}`);
    expect(e.missing).toContain(`Needs ${JOBS.senior_engineer.experience} hrs ${JOBS.senior_engineer.track} experience (have 0)`);
    expect(e.missing).toContain(`Needs dress level ${JOBS.senior_engineer.dress}`);
    expect(e.missing).toContain(`Needs a ${ITEMS.computer.name}`);
  });

  it('is ok when every requirement is met', () => {
    const s = newTestGame();
    const p = structuredClone(s.player);
    p.completedCourses = [...JOBS.line_cook.courses];
    p.experience.service = JOBS.line_cook.experience;
    expect(jobEligibility(p, 'line_cook', s.week)).toEqual({ ok: true, missing: [] });
  });

  it('headhunter offer waives experience until expiresWeek', () => {
    const s = newTestGame();
    const p = structuredClone(s.player);
    p.completedCourses = [...JOBS.line_cook.courses];
    p.headhunter = { job: 'line_cook', expiresWeek: 5 };
    expect(jobEligibility(p, 'line_cook', 5).ok).toBe(true);
    const late = jobEligibility(p, 'line_cook', 6);
    expect(late.ok).toBe(false);
    expect(late.missing.join(' ')).toContain('experience');
    // an offer for another job waives nothing
    p.headhunter = { job: 'shift_manager', expiresWeek: 5 };
    expect(jobEligibility(p, 'line_cook', 5).ok).toBe(false);
  });
});

describe('work', () => {
  it('pays wage*hours, adds track experience and workedThisWeek', () => {
    const s0 = newTestGame({ location: 'diner', job: 'dishwasher' });
    const s = act(s0, { type: 'work', hours: 10 });
    expect(s.player.cash).toBe(s0.player.cash + Math.round(wageOf(s0.player) * 10));
    expect(s.player.hoursLeft).toBe(s0.player.hoursLeft - 10);
    expect(s.player.experience.service).toBe(10);
    expect(s.player.workedThisWeek).toBe(10);
  });

  it('applies the wage multiplier and rounds pay to whole dollars', () => {
    const s0 = newTestGame({ location: 'diner', job: 'dishwasher', wageMultiplier: 1.15 });
    expect(wageOf(s0.player)).toBeCloseTo(JOBS.dishwasher.wage * 1.15, 2);
    const s = act(s0, { type: 'work', hours: 3 });
    expect(Number.isInteger(s.player.cash)).toBe(true);
    expect(s.player.cash).toBe(s0.player.cash + Math.round(wageOf(s0.player) * 3));
  });

  it('rejected for 0 hours, non-integer hours, more than hoursLeft, and when not at workplace', () => {
    const s = newTestGame({ location: 'diner', job: 'dishwasher', hoursLeft: 10 });
    fail(s, { type: 'work', hours: 0 });
    fail(s, { type: 'work', hours: 2.5 });
    fail(s, { type: 'work', hours: 11 });
    fail(setPlayer(s, { location: 'bank' }), { type: 'work', hours: 5 });
  });

  it('rejected with no job', () => {
    fail(newTestGame({ location: 'diner' }), { type: 'work', hours: 1 });
  });
});

describe('quitJob', () => {
  it('clears the job at the workplace, rejected elsewhere', () => {
    const s = newTestGame({ location: 'diner', job: 'dishwasher' });
    expect(act(s, { type: 'quitJob' }).player.job).toBeNull();
    fail(setPlayer(s, { location: 'bank' }), { type: 'quitJob' });
    fail(newTestGame({ location: 'diner' }), { type: 'quitJob' });
  });
});
