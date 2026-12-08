import type { Apartment, ApartmentId } from '../engine/types';

export const APARTMENTS: Record<ApartmentId, Apartment> = {
  room: { id: 'room', name: 'Dockside Rooms', place: 'apt_room', rent: 200, theftChance: 0.15, weeklyHappiness: -2, maxItems: 6 },
  studio: { id: 'studio', name: 'Elm St. Studios', place: 'apt_studio', rent: 400, theftChance: 0.08, weeklyHappiness: 0, maxItems: 10 },
  flat: { id: 'flat', name: 'Parkview Flats', place: 'apt_flat', rent: 800, theftChance: 0.03, weeklyHappiness: 2, maxItems: 16 },
  penthouse: { id: 'penthouse', name: 'Skyline Penthouse', place: 'apt_penthouse', rent: 1600, theftChance: 0, weeklyHappiness: 4, maxItems: 99 },
};

export const APARTMENT_ORDER: ApartmentId[] = ['room', 'studio', 'flat', 'penthouse'];
