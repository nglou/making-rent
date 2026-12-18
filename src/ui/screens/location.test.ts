// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { renderLocation, INFO_PANELS } from './location';
import { MENU_BUILDERS } from '../../engine/placeActions';
import { PLACES } from '../../content/places';
import { COURSES } from '../../content/courses';
import type { CourseId, PlaceId } from '../../engine/types';
import { newTestGame, setPlayer } from '../../engine/testkit';
import { money } from '../hud';
import { B } from '../../content/balance';
import { JOBS } from '../../content/jobs';
import { PROPERTIES } from '../../content/properties';
import { ITEMS } from '../../content/items';
import { APARTMENT_TIER } from '../../content/apartments';
import { resaleValue } from '../../engine/actor';

const on = () => ({ action: vi.fn(), leave: vi.fn() });
const state = (patch = {}) => setPlayer(newTestGame(), { cash: 100, ...patch });

describe('location screen', () => {
  it('diner button shows the price and dispatches eatMeal', () => {
    const cb = on();
    const el = renderLocation(state({ location: 'diner' }), 'diner', cb);
    const btn = el.querySelector('[data-type=eatMeal]') as HTMLElement;
    expect(btn.textContent).toContain(money(B.DINER_MEAL_PRICE));
    btn.click();
    expect(cb.action).toHaveBeenCalledWith({ type: 'eatMeal' });
  });

  it('Leave calls on.leave', () => {
    const cb = on();
    const el = renderLocation(state({ location: 'diner' }), 'diner', cb);
    (el.querySelector('[data-action=leave]') as HTMLElement).click();
    expect(cb.leave).toHaveBeenCalled();
  });

  it('employment lists every job with a checklist mark', () => {
    const el = renderLocation(state({ location: 'employment' }), 'employment', on());
    expect(el.querySelectorAll('.job-row').length).toBe(Object.keys(JOBS).length);
    expect(el.textContent).toContain('✓');
    expect(el.textContent).toContain('✗');
  });

  it('employment rows and Apply buttons name each employer', () => {
    const el = renderLocation(state({ location: 'employment' }), 'employment', on());
    for (const j of Object.values(JOBS)) {
      const employer = PLACES[j.place].name;
      expect(el.querySelector(`.job-row[data-job=${j.id}]`)!.textContent).toContain(employer);
      expect(el.querySelector(`[data-type=applyJob][data-job=${j.id}]`)!.textContent).toContain(employer);
    }
  });

  it('disabled buttons are disabled and show the reason', () => {
    const el = renderLocation(state({ location: 'college' }), 'college', on());
    const btn = el.querySelector('[data-type=attendClass]') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.querySelector('.reason')!.textContent).toMatch(/enrolled/i);
    expect(btn.title).toMatch(/enrolled/i);
  });

  it('Quit job asks for confirmation before quitting', () => {
    const cb = on();
    const el = renderLocation(state({ location: 'diner', job: 'dishwasher' }), 'diner', cb);
    const btn = el.querySelector('[data-type=quitJob]') as HTMLButtonElement;
    expect(btn.classList.contains('danger')).toBe(true);
    // Quit sits in the job panel, apart from the Work buttons; Leave sits in the title row.
    expect(btn.closest('.info-panel.workplace')).not.toBeNull();
    expect(el.querySelector('.location-actions [data-type=quitJob]')).toBeNull();
    expect(el.querySelector('.place-title [data-action=leave]')).not.toBeNull();
    const spy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    btn.click();
    expect(cb.action).not.toHaveBeenCalled();
    spy.mockReturnValue(true);
    btn.click();
    expect(cb.action).toHaveBeenCalledWith({ type: 'quitJob' });
    spy.mockRestore();
  });

  it('employment Apply buttons leave requirements to the job list (tooltip only)', () => {
    const el = renderLocation(state({ location: 'employment' }), 'employment', on());
    const btn = el.querySelector('[data-type=applyJob][data-job=line_cook]') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.querySelector('.reason')).toBeNull();
    expect(btn.title).toMatch(/Food Safety/);
    expect(el.querySelector('.job-row[data-job=line_cook]')!.textContent).toMatch(/Food Safety/);
  });

  it('a workplace shows job, wage and hours worked', () => {
    const el = renderLocation(state({ location: 'diner', job: 'dishwasher', workedThisWeek: 7 }), 'diner', on());
    expect(el.textContent).toContain(JOBS.dishwasher.name);
    expect(el.textContent).toContain(money(JOBS.dishwasher.wage));
    expect(el.textContent).toContain('Hours worked this week: 7');
  });

  it('home shows groceries and next rent', () => {
    const el = renderLocation(state({ location: 'apt_room', groceries: 1 }), 'apt_room', on());
    expect(el.textContent).toContain('Groceries: 1');
    expect(el.textContent).toContain('Next rent');
  });

  it('a place with no menu, panel or jobs is closed for renovation', () => {
    // Every place now has a menu, so blank one out temporarily to exercise the closed branch.
    const closed: PlaceId = 'realty';
    const menu = MENU_BUILDERS[closed];
    const panel = INFO_PANELS[closed];
    delete MENU_BUILDERS[closed];
    delete INFO_PANELS[closed];
    let el: HTMLElement;
    try { el = renderLocation(state({ location: closed }), closed, on()); } finally { MENU_BUILDERS[closed] = menu; INFO_PANELS[closed] = panel; }
    expect(el.textContent).toContain('Closed for renovation');
  });

  it('college lists only the next courses: completed and locked ones are hidden', () => {
    const done: CourseId[] = ['ged'];
    const el = renderLocation(state({ location: 'college', completedCourses: done }), 'college', on());
    expect(el.textContent).not.toContain('Closed');
    for (const c of Object.values(COURSES)) {
      const open = !done.includes(c.id) && c.prereqs.every((p) => done.includes(p));
      const row = el.querySelector(`[data-course=${c.id}]`);
      const btn = el.querySelector(`[data-type=enroll][data-course=${c.id}]`);
      if (open) {
        expect(row!.textContent).toContain('available');
        expect(btn).not.toBeNull();
      } else {
        expect(row).toBeNull();
        expect(btn).toBeNull();
      }
    }
  });

  it('college says so when every course is done', () => {
    const all = Object.keys(COURSES) as CourseId[];
    const el = renderLocation(state({ location: 'college', completedCourses: all }), 'college', on());
    expect(el.querySelectorAll('.course-row').length).toBe(0);
    expect(el.querySelector('[data-type=enroll]')).toBeNull();
    expect(el.textContent).toContain('completed every course');
  });

  it('college panel shows progress for the enrolled course and ged available at start', () => {
    const fresh = renderLocation(state({ location: 'college' }), 'college', on());
    expect(fresh.querySelector('[data-course=ged]')!.textContent).toContain('available');
    expect(fresh.querySelector('[data-course=bookkeeping]')).toBeNull();
    const el = renderLocation(
      state({ location: 'college', enrolled: 'ged', sessionsDone: 1 }), 'college', on());
    expect(el.querySelector('[data-course=ged]')!.textContent).toContain(`enrolled 1/${COURSES.ged.sessions}`);
  });
});

describe('bank and realty panels', () => {
  it('bank panel shows cash, savings, loan and limit', () => {
    const el = renderLocation(state({ location: 'bank', cash: 123, savings: 456, loan: 78 }), 'bank', on());
    const t = el.querySelector('.info-panel.bank')!.textContent!;
    for (const n of [123, 456, 78, B.LOAN_MAX_NO_JOB]) expect(t).toContain(money(n));
  });

  it('realty is locked below the net-worth threshold, formatted from B', () => {
    const el = renderLocation(state({ location: 'realty', cash: 100, items: [] }), 'realty', on());
    expect(el.querySelector('.info-panel.realty')!.textContent).toContain(money(B.REAL_ESTATE_UNLOCK_NET_WORTH));
    expect(el.querySelector('[data-property]')).toBeNull();
  });

  it('realty lists properties once unlocked', () => {
    const el = renderLocation(state({ location: 'realty', cash: B.REAL_ESTATE_UNLOCK_NET_WORTH, items: [] }), 'realty', on());
    expect(el.querySelectorAll('[data-property]').length).toBeGreaterThan(0);
  });

  it('marks sandbox properties in the realty panel', () => {
    const el = renderLocation(state({ location: 'realty', cash: B.REAL_ESTATE_UNLOCK_NET_WORTH, items: [] }), 'realty', on());
    const sandbox = Object.values(PROPERTIES).filter((p) => p.sandbox);
    expect(sandbox.length).toBeGreaterThan(0);
    for (const p of sandbox) expect(el.querySelector(`[data-property=${p.id}]`)!.textContent).toContain('for after you win');
    for (const p of Object.values(PROPERTIES).filter((q) => !q.sandbox)) {
      expect(el.querySelector(`[data-property=${p.id}]`)!.textContent).not.toContain('for after you win');
    }
  });

  it('pawn panel explains the rate and that luxuries hold value', () => {
    const el = renderLocation(state({ location: 'pawn' }), 'pawn', on());
    expect(el.querySelector('.info-panel.pawn')!.textContent).toContain(
      `The pawn shop buys most things at ${Math.round(B.PAWN_SELL_RATE * 100)}% of their price; some luxury items hold more of their value.`);
  });
});

describe('shop rows show luxury value', () => {
  it('tags each item from data, only where they apply', () => {
    const shops = [...new Set(Object.values(ITEMS).map((i) => i.shop))];
    let tagged = 0;
    for (const shop of shops) {
      const el = renderLocation(state({ location: shop }), shop, on());
      for (const i of Object.values(ITEMS).filter((x) => x.shop === shop)) {
        const t = el.querySelector(`[data-item=${i.id}]`)!.textContent!;
        const hours = `+${i.bonusHours} hrs/wk`;
        const resells = `resells for ${money(resaleValue(i.id))}`;
        const tier = `${i.minApartment ? APARTMENT_TIER[i.minApartment] : ''} or better`;
        expect(t.includes(hours)).toBe(!!i.bonusHours);
        expect(t.includes(resells)).toBe(i.resale !== undefined && i.resale > B.PAWN_SELL_RATE);
        expect(t.includes(tier)).toBe(!!i.minApartment);
        if (i.bonusHours || i.minApartment) tagged++;
      }
    }
    expect(tagged).toBeGreaterThan(0);
  });
});
