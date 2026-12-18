import type { PlaceId } from '../engine/types';
import { B } from './balance';
import { PLACES } from './places';
import { RIVAL_NAME } from './characters';
import { ITEMS } from './items';

const money = (n: number) => `$${n.toLocaleString('en-US')}`;

/** The How to Play primer: one short section per rule the player needs on day one. */
export const HOW_TO_PLAY: { title: string; body: string }[] = [
  { title: 'Your week', body: `Every week has ${B.WEEK_HOURS} hours. Walking, working, studying and relaxing all use them. Press End Week when you're done, ideally at home.` },
  { title: 'Food', body: `Eat once a week: a meal at ${PLACES.diner.name} or groceries from ${PLACES.mart.name}. Skip it and you start next week hungry, with ${B.HUNGRY_HOURS_PENALTY} fewer hours and less happiness.` },
  { title: 'Rent', body: `Rent is taken automatically every ${B.RENT_PERIOD_WEEKS} weeks. Miss it and you pay a ${money(B.LATE_FEE)} late fee; miss it again and you're evicted to the cheapest room (if you're already there, the rent goes onto your loan). ${PLACES.rentals.name} moves you to a better place.` },
  { title: 'Jobs', body: `Apply at ${PLACES.employment.name} or at the workplace itself. Each job needs certain courses, hours of experience on its ladder (service, business or tech), and clothes that are smart enough.` },
  { title: 'Education', body: `Enroll at ${PLACES.college.name}, then attend classes of ${B.CLASS_SESSION_HOURS} hours each. With a home computer you can study at home.` },
  { title: 'Money', body: `${PLACES.bank.name} pays interest on savings and lends money (loans cost interest and happiness). Once your net worth reaches ${money(B.REAL_ESTATE_UNLOCK_NET_WORTH)}, ${PLACES.realty.name} sells properties that pay rent every week.` },
  { title: 'Luxuries', body: `Luxury items cost more than the pawn shop pays (most pay ${Math.round(B.PAWN_SELL_RATE * 100)}% of the price), though some keep most of their value. The ${ITEMS.sports_car.name} is a comfort and time perk (+${ITEMS.sports_car.bonusHours} hours each week), not an investment.` },
  { title: 'Happiness', body: `Relax at home or rent a video. Doing the same thing week after week pays less, so mix it up. Working more than ${B.OVERWORK_HOURS} hours in a week wears you down.` },
  { title: 'Winning', body: `Reach all four goals (wealth, happiness, education and career) before ${RIVAL_NAME} does. Then retire, or keep living in the town.` },
];

const HOME = 'Your home: rest, watch TV, play music, eat stored groceries, and study if you have a computer.';

/** What you can do at each place; shop stock and job lists are added from the data. */
export const PLACE_HELP: Record<PlaceId, string> = {
  diner: 'Eat a hot meal.',
  college: 'Enroll in courses and attend classes.',
  bank: 'Deposit savings (they earn interest), withdraw, borrow and repay loans.',
  video: 'Rent a video to relax. You need a TV and a VCR.',
  computers: 'Electronics and gadgets.',
  furniture: 'Furniture and appliances for your home.',
  mart: 'Groceries, clothes and kitchen gear.',
  pawn: 'Sell your things, or buy second-hand bargains.',
  employment: 'Apply for any job in town.',
  rentals: 'Move to another apartment, or pay rent early.',
  realty: `Buy and sell properties for weekly rent. Opens at ${money(B.REAL_ESTATE_UNLOCK_NET_WORTH)} net worth. The biggest properties are for after you win.`,
  tower: 'Offices for the best-paid jobs.',
  wheels: 'Bicycles and cars for getting around town faster.',
  apt_room: HOME,
  apt_studio: HOME,
  apt_flat: HOME,
  apt_penthouse: HOME,
};

export const KEYBOARD_HELP: [string, string][] = [
  ['Esc', 'Close a menu or window; leave a building'],
  ['S', 'Status'],
  ['F1', 'How to Play'],
  ['Alt+G / Alt+V / Alt+H', 'Open the Game, View or Help menu'],
];

export const ABOUT_TEXT = [
  'Making Rent: a 90s-flavoured life sim. Pay the rent, climb the ladder, beat the rival.',
  'The town, characters, names, text and art are all original.',
  'Your game saves itself in this browser after every action, when the browser allows it.',
  `Version ${__APP_VERSION__}`,
];
