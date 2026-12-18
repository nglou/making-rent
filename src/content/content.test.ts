import { describe, it, expect } from 'vitest';
import { B } from './balance';
import { PLACES } from './places';
import { COURSES, TRACK_COURSES } from './courses';
import { ABOUT_TEXT, HOW_TO_PLAY, KEYBOARD_HELP, PLACE_HELP } from './help';
import { JOBS } from './jobs';
import { APARTMENTS, APARTMENT_ORDER } from './apartments';
import { ITEMS } from './items';
import { pawnPool, salePool } from '../engine/state';
import { resaleValue } from '../engine/actor';
import { PROPERTIES } from './properties';
import { GOAL_PRESETS } from './presets';
import { RIVAL_NAME } from './characters';
import type { CourseId, Track } from '../engine/types';
import pkg from '../../package.json';

describe('content integrity', () => {
  it('every course prereq exists and prereq graph has no cycles', () => {
    const visiting = new Set<CourseId>();
    const done = new Set<CourseId>();
    const visit = (id: CourseId) => {
      expect(COURSES[id]).toBeDefined();
      if (done.has(id)) return;
      expect(visiting.has(id)).toBe(false);
      visiting.add(id);
      COURSES[id].prereqs.forEach(visit);
      visiting.delete(id);
      done.add(id);
    };
    (Object.keys(COURSES) as CourseId[]).forEach(visit);
  });

  it("every job's courses exist, place exists, and needsItem exists", () => {
    for (const j of Object.values(JOBS)) {
      j.courses.forEach((c) => expect(COURSES[c]).toBeDefined());
      expect(PLACES[j.place]).toBeDefined();
      if (j.needsItem) expect(ITEMS[j.needsItem]).toBeDefined();
    }
  });

  it('within each track, job ranks are 1..N with no gaps (a rank may hold several jobs) and every higher rank pays more', () => {
    for (const track of ['service', 'business', 'tech'] as Track[]) {
      const jobs = Object.values(JOBS).filter((j) => j.track === track);
      const ranks = [...new Set(jobs.map((j) => j.rank))].sort((a, b) => a - b);
      ranks.forEach((r, i) => expect(r).toBe(i + 1));
      for (const lo of jobs) for (const hi of jobs) if (hi.rank > lo.rank) expect(hi.wage).toBeGreaterThan(lo.wage);
    }
  });

  it('every item\'s shop is a PlaceId; clothing has dressLevel and wearWeeks; vehicles have speed', () => {
    for (const it2 of Object.values(ITEMS)) {
      expect(PLACES[it2.shop]).toBeDefined();
      if (it2.category === 'clothing') {
        expect(it2.dressLevel).toBeDefined();
        expect(it2.wearWeeks).toBeDefined();
      }
      if (it2.category === 'vehicle') expect(it2.speed).toBeDefined();
    }
  });

  it('every apartment\'s place exists; APARTMENT_ORDER rent strictly increases', () => {
    for (const a of Object.values(APARTMENTS)) expect(PLACES[a.place]).toBeDefined();
    for (let i = 1; i < APARTMENT_ORDER.length; i++) {
      expect(APARTMENTS[APARTMENT_ORDER[i]].rent).toBeGreaterThan(APARTMENTS[APARTMENT_ORDER[i - 1]].rent);
    }
  });

  it('GOAL_PRESETS: short < normal < long on every goal', () => {
    for (const k of ['wealth', 'happiness', 'education', 'career'] as const) {
      expect(GOAL_PRESETS.short[k]).toBeLessThan(GOAL_PRESETS.normal[k]);
      expect(GOAL_PRESETS.normal[k]).toBeLessThan(GOAL_PRESETS.long[k]);
    }
  });

  it('TRACK_COURSES chains start with ged and each course\'s prereqs appear earlier in its chain', () => {
    for (const chain of Object.values(TRACK_COURSES)) {
      expect(chain[0]).toBe('ged');
      chain.forEach((c, i) => COURSES[c].prereqs.forEach((p) => {
        expect(chain).toContain(p);
        expect(chain.indexOf(p)).toBeLessThan(i);
      }));
    }
  });

  it("every track tops out at rank 6, and the top job needs the track's last course", () => {
    for (const track of Object.keys(TRACK_COURSES) as Track[]) {
      const jobs = Object.values(JOBS).filter((j) => j.track === track);
      const top = Math.max(...jobs.map((j) => j.rank));
      expect(top).toBe(6);
      const last = TRACK_COURSES[track].at(-1)!;
      for (const j of jobs.filter((x) => x.rank === 6)) expect(j.courses).toContain(last);
    }
  });

  it("each track's last course is worth more points than any earlier course", () => {
    for (const chain of Object.values(TRACK_COURSES)) {
      const last = COURSES[chain.at(-1)!].points;
      for (const c of chain.slice(0, -1)) expect(last).toBeGreaterThan(COURSES[c].points);
    }
  });

  it('groceries are cheaper than diner meals', () => {
    expect(B.GROCERY_WEEK_PRICE).toBeLessThan(B.DINER_MEAL_PRICE);
  });

  it('About shows the package version', () => {
    expect(ABOUT_TEXT).toContain(`Version ${pkg.version}`);
  });

  it('properties are listed in ascending price order', () => {
    const prices = Object.values(PROPERTIES).map((p) => p.price);
    expect(prices).toEqual([...prices].sort((x, y) => x - y));
  });

  it('help names the luxury perk from data and carries no hard-coded sandbox count', () => {
    const body = HOW_TO_PLAY.find((s) => s.title === 'Luxuries')!.body;
    expect(body).toContain(`+${ITEMS.sports_car.bonusHours} hours`);
    expect(PLACE_HELP.realty).not.toMatch(/\btwo\b/);
  });

  it('no forbidden strings', () => {
    const text = JSON.stringify({ B, PLACES, COURSES, JOBS, APARTMENTS, ITEMS, PROPERTIES, GOAL_PRESETS, RIVAL_NAME, TRACK_COURSES, HOW_TO_PLAY, PLACE_HELP, KEYBOARD_HELP, ABOUT_TEXT });
    expect(text).not.toMatch(/Jones|Fast Lane|Monolith|Hi-Tech U|QT Clothing|Zalbank|Black's Market|Socket City|Rent Office/i);
  });
});

describe('item resale rules', () => {
  const ids = Object.keys(ITEMS) as (keyof typeof ITEMS)[];

  it('no item can be bought below its resale value', () => {
    for (const id of salePool()) expect(ITEMS[id].price * (1 - B.SALE_MAX), id).toBeGreaterThan(resaleValue(id));
    for (const id of pawnPool()) expect(ITEMS[id].price * B.PAWN_BUY_MIN, id).toBeGreaterThan(resaleValue(id));
    for (const id of pawnPool()) {
      expect(ITEMS[id].category, id).not.toBe('clothing');
      expect(ITEMS[id].minApartment, id).toBeUndefined();
    }
    expect(pawnPool().length).toBeGreaterThan(0);
    expect(salePool().length).toBeGreaterThan(0);
    expect(ids.length).toBeGreaterThan(pawnPool().length);
  });

  it('every item with a minimum apartment names a real apartment, and every apartment has a comfort cap', () => {
    for (const id of ids) {
      const min = ITEMS[id].minApartment;
      if (min) expect(APARTMENTS[min]).toBeDefined();
    }
    for (const apt of Object.values(APARTMENTS)) expect(apt.comfortCap).toBeGreaterThan(0);
    expect(APARTMENT_ORDER.map(a => APARTMENTS[a].comfortCap)).toEqual([...APARTMENT_ORDER.map(a => APARTMENTS[a].comfortCap)].sort((x, y) => x - y));
  });
});

