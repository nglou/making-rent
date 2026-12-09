import type { ActorState, PlaceId } from './types';
import { PLACES } from '../content/places';

export function ok(messages: string[]): string[] {
  return messages;
}

export function needPlace(a: ActorState, place: PlaceId): string | null {
  return a.location === place ? null : `You need to be at ${PLACES[place].name}`;
}

export function needHours(a: ActorState, h: number): string | null {
  return a.hoursLeft >= h ? null : `Not enough hours left this week (need ${h})`;
}

export function needCash(a: ActorState, n: number): string | null {
  return a.cash >= n ? null : `Not enough cash (need $${n})`;
}
