// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { renderMenuBar, type MenuHandlers } from './menuBar';
import { HELP_TOPICS } from './screens/help';

function setup(busy = false) {
  const on: MenuHandlers = {
    newGame: vi.fn(), quit: vi.fn(), town: vi.fn(), status: vi.fn(), help: vi.fn(), isBusy: () => busy,
  };
  const bar = renderMenuBar(on, 'Saved ✓');
  document.body.replaceChildren(bar.el);
  const click = (action: string) => (bar.el.querySelector(`[data-action="${action}"]`) as HTMLElement).click();
  return { on, bar, click };
}

describe('menu bar', () => {
  it('opens a menu on click, runs the item and closes', () => {
    const { on, bar, click } = setup();
    click('menu-game');
    expect(bar.isOpen()).toBe(true);
    expect(bar.el.querySelector('[data-menu="game"]')!.classList.contains('open')).toBe(true);
    click('menu-quit');
    expect(on.quit).toHaveBeenCalledOnce();
    expect(bar.isOpen()).toBe(false);
  });

  it('clicking the open title again, or outside the bar, closes it', () => {
    const { bar, click } = setup();
    click('menu-view');
    click('menu-view');
    expect(bar.isOpen()).toBe(false);
    click('menu-view');
    document.body.append(document.createElement('div'));
    (document.body.lastElementChild as HTMLElement).click();
    expect(bar.isOpen()).toBe(false);
  });

  it('opening one menu closes the other', () => {
    const { bar, click } = setup();
    click('menu-game');
    click('menu-help');
    expect(bar.el.querySelectorAll('.menu-group.open').length).toBe(1);
    expect(bar.el.querySelector('[data-menu="help"]')!.classList.contains('open')).toBe(true);
  });

  it('Help has one item per help topic and passes the topic', () => {
    const { on, click } = setup();
    for (const t of HELP_TOPICS) click(`menu-help-${t.id}`);
    expect((on.help as ReturnType<typeof vi.fn>).mock.calls.map((c) => c[0])).toEqual(HELP_TOPICS.map((t) => t.id));
  });

  it('does not open while the app is busy', () => {
    const { bar, click } = setup(true);
    click('menu-game');
    expect(bar.isOpen()).toBe(false);
  });

  it('shows and updates the save status', () => {
    const { bar } = setup();
    expect(bar.el.textContent).toContain('Saved ✓');
    bar.setStatus('Saving off');
    expect(bar.el.textContent).toContain('Saving off');
  });
});
