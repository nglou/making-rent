// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { renderNewGame } from './newGame';
import { GOAL_PRESETS } from '../../content/presets';
import { JOBS } from '../../content/jobs';
import { COURSES } from '../../content/courses';
import type { NewGameOptions } from '../../engine/types';

function setup() {
  const onStart = vi.fn<(o: NewGameOptions) => void>();
  const el = renderNewGame({ onStart, onBack: () => {}, seed: () => 42 });
  const q = (s: string) => el.querySelector(s) as HTMLInputElement;
  const start = () => (el.querySelector('[data-action=start]') as HTMLElement).click();
  return { el, q, start, onStart };
}

describe('new game screen', () => {
  it('Normal is the default', () => {
    const { q, start, onStart } = setup();
    expect(Number(q('[name=wealth]').value)).toBe(GOAL_PRESETS.normal.wealth);
    start();
    const o = onStart.mock.calls[0][0];
    expect(o.goals).toEqual(GOAL_PRESETS.normal);
    expect(o.difficulty).toBe('normal');
    expect(o.seed).toBe(42);
  });
  it('Long then Start passes GOAL_PRESETS.long', () => {
    const { el, start, onStart } = setup();
    (el.querySelector('[data-preset=long]') as HTMLElement).click();
    start();
    expect(onStart.mock.calls[0][0].goals).toEqual(GOAL_PRESETS.long);
  });
  it('blank name -> You; long names are trimmed and capped', () => {
    const a = setup();
    a.q('[name=name]').value = '   ';
    a.start();
    expect(a.onStart.mock.calls[0][0].playerName).toBe('You');
    const b = setup();
    b.q('[name=name]').value = '  ' + 'x'.repeat(30);
    b.start();
    expect(b.onStart.mock.calls[0][0].playerName).toBe('x'.repeat(16));
  });
  it('clamps career and happiness to their maxima', () => {
    const { q, start, onStart } = setup();
    q('[name=career]').value = '9';
    q('[name=happiness]').value = '500';
    q('[name=education]').value = '99999';
    start();
    const g = onStart.mock.calls[0][0].goals;
    expect(g.career).toBe(Math.max(...Object.values(JOBS).map((j) => j.rank)));
    expect(g.happiness).toBe(100);
    expect(g.education).toBe(Object.values(COURSES).reduce((n, c) => n + c.points, 0));
  });
  it('Hard is passed through', () => {
    const { el, start, onStart } = setup();
    // Detached radios are not grouped in happy-dom, so uncheck the default by hand.
    (el.querySelector('input[value=normal]') as HTMLInputElement).checked = false;
    (el.querySelector('input[value=hard]') as HTMLInputElement).checked = true;
    start();
    expect(onStart.mock.calls[0][0].difficulty).toBe('hard');
  });
});
