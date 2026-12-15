import { describe, it, expect } from 'vitest';
import { newTestGame, setPlayer, act, fail } from './testkit';
import { applyAction } from './actions';
import { canEnroll, openCourses, sessionsLeft } from './education';
import { jobEligibility } from './career';
import { placeActions } from './placeActions';
import { homePlace, eduPoints } from './actor';
import { COURSES } from '../content/courses';
import { JOBS } from '../content/jobs';
import { APARTMENTS } from '../content/apartments';
import { B } from '../content/balance';
import type { CourseId, GameState } from './types';

const ged = COURSES.ged;
const atCollege = (patch = {}) => setPlayer(newTestGame(), { location: 'college', cash: 100000, ...patch });

function finish(s: GameState, sessions: number): GameState {
  for (let i = 0; i < sessions; i++) s = act(s, { type: 'attendClass' });
  return s;
}

describe('enroll', () => {
  it('charges the course cost and sets enrolment', () => {
    const s0 = atCollege();
    const s = act(s0, { type: 'enroll', course: 'ged' });
    expect(s.player.cash).toBe(s0.player.cash - ged.cost);
    expect(s.player.enrolled).toBe('ged');
    expect(s.player.sessionsDone).toBe(0);
    expect(sessionsLeft(s.player)).toBe(ged.sessions);
  });

  it('must be at college', () => {
    expect(fail(atCollege({ location: 'diner' }), { type: 'enroll', course: 'ged' })).toMatch(/Riverside/);
  });

  it('rejects when prerequisites are missing, naming them', () => {
    const s = atCollege();
    const err = fail(s, { type: 'enroll', course: 'bookkeeping' });
    expect(err).toContain(COURSES.ged.name);
    expect(canEnroll(s.player, 'bookkeeping')).toBe(err);
  });

  it('rejects while already enrolled', () => {
    const s = act(atCollege(), { type: 'enroll', course: 'ged' });
    expect(fail(s, { type: 'enroll', course: 'ged' })).toMatch(/enrolled/i);
  });

  it('rejects a completed course', () => {
    const s = atCollege({ completedCourses: ['ged'] });
    expect(fail(s, { type: 'enroll', course: 'ged' })).toMatch(/already completed/i);
  });

  it('rejects when cash is short', () => {
    const s = atCollege({ cash: ged.cost - 1 });
    expect(fail(s, { type: 'enroll', course: 'ged' })).toMatch(/cash/i);
  });
});

describe('attendClass', () => {
  it('spends class hours and counts a session', () => {
    const s0 = act(atCollege(), { type: 'enroll', course: 'ged' });
    const s = act(s0, { type: 'attendClass' });
    expect(s0.player.hoursLeft - s.player.hoursLeft).toBe(B.CLASS_SESSION_HOURS);
    expect(s.player.sessionsDone).toBe(1);
    expect(s.player.enrolled).toBe('ged');
  });

  it('completes the course after the last session', () => {
    const s0 = act(atCollege(), { type: 'enroll', course: 'ged' });
    const before = eduPoints(s0.player);
    const mid = finish(s0, ged.sessions - 1);
    expect(mid.player.completedCourses).not.toContain('ged');
    const r = fail(setPlayer(mid, { hoursLeft: 0 }), { type: 'attendClass' });
    expect(r).toMatch(/hours/i);
    const done = act(mid, { type: 'attendClass' });
    expect(done.player.completedCourses).toContain('ged');
    expect(done.player.enrolled).toBeNull();
    expect(eduPoints(done.player) - before).toBe(ged.points);
  });

  it('reports completion in the message', () => {
    const mid = finish(act(atCollege(), { type: 'enroll', course: 'ged' }), ged.sessions - 1);
    const r = applyAction(mid, 'player', { type: 'attendClass' });
    expect(r.ok && r.messages.join(' ')).toContain(`You completed ${ged.name}!`);
  });

  it('is rejected when not enrolled', () => {
    expect(fail(atCollege(), { type: 'attendClass' })).toMatch(/enrolled/i);
  });

  it('is rejected with fewer hours than a session', () => {
    const s = act(atCollege(), { type: 'enroll', course: 'ged' });
    expect(fail(setPlayer(s, { hoursLeft: B.CLASS_SESSION_HOURS - 1 }), { type: 'attendClass' })).toMatch(/hours/i);
  });

  it('is rejected away from college without home computer', () => {
    const s = act(atCollege(), { type: 'enroll', course: 'ged' });
    const home = homePlace(s.player);
    expect(fail(setPlayer(s, { location: home }), { type: 'attendClass' })).toBeTruthy();
    expect(fail(setPlayer(s, { location: 'diner' }), { type: 'attendClass' })).toBeTruthy();
  });

  it('works at home with a computer', () => {
    const s = act(atCollege(), { type: 'enroll', course: 'ged' });
    const home = setPlayer(s, {
      location: homePlace(s.player),
      items: [{ uid: 1, itemId: 'computer', weeksLeft: null }],
    });
    expect(act(home, { type: 'attendClass' }).player.sessionsDone).toBe(1);
  });

  it('completing Food Safety clears it from line cook requirements', () => {
    const before = jobEligibility(newTestGame().player, 'line_cook', 1).missing.join(';');
    expect(before).toContain(COURSES.food_safety.name);
    const s = atCollege({ completedCourses: ['ged'] });
    const done = finish(act(s, { type: 'enroll', course: 'food_safety' }), COURSES.food_safety.sessions);
    const after = jobEligibility(done.player, 'line_cook', 1).missing.join(';');
    expect(after).not.toContain(COURSES.food_safety.name);
  });
});

describe('menus', () => {
  it('at your workplace Work comes before Apply, and Apply labels carry the wage', () => {
    const job = Object.values(JOBS).find((j) => j.place !== 'employment')!;
    const s = setPlayer(newTestGame(), { location: job.place, job: job.id });
    const opts = placeActions(s, 'player', job.place);
    const firstWork = opts.findIndex((o) => o.group === 'Work');
    const firstJobs = opts.findIndex((o) => o.group === 'Jobs');
    expect(firstWork).toBeGreaterThanOrEqual(0);
    expect(firstWork).toBeLessThan(firstJobs);
    for (const o of opts) {
      if (o.action.type === 'applyJob') expect(o.label).toContain(`$${JOBS[o.action.job].wage}/hr`);
    }
  });

  it('college offers enroll only for open courses (prereqs met, not completed) and attendClass', () => {
    const done: CourseId[] = ['ged'];
    const s = atCollege({ completedCourses: done });
    const opts = placeActions(s, 'player', 'college');
    const open = openCourses(s.player);
    expect(open.length).toBeGreaterThan(0);
    for (const c of Object.values(COURSES)) {
      const offered = opts.some((o) => o.action.type === 'enroll' && o.action.course === c.id);
      const isOpen = !done.includes(c.id) && c.prereqs.every((p) => done.includes(p));
      expect(offered).toBe(isOpen);
      expect(open.includes(c.id)).toBe(isOpen);
    }
    expect(opts.some((o) => o.action.type === 'attendClass')).toBe(true);
  });

  it('every apartment place offers home class only to its tenant with a computer', () => {
    for (const apt of Object.values(APARTMENTS)) {
      const base = setPlayer(newTestGame(), { apartment: apt.id, location: apt.place });
      const none = placeActions(base, 'player', apt.place);
      expect(none.some((o) => o.action.type === 'attendClass')).toBe(false);
      const pc = setPlayer(base, { items: [{ uid: 1, itemId: 'computer', weeksLeft: null }] });
      expect(placeActions(pc, 'player', apt.place).some((o) => o.action.type === 'attendClass')).toBe(true);
      // Someone else's apartment never offers it.
      const other = Object.values(APARTMENTS).find((x) => x.id !== apt.id)!;
      const away = setPlayer(pc, { apartment: other.id });
      expect(placeActions(away, 'player', apt.place).some((o) => o.action.type === 'attendClass')).toBe(false);
    }
  });
});
