export type ActorId = 'player' | 'rival';
export type Track = 'service' | 'business' | 'tech';
export type CourseTrack = 'basic' | Track;
export type Difficulty = 'easy' | 'normal' | 'hard';
export type Phase = 'playing' | 'won' | 'lost' | 'sandbox';
export type RelaxKind = 'rest' | 'tv' | 'music' | 'video';
export type PlaceId =
  | 'diner' | 'college' | 'bank' | 'video' | 'computers' | 'furniture' | 'mart'
  | 'pawn' | 'employment' | 'rentals' | 'realty' | 'tower' | 'wheels'
  | 'apt_room' | 'apt_studio' | 'apt_flat' | 'apt_penthouse';
export type CourseId =
  | 'ged' | 'food_safety' | 'restaurant_mgmt' | 'bookkeeping' | 'business_diploma'
  | 'business_degree' | 'mba' | 'intro_computers' | 'programming_diploma' | 'cs_degree' | 'masters_eng'
  | 'hospitality_exec' | 'doctorate_business' | 'phd_cs';
export type JobId =
  | 'dishwasher' | 'line_cook' | 'shift_manager' | 'restaurant_manager' | 'franchise_director'
  | 'stock_clerk' | 'video_supervisor' | 'bank_teller' | 'loan_officer' | 'executive'
  | 'sales_associate' | 'repair_tech' | 'network_tech' | 'programmer' | 'senior_engineer' | 'cto'
  | 'hospitality_president' | 'company_president' | 'chief_scientist';
export type ApartmentId = 'room' | 'studio' | 'flat' | 'penthouse';
export type ItemId =
  | 'fridge' | 'microwave' | 'tv' | 'vcr' | 'computer' | 'stereo' | 'pager' | 'bed' | 'couch'
  | 'lamp' | 'rug' | 'casual_clothes' | 'smart_clothes' | 'business_suit' | 'bicycle' | 'used_car'
  | 'waterbed' | 'game_console' | 'big_screen_tv' | 'surround_sound' | 'pinball' | 'hot_tub' | 'grand_piano'
  | 'art_collection' | 'sports_car';
export type PropertyId = 'garage_unit' | 'duplex' | 'corner_shop' | 'lake_cabin' | 'apartment_block' | 'strip_mall' | 'midtown_offices' | 'office_park' | 'grand_hotel';
export type ItemCategory = 'appliance' | 'furniture' | 'electronics' | 'clothing' | 'vehicle' | 'gadget';

export interface Goals { wealth: number; happiness: number; education: number; career: number }

export interface Place { id: PlaceId; name: string }
export interface Course { id: CourseId; name: string; track: CourseTrack; cost: number; sessions: number; points: number; prereqs: CourseId[] }
export interface Job { id: JobId; name: string; place: PlaceId; track: Track; rank: 1 | 2 | 3 | 4 | 5 | 6; wage: number; courses: CourseId[]; experience: number; dress: 0 | 1 | 2 | 3; needsItem?: ItemId }
export interface Apartment { id: ApartmentId; name: string; place: PlaceId; rent: number; theftChance: number; weeklyHappiness: number; maxItems: number; comfortCap: number }
export interface Item { id: ItemId; name: string; category: ItemCategory; shop: PlaceId; price: number; comfort: number; usesSlot: boolean; stealable: boolean; dressLevel?: 1 | 2 | 3; wearWeeks?: number; speed?: number; upkeep?: number; resale?: number; bonusHours?: number; minApartment?: ApartmentId }
export interface Property { id: PropertyId; name: string; price: number; weeklyRent: number; upkeep: number; sandbox?: boolean }

export interface ItemInstance { uid: number; itemId: ItemId; weeksLeft: number | null }
export interface PawnOffer { itemId: ItemId; price: number }
export interface HeadhunterOffer { job: JobId; expiresWeek: number }
export interface WeeklySale { itemId: ItemId; pct: number }

export interface ActorState {
  id: ActorId; name: string;
  location: PlaceId; hoursLeft: number;
  cash: number; savings: number; loan: number;
  happiness: number;
  hungry: boolean; ateThisWeek: boolean; groceries: number;
  completedCourses: CourseId[]; enrolled: CourseId | null; sessionsDone: number;
  job: JobId | null; wageMultiplier: number;
  experience: Record<Track, number>;
  appliedThisWeek: JobId[]; workedThisWeek: number;
  apartment: ApartmentId; rentDueWeek: number; rentMissed: number;
  items: ItemInstance[]; nextItemUid: number;
  properties: PropertyId[]; vacantThisWeek: PropertyId[];
  relaxStreaks: Record<RelaxKind, number>; relaxedThisWeek: RelaxKind[];
  pawnStock: PawnOffer[];
  hoursPenaltyNextWeek: number;
  headhunter: HeadhunterOffer | null;
  botTrack: Track | null;
}

export interface GameSettings { goals: Goals; difficulty: Difficulty; seed: number }

export interface GameState {
  week: number; phase: Phase; rngState: number;
  settings: GameSettings;
  player: ActorState; rival: ActorState | null;
  sale: WeeklySale;
}

export interface NewGameOptions { playerName: string; goals: Goals; difficulty: Difficulty; seed: number; withRival?: boolean }

export type MoneyActionType = 'deposit' | 'withdraw' | 'borrow' | 'repay';
export type Action =
  | { type: 'travel'; to: PlaceId }
  | { type: 'eatMeal' }
  | { type: 'buyGroceries'; weeks: number }
  | { type: 'enroll'; course: CourseId }
  | { type: 'attendClass' }
  | { type: 'applyJob'; job: JobId }
  | { type: 'work'; hours: number }
  | { type: 'quitJob' }
  | { type: 'buyItem'; item: ItemId }
  | { type: 'buyPawnItem'; index: number }
  | { type: 'sellItem'; uid: number }
  | { type: 'moveApartment'; apartment: ApartmentId }
  | { type: 'relax'; kind: RelaxKind }
  | { type: 'payRentEarly' }
  | { type: MoneyActionType; amount: number }
  | { type: 'buyProperty'; property: PropertyId }
  | { type: 'sellProperty'; property: PropertyId };

export type ActionResult =
  | { ok: true; state: GameState; messages: string[] }
  | { ok: false; error: string };

export interface WeekReport { week: number; player: string[]; rival: string[]; sale: WeeklySale; phase: Phase }
