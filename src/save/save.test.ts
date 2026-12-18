import { describe, it, expect } from 'vitest';
import { SAVE_KEY, SAVE_VERSION, clearSave, loadGame, saveGame } from './save';
import { memoryStore, type KeyValueStore } from './storage';
import { newTestGame } from '../engine/testkit';
import { applyAction } from '../engine/actions';
import { createNewGame } from '../engine/state';
import { endWeek } from '../engine/week';
import { runBotWeek, PROXY_STYLE, DIFFICULTY_STYLES } from '../ai/bot';
import fixture from './fixtures/v1-midgame-long.json';

// Fixture src/save/fixtures/v1-midgame-long.json: a real v1.0.0 save (seed 42, the v1.0 Long preset
// {150000, 85, 70, 5}, with a rival), both actors played by the bot for 45 weeks. Made by checking out the
// v1.0.0 tag in a temporary git worktree, running a small vite-node script there (createNewGame, then 45 x
// runBotWeek for player and rival + endWeek), and writing { version: 1, savedAt, state } as saveGame does.
describe('frozen v1.0 mid-game save', () => {
  it('loads, keeps its goals, and plays 20 more weeks without an illegal action', () => {
    const store = memoryStore();
    store.setItem(SAVE_KEY, JSON.stringify(fixture));
    const r = loadGame(store);
    expect(r.kind).toBe('ok');
    if (r.kind !== 'ok') return;
    expect(r.state.settings.goals).toEqual({ wealth: 150000, happiness: 85, education: 70, career: 5 });
    expect(r.state.rival).not.toBeNull();
    let s = r.state;
    let illegal = 0;
    for (let w = 0; w < 20; w++) {
      const p = runBotWeek(s, 'player', PROXY_STYLE);
      const rv = runBotWeek(p.state, 'rival', DIFFICULTY_STYLES.normal);
      illegal += p.illegal + rv.illegal;
      s = endWeek(rv.state).state;
    }
    expect(illegal).toBe(0);
    expect(s.week).toBe(r.state.week + 20);
  });
});

describe('save', () => {
  it('round trips, including rngState', () => {
    const s = newTestGame({}, { seed: 7 });
    const store = memoryStore();
    expect(saveGame(store, s)).toBe(true);
    const r = loadGame(store);
    expect(r.kind).toBe('ok');
    if (r.kind === 'ok') {
      expect(r.state).toEqual(s);
      expect(r.state.rngState).toBe(s.rngState);
    }
  });
  it('no save -> none', () => expect(loadGame(memoryStore())).toEqual({ kind: 'none' }));
  it('null store -> none, and saveGame(null) is false', () => {
    expect(loadGame(null)).toEqual({ kind: 'none' });
    expect(saveGame(null, newTestGame())).toBe(false);
  });
  it('garbage JSON -> corrupt', () => {
    const store = memoryStore();
    store.setItem(SAVE_KEY, '{not json');
    expect(loadGame(store)).toEqual({ kind: 'corrupt' });
  });
  it('wrong version -> incompatible', () => {
    const store = memoryStore();
    store.setItem(SAVE_KEY, JSON.stringify({ version: 99 }));
    expect(loadGame(store)).toEqual({ kind: 'incompatible', version: 99 });
  });
  it('current version but missing state -> corrupt', () => {
    const store = memoryStore();
    store.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION }));
    expect(loadGame(store)).toEqual({ kind: 'corrupt' });
    store.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state: 5 }));
    expect(loadGame(store)).toEqual({ kind: 'corrupt' });
  });
  it('setItem throwing -> false, no throw', () => {
    const bad: KeyValueStore = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => {} };
    expect(saveGame(bad, newTestGame())).toBe(false);
  });
  it('clearSave removes the key', () => {
    const store = memoryStore();
    saveGame(store, newTestGame());
    clearSave(store);
    expect(store.getItem(SAVE_KEY)).toBeNull();
  });
  it('reloading cannot re-roll', () => {
    const s = newTestGame({ location: 'diner' }, { seed: 3 });
    const store = memoryStore();
    saveGame(store, s);
    const load = () => {
      const r = loadGame(store);
      if (r.kind !== 'ok') throw new Error('load failed');
      return applyAction(r.state, 'player', { type: 'applyJob', job: 'dishwasher' });
    };
    const a = load();
    const b = load();
    expect(a).toEqual(b);
    expect(a.ok).toBe(true);
  });

  it('reports corrupt for valid JSON of the right version but the wrong shape', () => {
    const store = memoryStore();
    for (const state of [{}, { week: 'x', player: {}, phase: 'playing' }, { week: 1, player: null, phase: 'playing' }, { week: 1, player: {}, phase: 'nope' }]) {
      store.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state }));
      expect(loadGame(store).kind).toBe('corrupt');
    }
  });
  it('saves with version 2', () => {
    const store = memoryStore();
    expect(saveGame(store, newTestGame())).toBe(true);
    expect(SAVE_VERSION).toBe(2);
    expect(JSON.parse(store.getItem(SAVE_KEY) as string).version).toBe(2);
  });
  it('loads a version 1 save and keeps its goals', () => {
    const goals = { wealth: 150000, happiness: 85, education: 70, career: 5 };
    const s = createNewGame({ playerName: 'V', goals, difficulty: 'normal', seed: 5, withRival: false });
    const store = memoryStore();
    store.setItem(SAVE_KEY, JSON.stringify({ version: 1, savedAt: 'x', state: s }));
    const r = loadGame(store);
    expect(r.kind).toBe('ok');
    if (r.kind === 'ok') {
      expect(r.state.settings.goals).toEqual(goals);
      expect(() => endWeek(r.state)).not.toThrow();
    }
  });
  it('reports version 3 as incompatible', () => {
    const store = memoryStore();
    store.setItem(SAVE_KEY, JSON.stringify({ version: 3, state: {} }));
    expect(loadGame(store)).toEqual({ kind: 'incompatible', version: 3 });
  });
});
