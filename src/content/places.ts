import type { Place, PlaceId } from '../engine/types';

export const PLACES: Record<PlaceId, Place> = {
  diner: { id: 'diner', name: "Spud's Diner" },
  college: { id: 'college', name: 'Riverside Community College' },
  bank: { id: 'bank', name: 'First Fidelity Bank' },
  video: { id: 'video', name: 'Quik Video' },
  computers: { id: 'computers', name: 'Byte Bros. Computers' },
  furniture: { id: 'furniture', name: 'Fair Deal Furniture' },
  mart: { id: 'mart', name: 'Mega Mart' },
  pawn: { id: 'pawn', name: "Lucky's Pawn" },
  employment: { id: 'employment', name: 'Hire Ground Employment' },
  rentals: { id: 'rentals', name: 'Sunrise Rentals' },
  realty: { id: 'realty', name: 'Metro Realty' },
  tower: { id: 'tower', name: 'Tower Plaza' },
  wheels: { id: 'wheels', name: 'Wheels & Deals' },
  apt_room: { id: 'apt_room', name: 'Dockside Rooms' },
  apt_studio: { id: 'apt_studio', name: 'Elm St. Studios' },
  apt_flat: { id: 'apt_flat', name: 'Parkview Flats' },
  apt_penthouse: { id: 'apt_penthouse', name: 'Skyline Penthouse' },
};
