import type { Action, ActorState, CourseId, GameState, Item, PlaceId } from '../../engine/types';
import { openCourses } from '../../engine/education';
import { COURSES } from '../../content/courses';
import { MENU_BUILDERS, placeActions, type ActionOption } from '../../engine/placeActions';
import { jobEligibility, wageOf } from '../../engine/career';
import { homePlace, ownsItem, resaleValue } from '../../engine/actor';
import { itemPrice, pawnValue } from '../../engine/shopping';
import { B } from '../../content/balance';
import { JOBS, jobTitle } from '../../content/jobs';
import { PLACES } from '../../content/places';
import { ITEMS } from '../../content/items';
import { APARTMENTS, APARTMENT_TIER } from '../../content/apartments';
import { PROPERTIES } from '../../content/properties';
import { loanLimit } from '../../engine/bank';
import { realEstateUnlocked } from '../../engine/realestate';
import { PALETTE } from '../../render/palette';
import { SPRITES } from '../../render/sprites';
import { rasterize } from '../../render/raster';
import { h } from '../dom';
import { money, rentLabel } from '../hud';

const line = (text: string) => h('div', { class: 'info-line' }, text);

function employmentPanel(s: GameState, a: ActorState): HTMLElement {
  return h('div', { class: 'info-panel employment' },
    ...Object.values(JOBS).map((j) => {
      const el = jobEligibility(a, j.id, s.week);
      return h('div', { class: 'job-row', 'data-job': j.id },
        h('span', { class: el.ok ? 'check ok' : 'check no' }, el.ok ? '✓' : '✗'),
        ` ${jobTitle(j)} (rank ${j.rank}) ${money(j.wage)}/hr`,
        ...el.missing.map((m) => h('div', { class: 'small' }, `✗ ${m}`)));
    }));
}

/** Your job here. The Quit button lives in this panel, well away from the Work buttons. */
function workplacePanel(s: GameState, a: ActorState, quit: HTMLElement | null): HTMLElement {
  const job = JOBS[a.job!];
  return h('div', { class: 'info-panel workplace' },
    line(`Job: ${jobTitle(job)}`),
    line(`Wage: ${money(wageOf(a))}/hr`),
    line(`Hours worked this week: ${a.workedThisWeek}`),
    quit && h('div', { class: 'quit-slot' }, quit));
}

function homePanel(place: PlaceId) {
  return (s: GameState, a: ActorState): HTMLElement => {
    if (homePlace(a) !== place) return h('div', { class: 'info-panel' }, line("This isn't your place."));
    const wk = a.rentDueWeek - s.week;
    const items = a.items.map((i) => ITEMS[i.itemId].name);
    return h('div', { class: 'info-panel home' },
      line(`Groceries: ${a.groceries} week${a.groceries === 1 ? '' : 's'}`),
      line(`Possessions: ${items.length ? items.join(', ') : 'None'}`),
      line(`Next rent: ${rentLabel(APARTMENTS[a.apartment].rent)} ${wk <= 0 ? 'due this week' : `due in ${wk} wk`}`));
  };
}

const risk = (chance: number) => (chance <= B.THEFT_RISK_LOW_MAX ? 'Low' : chance <= B.THEFT_RISK_MED_MAX ? 'Med' : 'High');

function rentalsPanel(_s: GameState, a: ActorState): HTMLElement {
  return h('div', { class: 'info-panel rentals' },
    ...Object.values(APARTMENTS).map((apt) =>
      h('div', { class: 'apt-row', 'data-apartment': apt.id },
        `${apt.name}: ${rentLabel(apt.rent)}, theft risk ${risk(apt.theftChance)}, room for ${apt.maxItems} items`,
        apt.id === a.apartment ? h('strong', {}, ' (your place)') : null)));
}

function videoPanel(): HTMLElement {
  return h('div', { class: 'info-panel video' },
    line(`Rent a video for ${money(B.VIDEO_RENT_PRICE)}. You need a TV and a VCR.`));
}

/** Status of an open course (see openCourses): in progress or available. */
function courseStatus(a: ActorState, id: CourseId): string {
  return a.enrolled === id ? `enrolled ${a.sessionsDone}/${COURSES[id].sessions}` : 'available';
}

function collegePanel(_s: GameState, a: ActorState): HTMLElement {
  const open = openCourses(a);
  if (!open.length) return h('div', { class: 'info-panel college' }, line("You've completed every course."));
  return h('div', { class: 'info-panel college' },
    ...open.map((id) => COURSES[id]).map((c) =>
      h('div', { class: 'course-row', 'data-course': c.id },
        `${c.name} (${money(c.cost)}, ${c.sessions} sessions, +${c.points} edu): `,
        h('strong', {}, courseStatus(a, c.id)))));
}

/** Luxury facts for a shop row, from data: bonus hours, resale value, apartment need. */
function itemTags(i: Item): string[] {
  const tags: string[] = [];
  if (i.bonusHours) tags.push(`+${i.bonusHours} hrs/wk`);
  if (i.resale !== undefined && i.resale > B.PAWN_SELL_RATE) tags.push(`resells for ${money(resaleValue(i.id))}`);
  if (i.minApartment) tags.push(`${APARTMENT_TIER[i.minApartment]} or better`);
  return tags;
}

function shopPanel(place: PlaceId) {
  return (s: GameState, a: ActorState): HTMLElement =>
    h('div', { class: 'info-panel shop' },
      ...Object.values(ITEMS).filter((i) => i.shop === place).map((i) => {
        const onSale = s.sale.itemId === i.id;
        const owned = ownsItem(a, i.id);
        return h('div', { class: onSale ? 'item-row sale' : 'item-row', 'data-item': i.id },
          h('span', { class: owned ? 'check ok' : 'check' }, owned ? '✓' : ' '),
          ` ${i.name}: ${money(itemPrice(s, i.id))}${itemTags(i).map((x) => ` · ${x}`).join('')}`,
          onSale ? h('strong', {}, ` SALE ${Math.round(s.sale.pct * 100)}% off (was ${money(i.price)})`) : null);
      }));
}

function pawnPanel(_s: GameState, a: ActorState): HTMLElement {
  return h('div', { class: 'info-panel pawn' },
    line(`The pawn shop buys most things at ${Math.round(B.PAWN_SELL_RATE * 100)}% of their price; some luxury items hold more of their value.`),
    ...a.items.map((i) => h('div', { class: 'item-row', 'data-uid': String(i.uid) },
      `${ITEMS[i.itemId].name}: ${money(pawnValue(i.itemId))}`)));
}

function bankPanel(_s: GameState, a: ActorState): HTMLElement {
  return h('div', { class: 'info-panel bank' },
    line(`Cash: ${money(a.cash)}`),
    line(`Savings: ${money(a.savings)}`),
    line(`Loan: ${money(a.loan)}`),
    line(`Loan limit: ${money(loanLimit(a))}`));
}

function realtyPanel(_s: GameState, a: ActorState): HTMLElement {
  if (!realEstateUnlocked(a)) {
    return h('div', { class: 'info-panel realty' },
      line(`Opens to buyers with ${money(B.REAL_ESTATE_UNLOCK_NET_WORTH)} net worth`));
  }
  return h('div', { class: 'info-panel realty' },
    ...Object.values(PROPERTIES).map((p) =>
      h('div', { class: 'property-row', 'data-property': p.id },
        `${p.name}: ${money(p.price)}, rent ${money(p.weeklyRent)}/wk, upkeep ${money(p.upkeep)}/wk`,
        p.sandbox ? ' (for after you win)' : null,
        a.properties.includes(p.id) ? h('strong', {}, ' (owned)') : null)));
}

/** Later tasks add entries. A place with neither a menu nor a panel is closed. */
export const INFO_PANELS: Partial<Record<PlaceId, (s: GameState, a: ActorState) => HTMLElement>> = {
  bank: bankPanel,
  realty: realtyPanel,
  college: collegePanel,
  employment: employmentPanel,
  furniture: shopPanel('furniture'),
  computers: shopPanel('computers'),
  wheels: shopPanel('wheels'),
  mart: shopPanel('mart'),
  pawn: pawnPanel,
  rentals: rentalsPanel,
  video: videoPanel,
  ...Object.fromEntries(Object.values(APARTMENTS).map((apt) => [apt.place, homePanel(apt.place)])),
};

const ICON_SCALE = 4;

function headerCanvas(place: PlaceId): HTMLElement | null {
  const sprite = SPRITES[`icon_${place}`];
  if (!sprite) return null;
  const canvas = document.createElement('canvas');
  let ctx: CanvasRenderingContext2D | null = null;
  try { ctx = canvas.getContext('2d'); } catch { ctx = null; }
  if (!ctx) return null;
  const size = sprite.w * ICON_SCALE;
  canvas.width = size * 4;
  canvas.height = size;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = PALETTE.D;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = PALETTE.K;
  ctx.fillRect(0, canvas.height - ICON_SCALE * 2, canvas.width, ICON_SCALE * 2);
  ctx.drawImage(rasterize(sprite, ICON_SCALE), (canvas.width - size) / 2, 0);
  canvas.className = 'place-header';
  return canvas;
}

function suffix(o: ActionOption): string {
  const parts: string[] = [];
  if (o.cost > 0) parts.push(money(o.cost));
  if (o.cost < 0) parts.push(`+${money(-o.cost)}`);
  if (o.hours > 0) parts.push(`${o.hours}h`);
  return parts.length ? ` (${parts.join(', ')})` : '';
}

function optionButton(o: ActionOption, onAction: (a: Action) => void, showReason = true): HTMLElement {
  const a = o.action;
  const extra: Record<string, unknown> = { 'data-type': a.type };
  if (a.type === 'applyJob') extra['data-job'] = a.job;
  if (a.type === 'enroll') extra['data-course'] = a.course;
  if (!o.enabled && o.reason) extra.title = o.reason;
  const quit = a.type === 'quitJob';
  return h('button', {
    class: quit ? 'btn option danger' : 'btn option', ...extra, disabled: !o.enabled,
    onclick: () => {
      if (!o.enabled) return;
      if (quit && !window.confirm('Quit your job? You will have to apply again to get one back.')) return;
      onAction(a);
    },
  }, o.label + suffix(o), showReason && !o.enabled && o.reason ? h('small', { class: 'reason' }, ` ${o.reason}`) : null);
}

/** Options grouped under headings; shared by location screens and the Pager. */
export function renderOptionGroups(
  options: ActionOption[], onAction: (a: Action) => void,
  showReason: (o: ActionOption) => boolean = () => true,
): HTMLElement[] {
  const groups = new Map<string, ActionOption[]>();
  for (const o of options) groups.set(o.group, [...(groups.get(o.group) ?? []), o]);
  return [...groups].map(([name, opts]) =>
    h('div', { class: 'option-group' }, h('h3', {}, name), ...opts.map((o) => optionButton(o, onAction, showReason(o)))));
}

export function renderLocation(
  s: GameState, place: PlaceId, on: { action(a: Action): void; leave(): void },
): HTMLElement {
  const a = s.player;
  const all = placeActions(s, 'player', place);
  const quitOpt = all.find((o) => o.action.type === 'quitJob');
  const options = all.filter((o) => o !== quitOpt);
  const panels: HTMLElement[] = [];
  const info = INFO_PANELS[place];
  if (info) panels.push(info(s, a));
  if (a.job && JOBS[a.job].place === place) panels.push(workplacePanel(s, a, quitOpt ? optionButton(quitOpt, on.action) : null));
  const closed = !MENU_BUILDERS[place] && panels.length === 0 && options.length === 0;

  // Leave sits at the top right on every screen. Two columns below: what's here (info panels,
  // including Quit job) beside what you can do (options).
  return h('div', { class: 'location-view', 'data-place': place },
    headerCanvas(place),
    h('div', { class: 'place-title' },
      h('h2', {}, PLACES[place].name),
      h('button', { class: 'btn', 'data-action': 'leave', onclick: () => on.leave() }, 'Leave')),
    h('div', { class: panels.length ? 'location-body' : 'location-body single' },
      panels.length > 0 && h('div', { class: 'location-info' }, ...panels),
      h('div', { class: 'location-actions' },
        closed && h('p', { class: 'closed' }, 'Closed for renovation — opening soon!'),
        // The employment panel already lists each job's missing requirements; don't repeat them on
        // the Apply buttons (the reason stays in the button's tooltip).
        ...renderOptionGroups(options, on.action, (o) => !(place === 'employment' && o.action.type === 'applyJob')))),
  );
}
