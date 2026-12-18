import type { ActorId, ActorState, GameState, ItemId, NewGameOptions, PawnOffer, WeeklySale } from './types';
import { Rng } from './rng';
import { B } from '../content/balance';
import { ITEMS } from '../content/items';
import { RIVAL_NAME } from '../content/characters';
import { addItem } from './actor';

const ITEM_IDS = Object.keys(ITEMS) as (keyof typeof ITEMS)[];

export function createActor(id: ActorId, name: string, _rng: Rng): ActorState {
  const a: ActorState = {
    id, name,
    location: 'apt_room', hoursLeft: B.WEEK_HOURS,
    cash: B.START_CASH, savings: 0, loan: 0,
    happiness: B.START_HAPPINESS,
    hungry: false, ateThisWeek: false, groceries: 0,
    completedCourses: [], enrolled: null, sessionsDone: 0,
    job: null, wageMultiplier: 1,
    experience: { service: 0, business: 0, tech: 0 },
    appliedThisWeek: [], workedThisWeek: 0,
    apartment: 'room', rentDueWeek: B.RENT_PERIOD_WEEKS, rentMissed: 0,
    items: [], nextItemUid: 1,
    properties: [], vacantThisWeek: [],
    relaxStreaks: { rest: 0, tv: 0, music: 0, video: 0 }, relaxedThisWeek: [],
    pawnStock: [],
    hoursPenaltyNextWeek: 0,
    headhunter: null,
    botTrack: null,
  };
  addItem(a, 'casual_clothes');
  return a;
}

const resaleOf = (id: keyof typeof ITEMS) => ITEMS[id].resale ?? B.PAWN_SELL_RATE;

/** Items the weekly sale can pick: none whose sale price could fall below what they resell for. */
export function salePool(): ItemId[] {
  return ITEM_IDS.filter(id => resaleOf(id) < 1 - B.SALE_MAX);
}

/** Items the pawn shop can stock: no clothing, nothing gated by apartment, nothing that would resell above its pawn price. */
export function pawnPool(): ItemId[] {
  return ITEM_IDS.filter(id => ITEMS[id].category !== 'clothing' && !ITEMS[id].minApartment && resaleOf(id) < B.PAWN_BUY_MIN);
}

export function rollSale(rng: Rng): WeeklySale {
  const itemId = rng.pick(salePool());
  const steps = rng.int(Math.round(B.SALE_MIN * 20), Math.round(B.SALE_MAX * 20));
  return { itemId, pct: Math.round(steps * 5) / 100 };
}

export function rollPawnStock(rng: Rng): PawnOffer[] {
  const pool = pawnPool();
  const out: PawnOffer[] = [];
  for (let i = 0; i < B.PAWN_STOCK_SIZE; i++) {
    const itemId = rng.pick(pool);
    const f = B.PAWN_BUY_MIN + rng.next() * (B.PAWN_BUY_MAX - B.PAWN_BUY_MIN);
    out.push({ itemId, price: Math.round(ITEMS[itemId].price * f) });
  }
  return out;
}

export function createNewGame(opts: NewGameOptions): GameState {
  const rng = new Rng(opts.seed);
  const player = createActor('player', opts.playerName, rng);
  const rival = opts.withRival === false ? null : createActor('rival', RIVAL_NAME, rng);
  const sale = rollSale(rng);
  player.pawnStock = rollPawnStock(rng);
  if (rival) rival.pawnStock = rollPawnStock(rng);
  return {
    week: 1, phase: 'playing', rngState: rng.state,
    settings: { goals: opts.goals, difficulty: opts.difficulty, seed: opts.seed },
    player, rival, sale,
  };
}
