import { describe, it, expect } from 'vitest';
import { SAVE_KEY, SAVE_VERSION, clearSave, loadGame, saveGame } from './save';
import { memoryStore, type KeyValueStore } from './storage';
import { newTestGame } from '../engine/testkit';
import { applyAction } from '../engine/actions';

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
});
