import type { Property, PropertyId } from '../engine/types';

export const PROPERTIES: Record<PropertyId, Property> = {
  // A starter property, reachable around mid-game.
  garage_unit: { id: 'garage_unit', name: 'Mill Rd. Garage Unit', price: 12000, weeklyRent: 130, upkeep: 20 },
  duplex: { id: 'duplex', name: 'Maple St. Duplex', price: 30000, weeklyRent: 300, upkeep: 50 },
  corner_shop: { id: 'corner_shop', name: 'Corner Shop', price: 60000, weeklyRent: 550, upkeep: 100 },
  lake_cabin: { id: 'lake_cabin', name: 'Lakeside Cabin', price: 90000, weeklyRent: 750, upkeep: 150 },
  apartment_block: { id: 'apartment_block', name: 'Harbor Apartments', price: 150000, weeklyRent: 1300, upkeep: 250 },
};
