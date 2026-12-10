// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { App } from './app';
import { memoryStore } from '../save/storage';
import { loadGame } from '../save/save';
import { newTestGame, setPlayer } from '../engine/testkit';
import { travelHours } from '../map/path';
import { TOWN } from '../map/townMap';
import { PLACES } from '../content/places';
import type { PlaceId } from '../engine/types';

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => { resolve = r; });
  return { promise, resolve };
}

function setup(patch = {}) {
  const root = document.createElement('div');
  const store = memoryStore();
  const walks: ReturnType<typeof deferred>[] = [];
  const app = new App(root, store, {
    animateWalk: () => { const d = deferred(); walks.push(d); return d.promise; },
  });
  app.state = setPlayer(newTestGame(), patch);
  app.showTown();
  return { app, root, store, walks };
}
const target: PlaceId = 'diner';

describe('travelTo', () => {
  it('ignores a second click while walking (busy) and clears busy afterwards', async () => {
    const { app, walks } = setup();
    const start = app.state!.player;
    const cost = travelHours(TOWN, start.location, target, 1);
    const first = app.travelTo(target);
    await app.travelTo(target);
    expect(app.busy).toBe(true);
    expect(app.state!.player.hoursLeft).toBe(start.hoursLeft - cost);
    expect(walks.length).toBe(1);
    walks[0].resolve();
    await first;
    expect(app.busy).toBe(false);
  });

  it('saves before the animation resolves', async () => {
    const { app, store, walks } = setup();
    const p = app.travelTo(target);
    const saved = loadGame(store);
    expect(saved.kind === 'ok' && saved.state.player.location).toBe(target);
    walks[0].resolve();
    await p;
  });

  it('logs arrival at the destination after the walk', async () => {
    const { app, root, walks } = setup();
    const p = app.travelTo(target);
    walks[0].resolve();
    await p;
    expect(root.textContent).toContain(`You arrive at ${PLACES[target].name}`);
  });

  it('prompts to end the week when hours are short and leaves state unchanged', async () => {
    const { app, root, walks } = setup({ hoursLeft: 0 });
    const before = JSON.stringify(app.state);
    await app.travelTo(target);
    expect(JSON.stringify(app.state)).toBe(before);
    expect(walks.length).toBe(0);
    expect(app.busy).toBe(false);
    expect(root.textContent).toContain('Not enough hours to get there. End the week?');
    expect(root.querySelector('[data-action=prompt-end-week]')).not.toBeNull();
    (root.querySelector('[data-action=prompt-cancel]') as HTMLElement).click();
    expect(root.textContent).not.toContain('Not enough hours to get there');
  });

  it('shows the location stub when already there', async () => {
    const { app, root, walks } = setup();
    await app.travelTo(app.state!.player.location);
    expect(walks.length).toBe(0);
    expect(root.textContent).toContain('You arrive at');
  });
});

describe('app hardening', () => {
  it('says "Saving is off" exactly once', () => {
    const root = document.createElement('div');
    const app = new App(root, null);
    app.state = setPlayer(newTestGame(), { location: 'diner', cash: 100 });
    app.showTown();
    app.dispatch({ type: 'eatMeal' });
    app.dispatch({ type: 'eatMeal' });
    expect(root.textContent!.split('Saving is off').length - 1).toBe(1);
  });

  it('End Week in the not-enough-hours prompt calls app.endWeek', async () => {
    const { app, root } = setup({ hoursLeft: 0 });
    let calls = 0;
    app.endWeek = async () => { calls++; };
    await app.travelTo(target);
    (root.querySelector('[data-action=prompt-end-week]') as HTMLElement).click();
    expect(calls).toBe(1);
  });

  it('ignores dispatch while busy', () => {
    const { app } = setup({ location: 'diner', cash: 100 });
    app.busy = true;
    expect(app.dispatch({ type: 'eatMeal' })).toBe(false);
    expect(app.state!.player.cash).toBe(100);
  });

  it('a rejected walk is logged and clears busy', async () => {
    const root = document.createElement('div');
    const app = new App(root, memoryStore(), { animateWalk: () => Promise.reject(new Error('boom')) });
    app.state = newTestGame();
    app.showTown();
    await app.walkTo(target);
    expect(app.busy).toBe(false);
    expect(root.textContent).toContain('boom');
  });
});
