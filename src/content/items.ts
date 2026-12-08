import type { Item, ItemId } from '../engine/types';

export const ITEMS: Record<ItemId, Item> = {
  fridge: { id: 'fridge', name: 'Refrigerator', category: 'appliance', shop: 'furniture', price: 400, comfort: 1, usesSlot: true, stealable: false },
  microwave: { id: 'microwave', name: 'Microwave', category: 'appliance', shop: 'mart', price: 120, comfort: 0, usesSlot: true, stealable: true },
  tv: { id: 'tv', name: 'Color TV', category: 'electronics', shop: 'computers', price: 300, comfort: 2, usesSlot: true, stealable: true },
  vcr: { id: 'vcr', name: 'VCR', category: 'electronics', shop: 'computers', price: 200, comfort: 1, usesSlot: true, stealable: true },
  computer: { id: 'computer', name: 'Home Computer', category: 'electronics', shop: 'computers', price: 1500, comfort: 1, usesSlot: true, stealable: true },
  stereo: { id: 'stereo', name: 'Stereo', category: 'electronics', shop: 'computers', price: 250, comfort: 1, usesSlot: true, stealable: true },
  pager: { id: 'pager', name: 'Pager', category: 'gadget', shop: 'computers', price: 80, comfort: 0, usesSlot: false, stealable: true },
  bed: { id: 'bed', name: 'Comfy Bed', category: 'furniture', shop: 'furniture', price: 350, comfort: 2, usesSlot: true, stealable: false },
  couch: { id: 'couch', name: 'Couch', category: 'furniture', shop: 'furniture', price: 450, comfort: 2, usesSlot: true, stealable: false },
  lamp: { id: 'lamp', name: 'Lava Lamp', category: 'furniture', shop: 'furniture', price: 60, comfort: 1, usesSlot: true, stealable: true },
  rug: { id: 'rug', name: 'Shag Rug', category: 'furniture', shop: 'furniture', price: 120, comfort: 1, usesSlot: true, stealable: false },
  casual_clothes: { id: 'casual_clothes', name: 'Casual Clothes', category: 'clothing', shop: 'mart', price: 40, comfort: 0, usesSlot: false, stealable: false, dressLevel: 1, wearWeeks: 26 },
  smart_clothes: { id: 'smart_clothes', name: 'Smart Clothes', category: 'clothing', shop: 'mart', price: 150, comfort: 0, usesSlot: false, stealable: false, dressLevel: 2, wearWeeks: 26 },
  business_suit: { id: 'business_suit', name: 'Business Suit', category: 'clothing', shop: 'mart', price: 400, comfort: 0, usesSlot: false, stealable: false, dressLevel: 3, wearWeeks: 39 },
  bicycle: { id: 'bicycle', name: 'Bicycle', category: 'vehicle', shop: 'wheels', price: 150, comfort: 1, usesSlot: false, stealable: true, speed: 2 },
  used_car: { id: 'used_car', name: 'Used Car', category: 'vehicle', shop: 'wheels', price: 2500, comfort: 2, usesSlot: false, stealable: false, speed: 4, upkeep: 25 },
};
