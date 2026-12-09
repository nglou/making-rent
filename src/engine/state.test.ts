import { describe, it, expect } from 'vitest';
import { createNewGame } from './state';
import { ITEMS } from '../content/items';
import { B } from '../content/balance';
import { RIVAL_NAME } from '../content/characters';
import { GOAL_PRESETS } from '../content/presets';
import type { NewGameOptions } from './types';

const opts: NewGameOptions = { playerName: 'Pat', goals: GOAL_PRESETS.normal, difficulty: 'normal', seed: 7 };

describe('createNewGame', () => {
  it('starts week 1 playing, player at home with starting resources and casual clothes', () => {
    const s = createNewGame(opts);
    expect(s.week).toBe(1);
    expect(s.phase).toBe('playing');
    expect(s.player.name).toBe('Pat');
    expect(s.player.location).toBe('apt_room');
    expect(s.player.hoursLeft).toBe(B.WEEK_HOURS);
    expect(s.player.cash).toBe(B.START_CASH);
    expect(s.player.happiness).toBe(B.START_HAPPINESS);
    expect(s.player.apartment).toBe('room');
    expect(s.player.rentDueWeek).toBe(B.RENT_PERIOD_WEEKS);
    expect(s.player.items).toHaveLength(1);
    expect(s.player.items[0].itemId).toBe('casual_clothes');
    expect(s.player.items[0].weeksLeft).toBe(ITEMS.casual_clothes.wearWeeks);
    expect(s.player.wageMultiplier).toBe(1);
    expect(s.player.experience).toEqual({ service: 0, business: 0, tech: 0 });
    expect(s.player.botTrack).toBeNull();
  });

  it('withRival false gives no rival; default gives the named rival', () => {
    expect(createNewGame({ ...opts, withRival: false }).rival).toBeNull();
    expect(createNewGame(opts).rival?.name).toBe(RIVAL_NAME);
  });

  it('same seed gives identical state', () => {
    expect(createNewGame(opts)).toEqual(createNewGame(opts));
  });

  it('sale pct is within the sale range; pawn stock has non-clothing offers', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = createNewGame({ ...opts, seed });
      expect(s.sale.pct).toBeGreaterThanOrEqual(B.SALE_MIN - 1e-9);
      expect(s.sale.pct).toBeLessThanOrEqual(B.SALE_MAX + 1e-9);
      expect(s.player.pawnStock).toHaveLength(B.PAWN_STOCK_SIZE);
      for (const o of s.player.pawnStock) expect(ITEMS[o.itemId].category).not.toBe('clothing');
    }
  });
});
