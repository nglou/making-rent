import { registerHandlers } from './registry';
import { needCash, needPlace } from './guards';
import { addItem, apartmentAllows, charge, ownsItem, resaleValue, slotsUsed } from './actor';
import type { ActorState, GameState, ItemId } from './types';
import { B } from '../content/balance';
import { ITEMS } from '../content/items';
import { APARTMENTS, APARTMENT_TIER } from '../content/apartments';

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** Today's price: the weekly sale discount applies to the sale item only. */
export function itemPrice(s: GameState, id: ItemId): number {
  const price = ITEMS[id].price;
  return s.sale.itemId === id ? Math.round(price * (1 - s.sale.pct)) : price;
}

/** What the pawn shop pays for an item. */
export function pawnValue(id: ItemId): number {
  return resaleValue(id);
}

/** Why the actor cannot take this item home (ignoring place and cash), or null. */
function cannotOwn(a: ActorState, id: ItemId): string | null {
  if (ownsItem(a, id)) return 'You already own one';
  if (!apartmentAllows(a.apartment, id)) return `Needs a ${APARTMENT_TIER[ITEMS[id].minApartment!]} or better`;
  if (ITEMS[id].usesSlot && slotsUsed(a) >= APARTMENTS[a.apartment].maxItems) return 'No room in your apartment';
  return null;
}

function take(a: ActorState, id: ItemId): void {
  addItem(a, id);
  a.happiness = clamp(a.happiness + ITEMS[id].comfort, 0, 100);
}

registerHandlers({
  buyItem(s, a, action) {
    const item = ITEMS[action.item];
    const price = itemPrice(s, item.id);
    const err = needPlace(a, item.shop) ?? cannotOwn(a, item.id) ?? needCash(a, price);
    if (err) return err;
    charge(a, price);
    take(a, item.id);
    return [`You bought a ${item.name} ($${price})`];
  },

  buyPawnItem(_s, a, action) {
    const err = needPlace(a, 'pawn');
    if (err) return err;
    const offer = a.pawnStock[action.index];
    if (!offer) return 'That item is no longer for sale';
    const err2 = cannotOwn(a, offer.itemId) ?? needCash(a, offer.price);
    if (err2) return err2;
    charge(a, offer.price);
    a.pawnStock.splice(action.index, 1);
    take(a, offer.itemId);
    return [`You bought a ${ITEMS[offer.itemId].name} from the pawn shop ($${offer.price})`];
  },

  sellItem(_s, a, action) {
    const err = needPlace(a, 'pawn');
    if (err) return err;
    const inst = a.items.find((i) => i.uid === action.uid);
    if (!inst) return "You don't own that";
    const value = pawnValue(inst.itemId);
    a.items = a.items.filter((i) => i.uid !== inst.uid);
    a.cash += value;
    return [`You sold your ${ITEMS[inst.itemId].name} for $${value}`];
  },
});
