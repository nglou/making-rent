import type { Apartment, ApartmentId } from '../engine/types';

export const APARTMENTS: Record<ApartmentId, Apartment> = {
  room: { id: 'room', name: 'Dockside Rooms', place: 'apt_room', rent: 180, theftChance: 0.06, weeklyHappiness: -2, maxItems: 6, comfortCap: 6 },
  studio: { id: 'studio', name: 'Elm St. Studios', place: 'apt_studio', rent: 340, theftChance: 0.03, weeklyHappiness: 0, maxItems: 10, comfortCap: 6 },
  flat: { id: 'flat', name: 'Parkview Flats', place: 'apt_flat', rent: 640, theftChance: 0.01, weeklyHappiness: 2, maxItems: 16, comfortCap: 12 },
  penthouse: { id: 'penthouse', name: 'Skyline Penthouse', place: 'apt_penthouse', rent: 1200, theftChance: 0, weeklyHappiness: 4, maxItems: 99, comfortCap: 20 },
};

export const APARTMENT_ORDER: ApartmentId[] = ['room', 'studio', 'flat', 'penthouse'];

/** Display name of each apartment tier, as used in "Needs a Flat or better". */
export const APARTMENT_TIER: Record<ApartmentId, string> = { room: 'Room', studio: 'Studio', flat: 'Flat', penthouse: 'Penthouse' };
