// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { App } from './app';
import { memoryStore } from '../save/storage';
import { loadGame, saveGame } from '../save/save';
import { newTestGame, setPlayer } from '../engine/testkit';
import { createNewGame } from '../engine/state';
import { ITEMS } from '../content/items';
import { PLACES } from '../content/places';
import { RIVAL_NAME } from '../content/characters';
import type { GameState } from '../engine/types';

const ZERO = { wealth: 0, happiness: 0, education: 0, career: 0 };

function setup(state: GameState = newTestGame(), store = memoryStore() as ReturnType<typeof memoryStore> | null) {
  const root = document.createElement('div');
  const app = new App(root, store);
  app.state = state;
  app.showTown();
  return { app, root, store };
}
const click = (root: HTMLElement, action: string) => (root.querySelector(`[data-action=${action}]`) as HTMLElement).click();
const saved = (store: ReturnType<typeof memoryStore>) => {
  const l = loadGame(store);
  return l.kind === 'ok' ? l.state : null;
};
const won = (): GameState => {
  const s = newTestGame();
  s.settings.goals = ZERO;
  return s;
};
const lost = (): GameState => {
  const s = createNewGame({ playerName: 'T', goals: { ...ZERO, wealth: 1000 }, difficulty: 'normal', seed: 3 });
  s.player.cash = 0; s.player.savings = 0;
  s.rival!.cash = 1_000_000;
  return s;
};

describe('end week flow', () => {
  it('is ignored while busy', () => {
    const { app, store } = setup();
    app.busy = true;
    app.endWeek();
    expect(app.state!.week).toBe(1);
    expect(saved(store!)).toBeNull();
  });

  it('advances the week, saves, and summarises messages and the sale', () => {
    const { app, root, store } = setup();
    app.endWeek();
    expect(app.state!.week).toBe(2);
    expect(saved(store!)!.week).toBe(2);
    const sale = app.state!.sale;
    const text = root.textContent!;
    expect(text).toContain('Week 1');
    expect(text).toContain('You went hungry');
    expect(text).toContain(
      `This week's sale: ${ITEMS[sale.itemId].name} ${Math.round(sale.pct * 100)}% off at ${PLACES[ITEMS[sale.itemId].shop].name}`);
    click(root, 'close-summary');
    expect(root.querySelector('.town')).not.toBeNull();
  });

  it('a won game shows Retire and Keep living after the summary', () => {
    const { app, root } = setup(won());
    app.endWeek();
    click(root, 'close-summary');
    expect(root.textContent).toContain('You made it!');
    expect(root.querySelector('[data-action=retire]')).not.toBeNull();
    expect(root.querySelector('[data-action=keep-living]')).not.toBeNull();
  });

  it('Keep living goes to sandbox with no rival, saved, back in town', () => {
    const { app, root, store } = setup(won());
    app.endWeek();
    click(root, 'close-summary');
    click(root, 'keep-living');
    expect(app.state!.phase).toBe('sandbox');
    expect(app.state!.rival).toBeNull();
    const s = saved(store!)!;
    expect(s.phase).toBe('sandbox');
    expect(s.rival).toBeNull();
    expect(root.querySelector('.town')).not.toBeNull();
  });

  it('Retire shows a final summary, then clears the save and returns to the title', () => {
    const { app, root, store } = setup(won());
    app.endWeek();
    click(root, 'close-summary');
    click(root, 'retire');
    expect(root.textContent).toContain('Weeks played');
    expect(root.textContent).toContain('Net worth');
    click(root, 'to-title');
    expect(saved(store!)).toBeNull();
    expect(root.textContent).toContain('Making Rent');
    expect(root.querySelector('[data-action=continue]')).toBeNull();
  });

  it('a lost game names the rival and offers New game and Keep living anyway', () => {
    const { app, root } = setup(lost());
    app.endWeek();
    click(root, 'close-summary');
    expect(root.textContent).toContain(`${RIVAL_NAME} got there first.`);
    expect(root.querySelector('[data-action=new-game]')).not.toBeNull();
    click(root, 'keep-living');
    expect(app.state!.phase).toBe('sandbox');
    expect(app.state!.rival).toBeNull();
  });

  it('Continue on a saved won game shows the end screen', () => {
    const store = memoryStore();
    const s = won();
    s.phase = 'won';
    saveGame(store, s);
    const root = document.createElement('div');
    new App(root, store).start();
    click(root, 'continue');
    expect(root.textContent).toContain('You made it!');
  });
});

describe('location flow', () => {
  it('buttons act and the screen re-renders with the result', async () => {
    const s = setPlayer(newTestGame(), { location: 'diner', cash: 100 });
    const { app, root } = setup(s);
    app.showLocation('diner');
    click(root, 'leave');
    expect(root.querySelector('.town')).not.toBeNull();
    app.showLocation('diner');
    (root.querySelector('[data-type=eatMeal]') as HTMLElement).click();
    expect(root.textContent).toContain('You ate a meal');
    expect(app.state!.player.hoursLeft).toBeLessThan(60);
    expect(root.querySelector('.location')).not.toBeNull();
  });
});
