import { describe, it, expect } from 'vitest';
import { newTestGame, setPlayer, act, fail } from './testkit';
import { endWeek } from './week';
import { addItem } from './actor';
import { relaxGain } from './relax';
import { placeActions } from './placeActions';
import { APARTMENTS } from '../content/apartments';
import { B } from '../content/balance';
import type { ActorState, ItemId, PlaceId } from './types';

const home = (a: ActorState): PlaceId => APARTMENTS[a.apartment].place;
function game(items: ItemId[] = [], patch: Partial<ActorState> = {}, place?: PlaceId) {
  const s = newTestGame();
  const p = s.player;
  for (const i of items) addItem(p, i);
  return setPlayer(s, { items: p.items, nextItemUid: p.nextItemUid, location: place ?? home(p), happiness: 10, cash: 1000, ...patch });
}
const expected = (base: number, streak: number) =>
  Math.round(base * Math.max(B.RELAX_MIN_MULT, 1 - B.RELAX_STREAK_STEP * streak));

describe('relax', () => {
  it('rest gives the base gain, more with a bed, for RELAX_HOURS', () => {
    const s0 = game();
    const s = act(s0, { type: 'relax', kind: 'rest' });
    expect(s.player.happiness).toBe(s0.player.happiness + B.RELAX_BASE.rest);
    expect(s.player.hoursLeft).toBe(s0.player.hoursLeft - B.RELAX_HOURS);
    expect(s.player.relaxedThisWeek).toContain('rest');
    const b0 = game(['bed']);
    expect(act(b0, { type: 'relax', kind: 'rest' }).player.happiness)
      .toBe(b0.player.happiness + B.RELAX_BASE.rest + B.BED_REST_BONUS);
  });

  it('clamps happiness at 100', () => {
    const s = act(game([], { happiness: 99 }), { type: 'relax', kind: 'rest' });
    expect(s.player.happiness).toBe(100);
  });

  it('tv needs a TV; music needs a stereo; both only at home', () => {
    expect(fail(game(), { type: 'relax', kind: 'tv' })).toMatch(/TV/);
    expect(fail(game(), { type: 'relax', kind: 'music' })).toMatch(/Stereo/);
    const s0 = game(['tv', 'stereo']);
    expect(act(s0, { type: 'relax', kind: 'tv' }).player.happiness).toBe(s0.player.happiness + B.RELAX_BASE.tv);
    expect(act(s0, { type: 'relax', kind: 'music' }).player.happiness).toBe(s0.player.happiness + B.RELAX_BASE.music);
    expect(fail(game(['tv'], {}, 'diner'), { type: 'relax', kind: 'tv' })).toBeTruthy();
    expect(fail(game([], {}, 'diner'), { type: 'relax', kind: 'rest' })).toBeTruthy();
  });

  it('video needs TV and VCR at the store and costs the rental price', () => {
    expect(fail(game(['tv'], {}, 'video'), { type: 'relax', kind: 'video' })).toMatch(/VCR/);
    expect(fail(game(['vcr'], {}, 'video'), { type: 'relax', kind: 'video' })).toMatch(/TV/);
    expect(fail(game(['tv', 'vcr']), { type: 'relax', kind: 'video' })).toBeTruthy();
    const s0 = game(['tv', 'vcr'], {}, 'video');
    const s = act(s0, { type: 'relax', kind: 'video' });
    expect(s.player.cash).toBe(s0.player.cash - B.VIDEO_RENT_PRICE);
    expect(s.player.happiness).toBe(s0.player.happiness + B.RELAX_BASE.video);
    expect(fail(game(['tv', 'vcr'], { cash: B.VIDEO_RENT_PRICE - 1 }, 'video'), { type: 'relax', kind: 'video' })).toMatch(/cash/i);
  });

  it('diminishing returns: streak 2 and a floored streak 10', () => {
    const a = structuredClone(game(['tv', 'vcr'], {}, 'video').player);
    a.relaxStreaks.video = 2;
    expect(relaxGain(a, 'video')).toBe(expected(B.RELAX_BASE.video, 2));
    a.relaxStreaks.video = 10;
    expect(relaxGain(a, 'video')).toBe(Math.round(B.RELAX_BASE.video * B.RELAX_MIN_MULT));
    const s0 = game(['tv', 'vcr'], { happiness: 0 }, 'video');
    s0.player.relaxStreaks.video = 2;
    expect(act(s0, { type: 'relax', kind: 'video' }).player.happiness).toBe(expected(B.RELAX_BASE.video, 2));
  });

  it('menus offer relax options at home and the video store', () => {
    const labels = placeActions(game(['tv']), 'player', home(newTestGame().player)).map((o) => o.action.type === 'relax' ? o.action.kind : '');
    expect(labels).toEqual(expect.arrayContaining(['rest', 'tv', 'music']));
    const v = placeActions(game(['tv', 'vcr'], {}, 'video'), 'player', 'video');
    expect(v.some((o) => o.action.type === 'relax' && o.action.kind === 'video' && o.enabled && o.cost === B.VIDEO_RENT_PRICE)).toBe(true);
  });
});

describe('relax streaks at end of week', () => {
  it('increments for kinds used and resets others', () => {
    const s0 = game(['tv']);
    s0.player.relaxStreaks.music = 3;
    const s1 = act(s0, { type: 'relax', kind: 'tv' });
    const { state } = endWeek(s1);
    expect(state.player.relaxStreaks.tv).toBe(1);
    expect(state.player.relaxStreaks.music).toBe(0);
    expect(state.player.relaxedThisWeek).toEqual([]);
    const s2 = act(setPlayer(state, { location: home(state.player) }), { type: 'relax', kind: 'tv' });
    expect(endWeek(s2).state.player.relaxStreaks.tv).toBe(2);
  });
});
