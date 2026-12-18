// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { renderHud, renderGoalsPanel } from './hud';
import { newTestGame, setPlayer } from '../engine/testkit';
import { addItem } from '../engine/actor';
import { createNewGame } from '../engine/state';
import { GOAL_PRESETS } from '../content/presets';
import { B } from '../content/balance';
import { ITEMS } from '../content/items';

describe('HUD', () => {
  it('shows week, hours bar, formatted cash and rent countdown', () => {
    const s = setPlayer(newTestGame(), { cash: 1240, hoursLeft: 37, rentDueWeek: 3 });
    const el = renderHud({ ...s, week: 1 });
    expect(el.textContent).toContain('WEEK 1');
    expect(el.textContent).toContain(`37h/${B.WEEK_HOURS}`);
    expect(el.textContent).toContain('$1,240');
    expect(el.textContent).toContain('Rent due in 2 wk');
  });
  it('counts bonus hours from owned items in the weekly maximum', () => {
    const item = Object.values(ITEMS).find((i) => i.bonusHours)!;
    const s = newTestGame();
    addItem(s.player, item.id);
    const max = B.WEEK_HOURS + item.bonusHours!;
    const el = renderHud(setPlayer(s, { hoursLeft: max }));
    expect(el.textContent).toContain(`${max}h/${max}`);
    expect((el.querySelector('.bar-fill') as HTMLElement).getAttribute('style')).toContain('width:100%');
  });
  it('shows Rent OVERDUE once a payment was missed', () => {
    const s = setPlayer(newTestGame(), { rentMissed: 1, rentDueWeek: 2 });
    expect(renderHud({ ...s, week: 2 }).textContent).toContain('Rent OVERDUE');
  });
  it('shows HUNGRY only when hungry', () => {
    expect(renderHud(setPlayer(newTestGame(), { hungry: false })).textContent).not.toContain('HUNGRY');
    expect(renderHud(setPlayer(newTestGame(), { hungry: true })).textContent).toContain('HUNGRY');
  });
  it('shows SANDBOX only in sandbox phase', () => {
    const s = newTestGame();
    expect(renderHud(s).textContent).not.toContain('SANDBOX');
    expect(renderHud({ ...s, phase: 'sandbox' }).textContent).toContain('SANDBOX');
  });
});

describe('Pager button', () => {
  it('shows only when a pager is owned and a handler is given, and calls the handler', () => {
    const s = newTestGame();
    expect(renderHud(s, { onPager() {} }).querySelector('[data-action=pager]')).toBeNull();
    addItem(s.player, 'pager');
    expect(renderHud(s).querySelector('[data-action=pager]')).toBeNull();
    let n = 0;
    const btn = renderHud(s, { onPager: () => { n++; } }).querySelector('[data-action=pager]') as HTMLElement;
    btn.click();
    expect(n).toBe(1);
  });
});

describe('goals panel', () => {
  it('has four goal rows and the End Week and Status buttons', () => {
    const el = renderGoalsPanel(newTestGame());
    expect(el.querySelectorAll('[data-goal]').length).toBe(4);
    expect(el.querySelector('[data-action=end-week]')).not.toBeNull();
    expect(el.querySelector('[data-action=status]')).not.toBeNull();
  });
  it('hides goal bars in sandbox but keeps the buttons', () => {
    const el = renderGoalsPanel({ ...newTestGame(), phase: 'sandbox' });
    expect(el.querySelectorAll('[data-goal]').length).toBe(0);
    expect(el.querySelector('[data-action=end-week]')).not.toBeNull();
    expect(el.querySelector('[data-action=status]')).not.toBeNull();
  });
});

describe('rival bars', () => {
  it('shows a rival bar per goal beside the player, hidden with no rival or in sandbox', () => {
    const s = createNewGame({ playerName: 'T', goals: GOAL_PRESETS.normal, difficulty: 'normal', seed: 1 });
    const el = renderGoalsPanel(s);
    expect(el.querySelectorAll('.rival-bar').length).toBe(4);
    expect(renderGoalsPanel({ ...s, rival: null }).querySelector('.rival-bar')).toBeNull();
    expect(renderGoalsPanel({ ...s, phase: 'sandbox' }).querySelector('.rival-bar')).toBeNull();
  });
});
