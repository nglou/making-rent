// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { renderStatus } from './status';
import { money } from '../hud';
import { newTestGame, setPlayer } from '../../engine/testkit';
import { JOBS } from '../../content/jobs';
import { measureGoals } from '../../engine/goals';

describe('status screen', () => {
  it('lists job, wage and the four goal numbers against targets', () => {
    const s = setPlayer(newTestGame(), { job: 'dishwasher', cash: 500 });
    const t = renderStatus(s, () => {}).textContent!;
    expect(t).toContain(JOBS.dishwasher.name);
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
