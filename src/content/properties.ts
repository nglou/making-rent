import type { Property, PropertyId } from '../engine/types';

export const PROPERTIES: Record<PropertyId, Property> = {
  // A starter property, reachable around mid-game.
  garage_unit: { id: 'garage_unit', name: 'Mill Rd. Garage Unit', price: 12000, weeklyRent: 130, upkeep: 20 },
  duplex: { id: 'duplex', name: 'Maple St. Duplex', price: 30000, weeklyRent: 300, upkeep: 50 },
  corner_shop: { id: 'corner_shop', name: 'Corner Shop', price: 60000, weeklyRent: 550, upkeep: 100 },
  lake_cabin: { id: 'lake_cabin', name: 'Lakeside Cabin', price: 90000, weeklyRent: 750, upkeep: 150 },
  apartment_block: { id: 'apartment_block', name: 'Harbor Apartments', price: 150000, weeklyRent: 1300, upkeep: 250 },
  strip_mall: { id: 'strip_mall', name: 'Westside Strip Mall', price: 120000, weeklyRent: 1000, upkeep: 180 },
  midtown_offices: { id: 'midtown_offices', name: 'Midtown Offices', price: 180000, weeklyRent: 1450, upkeep: 260 },
  // The two biggest are for after the goals are won.
  office_park: { id: 'office_park', name: 'Riverside Office Park', price: 250000, weeklyRent: 2100, upkeep: 400, sandbox: true },
  grand_hotel: { id: 'grand_hotel', name: 'Grand Harbor Hotel', price: 400000, weeklyRent: 3300, upkeep: 600, sandbox: true },
};
