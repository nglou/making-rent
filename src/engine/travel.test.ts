import { describe, it, expect } from 'vitest';
import { act, fail, newTestGame, setPlayer } from './testkit';
import { applyAction } from './actions';
import { Rng } from './rng';
import { travelHours } from '../map/path';
import { TOWN } from '../map/townMap';
import { PLACES } from '../content/places';
import { B } from '../content/balance';
import type { PlaceId } from './types';

describe('travel', () => {
  it('moves the player and spends travelHours', () => {
    const s = newTestGame();
    const h = travelHours(TOWN, 'apt_room', 'diner', 1);
    const n = act(s, { type: 'travel', to: 'diner' });
    expect(n.player.location).toBe('diner');
    expect(n.player.hoursLeft).toBe(B.WEEK_HOURS - h);
  });

  it('rejects travel to the current location', () => {
    expect(fail(newTestGame(), { type: 'travel', to: 'apt_room' })).toMatch(/already here/i);
  });

  it('rejects travel needing more hours than left, leaving state unchanged', () => {
    const s = setPlayer(newTestGame(), { hoursLeft: 0 });
    const before = structuredClone(s.player);
    expect(fail(s, { type: 'travel', to: 'diner' })).toMatch(/hours/i);
    expect(s.player).toEqual(before);
  });

  it('applyAction does not mutate the input state', () => {
    const s = newTestGame();
    const snap = structuredClone(s);
    applyAction(s, 'player', { type: 'travel', to: 'bank' });
    expect(s).toEqual(snap);
  });

  it('rejects actions when the phase is won', () => {
    const s = { ...newTestGame(), phase: 'won' as const };
    expect(fail(s, { type: 'travel', to: 'diner' })).toMatch(/game is over/i);
  });

  it('hours never go negative over random travel', () => {
    const places = Object.keys(PLACES) as PlaceId[];
    const rng = new Rng(1);
    let s = newTestGame();
    for (let i = 0; i < 300; i++) {
      const r = applyAction(s, 'player', { type: 'travel', to: rng.pick(places) });
      if (r.ok) s = r.state;
      expect(s.player.hoursLeft).toBeGreaterThanOrEqual(0);
    }
  });
});
