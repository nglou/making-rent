// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { renderLocation } from './location';
import { newTestGame, setPlayer } from '../../engine/testkit';
import { money } from '../hud';
import { B } from '../../content/balance';
import { JOBS } from '../../content/jobs';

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

  it('disabled buttons are disabled and show the reason', () => {
    const el = renderLocation(state({ location: 'employment' }), 'employment', on());
    const btn = el.querySelector('[data-type=applyJob][data-job=line_cook]') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.textContent).toMatch(/Food Safety/);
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

  it('a place with no menu or panel is closed for renovation', () => {
    const el = renderLocation(state({ location: 'college' }), 'college', on());
    expect(el.textContent).toContain('Closed for renovation');
  });
});
