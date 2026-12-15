// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { renderStatus } from './status';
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
  it('shows none for no job and calls onClose', () => {
    const onClose = vi.fn();
    const el = renderStatus(newTestGame(), onClose);
    expect(el.textContent).toContain('No job');
    (el.querySelector('[data-action=close]') as HTMLElement).click();
    expect(onClose).toHaveBeenCalledTimes(1);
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
