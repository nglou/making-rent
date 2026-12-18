// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { renderStatus, foodLine } from './status';
import { B } from '../../content/balance';
import { money } from '../hud';
import { newTestGame, setPlayer } from '../../engine/testkit';
import { JOBS } from '../../content/jobs';
import { PLACES } from '../../content/places';
import { measureGoals } from '../../engine/goals';

describe('status screen', () => {
  it('lists job, wage and the four goal numbers against targets', () => {
    const s = setPlayer(newTestGame(), { job: 'dishwasher', cash: 500 });
    const t = renderStatus(s, () => {}).textContent!;
    expect(t).toContain(JOBS.dishwasher.name);
    expect(t).toContain(PLACES[JOBS.dishwasher.place].name);
    expect(t).toContain(money(JOBS.dishwasher.wage));
    const m = measureGoals(s.player);
    const g = s.settings.goals;
    expect(t).toContain(`${money(m.wealth)} / ${money(g.wealth)}`);
    expect(t).toContain(`${m.happiness} / ${g.happiness}`);
    expect(t).toContain(`${m.education} / ${g.education}`);
    expect(t).toContain(`${m.career} / ${g.career}`);
  });
  it('shows measured values without targets in sandbox', () => {
    const s = { ...setPlayer(newTestGame(), { cash: 500 }), phase: 'sandbox' as const };
    const t = renderStatus(s, () => {}).textContent!;
    const m = measureGoals(s.player);
    expect(t).not.toContain(` / ${money(s.settings.goals.wealth)}`);
    expect(t).not.toContain(` / ${s.settings.goals.education}`);
    expect(t).toContain(money(m.wealth));
  });
  it('shows none for no job and calls onClose', () => {
    const onClose = vi.fn();
    const el = renderStatus(newTestGame(), onClose);
    expect(el.textContent).toContain('No job');
    (el.querySelector('[data-action=close]') as HTMLElement).click();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('experience row', () => {
  it('lists every track with its hours, in data order', () => {
    const s = setPlayer(newTestGame(), { experience: { service: 120, business: 3410, tech: 0 } });
    const text = renderStatus(s, () => {}).textContent!;
    const parts = Object.keys(s.player.experience).map((k) => `${k} ${s.player.experience[k as keyof typeof s.player.experience].toLocaleString('en-US')}`);
    expect(parts.length).toBeGreaterThan(1);
    expect(text).toContain(`Experience${parts.join(' · ')}`);
  });
});

describe('rival status', () => {
  it('shows the rival summary, hidden when there is no rival or in sandbox', async () => {
    const { createNewGame } = await import('../../engine/state');
    const { GOAL_PRESETS } = await import('../../content/presets');
    const s = createNewGame({ playerName: 'T', goals: GOAL_PRESETS.normal, difficulty: 'normal', seed: 1 });
    expect(renderStatus(s, () => {}).textContent).toContain(`${s.rival!.name}'s progress`);
    expect(renderStatus({ ...s, rival: null }, () => {}).textContent).not.toContain("'s progress");
    expect(renderStatus({ ...s, phase: 'sandbox' }, () => {}).textContent).not.toContain("'s progress");
  });
});

describe('food line', () => {
  const fridge = { uid: 1, itemId: 'fridge' as const, weeksLeft: null };
  it('counts weeks of groceries and the fridge capacity', () => {
    const s = setPlayer(newTestGame(), { groceries: 2, items: [fridge] });
    expect(foodLine(s.player)).toBe(`2 weeks of groceries (fridge holds ${B.FRIDGE_CAPACITY_WEEKS})`);
    expect(renderStatus(s, () => {}).textContent).toContain(foodLine(s.player));
  });
  it('warns that groceries spoil without a fridge, and notes a diner meal', () => {
    const p = setPlayer(newTestGame(), { groceries: 1, items: [], ateThisWeek: true }).player;
    expect(foodLine(p)).toBe('1 week of groceries (no fridge: spoils at End Week), ate at the diner this week');
    expect(foodLine({ ...p, groceries: 0, ateThisWeek: false })).toBe('No groceries');
  });
});
