// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { renderTitle } from './title';
import { newTestGame } from '../../engine/testkit';
import type { LoadResult } from '../../save/save';

const mk = (load: LoadResult, savingOff = false, cbs: { c?: () => void; n?: () => void } = {}) =>
  renderTitle({ load, savingOff, onContinue: cbs.c ?? (() => {}), onNewGame: cbs.n ?? (() => {}) });
const has = (el: HTMLElement, a: string) => !!el.querySelector(`[data-action=${a}]`);

describe('title screen', () => {
  it('shows the name and hides Continue without a save', () => {
    const el = mk({ kind: 'none' });
    expect(el.textContent).toContain('Making Rent');
    expect(has(el, 'continue')).toBe(false);
    expect(has(el, 'new')).toBe(true);
  });
  it('shows Continue for ok', () => {
    expect(has(mk({ kind: 'ok', state: newTestGame() }), 'continue')).toBe(true);
  });
  it('corrupt and incompatible show the notice', () => {
    expect(mk({ kind: 'corrupt' }).textContent).toContain("couldn't be loaded");
    expect(mk({ kind: 'incompatible', version: 2 }).textContent).toContain("couldn't be loaded");
    expect(has(mk({ kind: 'corrupt' }), 'continue')).toBe(false);
  });
  it('savingOff shows the notice', () => {
    expect(mk({ kind: 'none' }, true).textContent).toContain('Saving is off in this browser');
  });
  it('New Game confirms only when a save exists', () => {
    const n = vi.fn();
    const spy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    (mk({ kind: 'none' }, false, { n }).querySelector('[data-action=new]') as HTMLElement).click();
    expect(spy).not.toHaveBeenCalled();
    expect(n).toHaveBeenCalledTimes(1);
    const el = mk({ kind: 'ok', state: newTestGame() }, false, { n });
    (el.querySelector('[data-action=new]') as HTMLElement).click();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(n).toHaveBeenCalledTimes(1);
    spy.mockReturnValue(true);
    (el.querySelector('[data-action=new]') as HTMLElement).click();
    expect(n).toHaveBeenCalledTimes(2);
    spy.mockRestore();
  });
});
