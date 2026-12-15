// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { App } from './app';
import { memoryStore } from '../save/storage';
import { loadGame } from '../save/save';
import { newTestGame } from '../engine/testkit';
import { PLACES } from '../content/places';
import { HOW_TO_PLAY } from '../content/help';

function setup(store: ReturnType<typeof memoryStore> | null = memoryStore()) {
  const root = document.createElement('div');
  document.body.replaceChildren(root);
  const app = new App(root, store, { animateWalk: () => Promise.resolve() });
  app.state = newTestGame();
  app.showTown();
  const click = (action: string) => (root.querySelector(`[data-action="${action}"]`) as HTMLElement).click();
  const key = (k: string, init: KeyboardEventInit = {}) => app.onKey(new KeyboardEvent('keydown', { key: k, ...init }));
  return { app, root, store, click, key };
}

afterEach(() => { vi.restoreAllMocks(); });

describe('menu bar in the game', () => {
  it('is on the town and location screens', async () => {
    const { app, root } = setup();
    expect(root.querySelector('.town .menubar')).not.toBeNull();
    await app.travelTo('diner');
    expect(root.querySelector('.location .menubar')).not.toBeNull();
  });

  it('Quit to Main Menu shows the title with Continue, and the save is kept', async () => {
    const { app, root, store, click } = setup();
    await app.travelTo('diner');
    click('menu-game');
    click('menu-quit');
    expect(app.state).toBeNull();
    expect(root.querySelector('.title [data-action="continue"]')).not.toBeNull();
    const saved = loadGame(store);
    expect(saved.kind === 'ok' && saved.state.player.location).toBe('diner');
  });

  it('Quit asks first when saving is off, and stays put on Cancel', () => {
    const { app, root, click } = setup(null);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    click('menu-game');
    click('menu-quit');
    expect(confirm).toHaveBeenCalledOnce();
    expect(app.state).not.toBeNull();
    expect(root.querySelector('.town')).not.toBeNull();
  });

  it('New Game with saving off asks, and stays put on Cancel', () => {
    const { app, root, click } = setup(null);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    click('menu-game');
    click('menu-new-game');
    expect(confirm).toHaveBeenCalledOnce();
    expect(app.state).not.toBeNull();
    expect(root.querySelector('.new-game')).toBeNull();
  });

  it('Quit asks when a save has failed', () => {
    const store = memoryStore();
    const { app, root, click } = setup(store);
    store.setItem = () => { throw new Error('full'); };
    app.state!.week += 0;
    app.showTown();
    (app as unknown as { persist(): void }).persist();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    click('menu-game');
    click('menu-quit');
    expect(confirm).toHaveBeenCalledOnce();
    expect(app.state).not.toBeNull();
    expect(root.querySelector('.town')).not.toBeNull();
  });

  it('New Game asks first, then opens the new-game screen', () => {
    const { root, click } = setup();
    vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    click('menu-game');
    click('menu-new-game');
    expect(root.querySelector('.town')).not.toBeNull();
    click('menu-game');
    click('menu-new-game');
    expect(root.querySelector('.new-game')).not.toBeNull();
  });

  it('View > Status opens over a location screen too', async () => {
    const { app, root, click } = setup();
    await app.travelTo('diner');
    click('menu-view');
    click('menu-status');
    expect(root.querySelector('.location .modal')).not.toBeNull();
  });

  it('Help opens How to Play; tabs switch topic; Close removes it', () => {
    const { root, click } = setup();
    click('menu-help');
    click('menu-help-howto');
    expect(root.querySelector('[data-help="howto"]')!.textContent).toContain(HOW_TO_PLAY[0].title);
    (root.querySelector('[data-topic="places"]') as HTMLElement).click();
    expect(root.querySelector('[data-help="places"]')!.textContent).toContain(PLACES.diner.name);
    click('help-close');
    expect(root.querySelector('.modal')).toBeNull();
  });

  it('shows the save status only when saving is off', () => {
    expect(setup().root.querySelector('.menubar-status')!.textContent).toBe('');
    expect(setup(null).root.querySelector('.menubar')!.textContent).toContain('Saving off');
  });
});

describe('keyboard shortcuts', () => {
  it('F1 opens help, Esc closes it, then Esc leaves a building', async () => {
    const { app, root, key } = setup();
    await app.travelTo('diner');
    key('F1');
    expect(root.querySelector('.help')).not.toBeNull();
    key('Escape');
    expect(root.querySelector('.help')).toBeNull();
    expect(root.querySelector('.location')).not.toBeNull();
    key('Escape');
    expect(root.querySelector('.town')).not.toBeNull();
  });

  it('S opens Status; Alt+G opens the Game menu and Esc closes it', () => {
    const { root, key } = setup();
    key('s');
    expect(root.querySelector('.modal')).not.toBeNull();
    key('Escape');
    expect(root.querySelector('.modal')).toBeNull();
    key('g', { altKey: true });
    expect(root.querySelector('[data-menu="game"]')!.classList.contains('open')).toBe(true);
    key('Escape');
    expect(root.querySelector('.menu-group.open')).toBeNull();
  });

  it('Alt+G does not open a menu under an open modal', () => {
    const { root, key } = setup();
    key('s');
    key('g', { altKey: true });
    expect(root.querySelector('.menu-group.open')).toBeNull();
  });

  it('shortcuts do nothing outside a game or while busy', () => {
    const { app, root, key } = setup();
    app.busy = true;
    key('F1');
    expect(root.querySelector('.help')).toBeNull();
    app.busy = false;
    app.quitToMenu();
    key('F1');
    expect(root.querySelector('.help')).toBeNull();
  });
});
