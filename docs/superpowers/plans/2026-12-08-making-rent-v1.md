# Making Rent v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an original, solo, 90s-flavoured life-sim browser game (pixel-art town, weekly hour budget, five progression ladders, a pace-setter rival, a goals-then-sandbox finish), shipped as one self-contained HTML file.

**Architecture:** A pure TypeScript rules engine (`src/engine`) acts on a single serializable `GameState`, using `applyAction(state, actor, action)` and `endWeek(state)` with a seeded RNG. All game numbers and lists live in typed data files (`src/content`). The rival is a bot (`src/ai`) that uses the same engine actions. Presentation is a canvas pixel map (`src/render`) plus plain-DOM HTML screens (`src/ui`). Vite and `vite-plugin-singlefile` inline everything into `dist/index.html`.

**Tech Stack:** TypeScript 5.9.3, Vite 5.4.21, vite-plugin-singlefile 2.0.3, Vitest 2.1.9 (+ vite-node 2.1.9), happy-dom 15.11.7 (UI tests), @fontsource/vt323 5.3.1. Node 18.20 (the dev machine's version).

**Spec:** `docs/superpowers/specs/2026-12-08-90s-life-sim-design.md`. Read it before starting any task.

## Execution settings (user requirement)

| Role | Model | Effort |
|---|---|---|
| Task implementation subagent | **Sonnet** | **medium** |
| Per-task review subagent | **Opus** | **medium** |
| Final whole-branch review | **Opus** | **high** |

Pass these as `model` / `effort` on every Agent dispatch.

**Playable-first order (user requirement):** the game is playable in the browser from **Task 11**, and every later task adds one ladder on top of a working game.

**⏸ User checkpoints.** The controller stops and **waits for the user's go-ahead** at both of these:
- **After Task 5, art review:** start the art preview page, apply any art changes, then dispatch Task 6. See Task 5, Step 7.
- **After Task 11, first playable:** start the dev server, collect feedback on feel and pacing, then dispatch Task 12. See Task 11, Step 6.

Between Tasks 12–18 there's no forced stop, but after each task the controller tells the user what's newly playable, in one line.

## Global Constraints

- Every dependency version must support **Node 18.20.2**. Use exactly the versions in Tech Stack; don't upgrade to Vite 6+/7+ or Vitest 3+.
- **Browser-only:** no server, no backend, no network requests at runtime, no CDN links.
- **One self-contained `dist/index.html`**, working from `file://`, **under 1 MB** (`scripts/check-build.mjs` enforces this).
- **Originality:** no name, character, place name, art or text from *Jones in the Fast Lane* or any other existing game. Never use the strings "Jones", "Fast Lane", "Monolith", "Hi-Tech U", "QT Clothing", "Zalbanks", "Black's Market", "Socket City" or "Rent Office" anywhere.
- No UI framework, no game engine. Use the plain DOM and Canvas 2D.
- All art is palette-indexed pixel grids defined in code. No image files.
- Engine code (`src/engine`, `src/content`, `src/ai`, `src/map`, `src/save`) must not touch `window`, `document` or `localStorage`, except `src/save/storage.ts`.
- Engine functions never mutate their input state. They `structuredClone` it, then mutate the clone.
- Money and hours are **integers** everywhere (round with `Math.round`).
- `cash` is never negative. Charges that can exceed cash go through `charge()` (cash → savings → loan).
- `hoursLeft` is never negative.
- Saves go to `localStorage` key `"making-rent/save"`, with `SAVE_VERSION = 1`.
- **Rent is collected automatically** at week end from cash, then savings, so paying is never a chore. **Sunrise Rentals also offers "Pay rent early"** (user ruling 2026-12-10, spec S103): it pays one rent period from cash and pushes `rentDueWeek` forward by `B.RENT_PERIOD_WEEKS`. Built in Task 14 alongside moving.
- The working title is **"Making Rent"**. The default rival name is **"Chip Malone"**.

## Review Focus

1. **Saving unavailable** (`localStorage` throws or is missing on `file://`, in private mode, or when full): the game stays playable and shows a one-line "Saving is off in this browser" notice; it never crashes. *Test in Task 9.*
2. **Hours edge cases**: an action or walk that needs more hours than remain is rejected with a clear reason, and hours never go negative over any sequence of actions. *Test in Task 6.*
3. **Going broke**: purchases never push cash below 0; unpaid rent leads to warning, then eviction; a broke player with no job can still get the dishwasher job. *Tests in Tasks 7, 8, 13.*
4. **Corrupt or old-version save**: the title screen explains the save couldn't be loaded and offers New Game, with no crash. *Test in Task 9.*
5. **Clicking during animations** (double-clicking a building, clicking while walking or during the rival's turn): input is ignored while busy, and no action is applied twice. *Tests in Tasks 10 and 18.*

---

## File Structure

```
package.json, tsconfig.json, vite.config.ts, index.html, .gitignore, README.md
art.html                   dev-only art preview page (never built into dist)
scripts/
  check-build.mjs          single-file + size-budget check on dist/index.html
  balance.ts               headless pacing report (vite-node)
src/
  main.ts                  boot: theme, font, App
  engine/
    types.ts               ALL shared types (state, content, actions, results)
    rng.ts                 seeded RNG (mulberry32), serializable state
    actor.ts               actor helpers (owns, dress, speed, home, charge, rank, points)
    state.ts               createNewGame, createActor, rollSale, rollPawnStock
    actions.ts             applyAction dispatcher + shared guards
    travel.ts              travel handler
    food.ts                eatMeal, buyGroceries, groceryPrice
    shopping.ts            buyItem, buyPawnItem, sellItem, itemPrice, pawnValue
    education.ts           enroll, attendClass
    career.ts              applyJob, work, quitJob, jobEligibility
    goals.ts               netWorth, measureGoals, meetsGoals, goalProgress
    bank.ts                deposit, withdraw, borrow, repay, loanLimit
    realestate.ts          buyProperty, sellProperty, realEstateUnlocked
    housing.ts             moveApartment
    relax.ts               relax, relaxGain
    events.ts              rollEvent, rollTheft
    week.ts                endWeek + ordered per-actor step functions (filled in by later tasks)
    placeActions.ts        ActionOption list per place (for UI and bot)
    testkit.ts             test helpers (test-only import)
  content/
    balance.ts             B: all tunable constants
    places.ts, courses.ts, jobs.ts, apartments.ts, items.ts, properties.ts,
    presets.ts, events.ts, characters.ts
  map/
    townMap.ts             tile layout + buildings
    path.ts                findPath, travelHours
  ai/
    bot.ts                 BotStyle, DIFFICULTY_STYLES, planNextAction, runBotWeek, runRivalWeek
    sim.ts                 simulateGame (headless)
  save/
    storage.ts             KeyValueStore, browserStore()
    save.ts                saveGame, loadGame, clearSave
  render/
    palette.ts, sprites.ts, raster.ts, mapRenderer.ts, walk.ts
  dev/
    artGallery.ts          renders the art preview page (Task 5)
  ui/
    theme.css, dom.ts, app.ts, hud.ts, mapView.ts
    screens/title.ts, newGame.ts, town.ts, location.ts, weekSummary.ts, status.ts, endScreen.ts
```

Tests live next to their sources as `*.test.ts`. UI test files start with `// @vitest-environment happy-dom`.

---

### Task 1: Project scaffold and single-file build

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `src/main.ts`, `src/ui/theme.css`, `scripts/check-build.mjs`, `src/smoke.test.ts`

**Interfaces:**
- Produces: npm scripts `dev`, `build` (= `vite build && node scripts/check-build.mjs`), `test` (= `vitest run`), `typecheck` (= `tsc --noEmit`), `balance` (= `vite-node scripts/balance.ts`). `#app` root element.

- [ ] **Step 1: Init repo and install**

```bash
git init -b main
npm init -y
npm i -D -E typescript@5.9.3 vite@5.4.21 vite-plugin-singlefile@2.0.3 vitest@2.1.9 vite-node@2.1.9 happy-dom@15.11.7
npm i -E @fontsource/vt323@5.3.1
```
Expected: installs with no `EBADENGINE` errors on Node 18.

- [ ] **Step 2: Config files**

- `package.json`: `"type": "module"`, `"private": true`, `"name": "making-rent"`, plus the scripts above.
- `tsconfig.json`: `strict`, `target ES2020`, `module ESNext`, `moduleResolution bundler`, `lib ["ES2022","DOM"]`, `noEmit`, `include ["src","scripts"]`.
- `vite.config.ts`: use `defineConfig` from `'vitest/config'`, with `base: './'`, `plugins: [viteSingleFile()]`, and `test: { environment: 'node' }`.
- `.gitignore`: `node_modules/`, `dist/`, `.superpowers/`.
- `index.html`: `<title>Making Rent</title>`, `<div id="app"></div>`, `<script type="module" src="/src/main.ts">`.
- `src/main.ts`: imports `'@fontsource/vt323/latin-400.css'` (fall back to `'@fontsource/vt323/400.css'` if that path doesn't exist) and `'./ui/theme.css'`, then renders the text "Making Rent" into `#app`.
- `theme.css`: sets `font-family: 'VT323', monospace` and a dark background.

- [ ] **Step 3: Write `scripts/check-build.mjs`**

It reads `dist/index.html` and fails (exit 1, with a message) if any of these hold:
- `dist/` contains any file other than `index.html`
- the HTML has a `<script` with `src=`, or a `<link` with an `href=` that doesn't start with `data:`
- the byte size is ≥ 1,000,000

Otherwise it prints `OK dist/index.html <N> KB`.

- [ ] **Step 4: Smoke test**

`src/smoke.test.ts`: `it('runs', () => expect(1 + 1).toBe(2))`.

- [ ] **Step 5: Verify**

Run: `npm test` → 1 passed. Run: `npm run typecheck` → no errors. Run: `npm run build` → `OK dist/index.html <N> KB`, with N < 1000. The font must be inlined (search `dist/index.html` for `data:font/woff2` or `data:application/font-woff2`).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: scaffold Making Rent (vite single-file build, vitest)"
```
The spec and this plan (`docs/`) are included in this first commit.

---

### Task 2: Core types and seeded RNG

**Files:**
- Create: `src/engine/types.ts`, `src/engine/rng.ts`
- Test: `src/engine/rng.test.ts`

**Interfaces:**
- Produces: every type below (exact names; all later tasks import from `src/engine/types.ts`) and `class Rng`.

- [ ] **Step 1: Write `src/engine/types.ts` exactly as specified**

```ts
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
  | 'business_degree' | 'mba' | 'intro_computers' | 'programming_diploma' | 'cs_degree' | 'masters_eng';
export type JobId =
  | 'dishwasher' | 'line_cook' | 'shift_manager' | 'restaurant_manager'
  | 'stock_clerk' | 'video_supervisor' | 'bank_teller' | 'loan_officer' | 'executive'
  | 'sales_associate' | 'repair_tech' | 'programmer' | 'senior_engineer' | 'cto';
export type ApartmentId = 'room' | 'studio' | 'flat' | 'penthouse';
export type ItemId =
  | 'fridge' | 'microwave' | 'tv' | 'vcr' | 'computer' | 'stereo' | 'pager' | 'bed' | 'couch'
  | 'lamp' | 'rug' | 'casual_clothes' | 'smart_clothes' | 'business_suit' | 'bicycle' | 'used_car';
export type PropertyId = 'duplex' | 'corner_shop' | 'lake_cabin' | 'apartment_block';
export type ItemCategory = 'appliance' | 'furniture' | 'electronics' | 'clothing' | 'vehicle' | 'gadget';

export interface Goals { wealth: number; happiness: number; education: number; career: number }

export interface Place { id: PlaceId; name: string }
export interface Course { id: CourseId; name: string; track: CourseTrack; cost: number; sessions: number; points: number; prereqs: CourseId[] }
export interface Job { id: JobId; name: string; place: PlaceId; track: Track; rank: 1 | 2 | 3 | 4 | 5; wage: number; courses: CourseId[]; experience: number; dress: 0 | 1 | 2 | 3; needsItem?: ItemId }
export interface Apartment { id: ApartmentId; name: string; place: PlaceId; rent: number; theftChance: number; weeklyHappiness: number; maxItems: number }
export interface Item { id: ItemId; name: string; category: ItemCategory; shop: PlaceId; price: number; comfort: number; usesSlot: boolean; stealable: boolean; dressLevel?: 1 | 2 | 3; wearWeeks?: number; speed?: number; upkeep?: number }
export interface Property { id: PropertyId; name: string; price: number; weeklyRent: number; upkeep: number }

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
  | { type: MoneyActionType; amount: number }
  | { type: 'buyProperty'; property: PropertyId }
  | { type: 'sellProperty'; property: PropertyId };

export type ActionResult =
  | { ok: true; state: GameState; messages: string[] }
  | { ok: false; error: string };

export interface WeekReport { week: number; player: string[]; rival: string[]; sale: WeeklySale; phase: Phase }
```

- [ ] **Step 2: Write failing RNG tests** (`src/engine/rng.test.ts`)

```ts
it('same seed gives same sequence', () => {
  const a = new Rng(42), b = new Rng(42);
  expect([a.next(), a.next(), a.next()]).toEqual([b.next(), b.next(), b.next()]);
});
it('state can be saved and resumed', () => {
  const a = new Rng(7); a.next(); const saved = a.state;
  const b = new Rng(saved); expect(b.next()).toBe(a.next());
});
it('next() is in [0,1)', () => { const r = new Rng(1); for (let i = 0; i < 1000; i++) { const v = r.next(); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); } });
it('int(min,max) is inclusive', () => { const r = new Rng(3); const seen = new Set<number>(); for (let i = 0; i < 500; i++) seen.add(r.int(1, 3)); expect([...seen].sort()).toEqual([1, 2, 3]); });
it('chance(0) is never true, chance(1) is always true', () => { const r = new Rng(5); for (let i = 0; i < 100; i++) { expect(r.chance(0)).toBe(false); expect(r.chance(1)).toBe(true); } });
it('pick returns an element', () => { expect(['a', 'b']).toContain(new Rng(9).pick(['a', 'b'])); });
```

- [ ] **Step 3: Run** `npx vitest run src/engine/rng.test.ts`. Expected: FAIL (module missing).

- [ ] **Step 4: Implement `class Rng`** in `src/engine/rng.ts`: `constructor(state: number)`, `state: number` (uint32), `next(): number` (mulberry32, which updates `state`), `int(min: number, max: number): number`, `chance(p: number): boolean` (`next() < p`), `pick<T>(arr: readonly T[]): T`.

- [ ] **Step 5: Run** the tests and `npm run typecheck`. Expected: PASS, no type errors.

- [ ] **Step 6: Commit** `git add src/engine && git commit -m "feat(engine): core types and seeded RNG"`

---

### Task 3: Game content data

**Files:**
- Create: `src/content/balance.ts`, `places.ts`, `courses.ts`, `jobs.ts`, `apartments.ts`, `items.ts`, `properties.ts`, `presets.ts`, `characters.ts`
- Test: `src/content/content.test.ts`

**Interfaces:**
- Produces: `B` (constants), `PLACES: Record<PlaceId, Place>`, `COURSES: Record<CourseId, Course>`, `JOBS: Record<JobId, Job>`, `APARTMENTS: Record<ApartmentId, Apartment>`, `APARTMENT_ORDER: ApartmentId[]` (room→penthouse), `ITEMS: Record<ItemId, Item>`, `PROPERTIES: Record<PropertyId, Property>`, `GOAL_PRESETS: Record<'short'|'normal'|'long', Goals>`, `RIVAL_NAME = 'Chip Malone'`, and `TRACK_COURSES: Record<Track, CourseId[]>` (ordered chain, `ged` first).

These are **starting values**; Task 19 tunes them. Names are original placeholders.

- [ ] **Step 1: Write failing integrity tests** (`content.test.ts`)

- `every course prereq exists and prereq graph has no cycles`
- `every job's courses exist, place exists, and needsItem exists`
- `within each track, job ranks are 1..N with no gaps and wage strictly increases with rank`
- `every item's shop is a PlaceId; clothing has dressLevel and wearWeeks; vehicles have speed`
- `every apartment's place exists; APARTMENT_ORDER rent strictly increases`
- `GOAL_PRESETS: short < normal < long on every goal`
- `TRACK_COURSES chains start with ged and each course's prereqs appear earlier in its chain`
- `no forbidden strings`: loop over `JSON.stringify` of all content; `expect(text).not.toMatch(/Jones|Fast Lane|Monolith|Hi-Tech U|QT Clothing|Zalbank|Black's Market|Socket City/i)`.

- [ ] **Step 2: Run** `npx vitest run src/content`. Expected: FAIL.

- [ ] **Step 3: Write the content files with these values**

`balance.ts` exports `B` (a const object):

| key | value | key | value |
|---|---|---|---|
| WEEK_HOURS | 60 | HUNGRY_HOURS_PENALTY | 15 |
| HUNGRY_HAPPINESS_PENALTY | 5 | TILES_PER_HOUR | 4 |
| ARRIVE_COST | 1 | START_CASH | 200 |
| START_HAPPINESS | 50 | RENT_PERIOD_WEEKS | 4 |
| LATE_FEE | 50 | EVICTION_HAPPINESS_PENALTY | 15 |
| DINER_MEAL_PRICE | 8 | GROCERY_WEEK_PRICE | 20 |
| MICROWAVE_GROCERY_DISCOUNT | 0.3 | FRIDGE_CAPACITY_WEEKS | 4 |
| CLASS_SESSION_HOURS | 6 | APPLY_HOURS | 1 |
| JOB_ACCEPT_CHANCE | 0.8 | SAVINGS_RATE_WEEKLY | 0.002 |
| LOAN_RATE_WEEKLY | 0.01 | LOAN_MAX_NO_JOB | 500 |
| LOAN_MAX_WAGE_WEEKS | 4 | PAWN_SELL_RATE | 0.4 |
| PAWN_BUY_MIN | 0.5 | PAWN_BUY_MAX | 0.7 |
| PAWN_STOCK_SIZE | 3 | SALE_MIN | 0.2 |
| SALE_MAX | 0.4 | REAL_ESTATE_UNLOCK_NET_WORTH | 20000 |
| PROPERTY_SELL_RATE | 0.9 | HAPPINESS_DRIFT | 4 |
| COMFORT_CAP | 6 | OVERWORK_HOURS | 40 |
| OVERWORK_PENALTY | 3 | END_AT_HOME_BONUS | 1 |
| RELAX_HOURS | 4 | RELAX_STREAK_STEP | 0.25 |
| RELAX_MIN_MULT | 0.25 | EVENT_CHANCE | 0.5 |
| MOVE_HOURS | 2 | VIDEO_RENT_PRICE | 5 |
| RELAX_BASE | `{ rest: 3, tv: 5, music: 4, video: 8 }` | BED_REST_BONUS | 2 |
| FULL_TIME_HOURS | 40 | | |

`places.ts`, with names: diner "Spud's Diner", college "Riverside Community College", bank "First Fidelity Bank", video "Quik Video", computers "Byte Bros. Computers", furniture "Fair Deal Furniture", mart "Mega Mart", pawn "Lucky's Pawn", employment "Hire Ground Employment", rentals "Sunrise Rentals", realty "Metro Realty", tower "Tower Plaza", wheels "Wheels & Deals", apt_room "Dockside Rooms", apt_studio "Elm St. Studios", apt_flat "Parkview Flats", apt_penthouse "Skyline Penthouse".

`courses.ts` (track, cost, sessions, points, prereqs):

| id | name | track | cost | sess | pts | prereqs |
|---|---|---|---|---|---|---|
| ged | Basic Skills (GED) | basic | 100 | 4 | 5 | — |
| food_safety | Food Safety Certificate | service | 150 | 3 | 5 | ged |
| restaurant_mgmt | Restaurant Management | service | 800 | 6 | 10 | food_safety |
| bookkeeping | Bookkeeping | business | 300 | 4 | 5 | ged |
| business_diploma | Business Diploma | business | 900 | 6 | 10 | bookkeeping |
| business_degree | Business Degree | business | 2000 | 10 | 15 | business_diploma |
| mba | MBA | business | 3500 | 12 | 20 | business_degree |
| intro_computers | Intro to Computers | tech | 300 | 4 | 5 | ged |
| programming_diploma | Programming Diploma | tech | 1000 | 6 | 10 | intro_computers |
| cs_degree | Computer Science Degree | tech | 2200 | 10 | 15 | programming_diploma |
| masters_eng | Masters in Engineering | tech | 3500 | 12 | 20 | cs_degree |

`jobs.ts` (place, track, rank, wage $/h, courses, experience hours in track, dress, needsItem):

| id | name | place | track | rank | wage | courses | exp | dress | item |
|---|---|---|---|---|---|---|---|---|---|
| dishwasher | Dishwasher | diner | service | 1 | 5 | — | 0 | 1 | |
| line_cook | Line Cook | diner | service | 2 | 8 | food_safety | 80 | 1 | |
| shift_manager | Shift Manager | diner | service | 3 | 12 | food_safety | 200 | 2 | |
| restaurant_manager | Restaurant Manager | diner | service | 4 | 18 | restaurant_mgmt | 400 | 2 | |
| stock_clerk | Stock Clerk | mart | business | 1 | 6 | — | 0 | 1 | |
| video_supervisor | Store Supervisor | video | business | 2 | 9 | ged | 80 | 1 | |
| bank_teller | Bank Teller | bank | business | 3 | 13 | bookkeeping | 160 | 2 | |
| loan_officer | Loan Officer | bank | business | 4 | 20 | business_diploma | 320 | 3 | |
| executive | Executive | tower | business | 5 | 35 | mba | 600 | 3 | |
| sales_associate | Sales Associate | computers | tech | 1 | 6 | — | 0 | 1 | |
| repair_tech | Repair Technician | computers | tech | 2 | 10 | intro_computers | 80 | 1 | |
| programmer | Programmer | tower | tech | 3 | 16 | programming_diploma | 200 | 2 | computer |
| senior_engineer | Senior Engineer | tower | tech | 4 | 24 | cs_degree | 400 | 2 | computer |
| cto | Chief Technology Officer | tower | tech | 5 | 40 | masters_eng | 700 | 3 | computer |

`apartments.ts` (rent per 4 weeks, theftChance/week, weeklyHappiness, maxItems): room "Dockside Rooms" apt_room 200 / 0.15 / −2 / 6; studio "Elm St. Studios" apt_studio 400 / 0.08 / 0 / 10; flat "Parkview Flats" apt_flat 800 / 0.03 / 2 / 16; penthouse "Skyline Penthouse" apt_penthouse 1600 / 0 / 4 / 99.

`items.ts` (category, shop, price, comfort, usesSlot, stealable, extras):

| id | name | cat | shop | price | comf | slot | steal | extra |
|---|---|---|---|---|---|---|---|---|
| fridge | Refrigerator | appliance | furniture | 400 | 1 | ✓ | | |
| microwave | Microwave | appliance | mart | 120 | 0 | ✓ | ✓ | |
| tv | Color TV | electronics | computers | 300 | 2 | ✓ | ✓ | |
| vcr | VCR | electronics | computers | 200 | 1 | ✓ | ✓ | |
| computer | Home Computer | electronics | computers | 1500 | 1 | ✓ | ✓ | |
| stereo | Stereo | electronics | computers | 250 | 1 | ✓ | ✓ | |
| pager | Pager | gadget | computers | 80 | 0 | | ✓ | |
| bed | Comfy Bed | furniture | furniture | 350 | 2 | ✓ | | |
| couch | Couch | furniture | furniture | 450 | 2 | ✓ | | |
| lamp | Lava Lamp | furniture | furniture | 60 | 1 | ✓ | ✓ | |
| rug | Shag Rug | furniture | furniture | 120 | 1 | ✓ | | |
| casual_clothes | Casual Clothes | clothing | mart | 40 | 0 | | | dress 1, wear 26 |
| smart_clothes | Smart Clothes | clothing | mart | 150 | 0 | | | dress 2, wear 26 |
| business_suit | Business Suit | clothing | mart | 400 | 0 | | | dress 3, wear 39 |
| bicycle | Bicycle | vehicle | wheels | 150 | 1 | | ✓ | speed 2 |
| used_car | Used Car | vehicle | wheels | 2500 | 2 | | | speed 4, upkeep 25 |

`properties.ts` (price, weeklyRent, upkeep/week): duplex "Maple St. Duplex" 30000/300/50; corner_shop "Corner Shop" 60000/550/100; lake_cabin "Lakeside Cabin" 90000/750/150; apartment_block "Harbor Apartments" 150000/1300/250.

`presets.ts`: short `{wealth:10000, happiness:60, education:20, career:3}`, normal `{50000, 75, 40, 4}`, long `{150000, 85, 70, 5}`.

- [ ] **Step 4: Run** `npx vitest run src/content` and `npm run typecheck`. Expected: PASS.

- [ ] **Step 5: Commit** `git commit -am "feat(content): starting game data"` (after `git add src/content`)

---

### Task 4: Town map and pathfinding

**Files:**
- Create: `src/map/townMap.ts`, `src/map/path.ts`
- Test: `src/map/path.test.ts`

**Interfaces:**
- Produces:
  - `interface Point { x: number; y: number }`
  - `interface Building { place: PlaceId; x: number; y: number; w: number; h: number; door: Point }`
  - `interface TownMap { cols: number; rows: number; tiles: string[]; buildings: Building[] }`
  - `TOWN: TownMap`
  - `findPath(map: TownMap, from: PlaceId, to: PlaceId): Point[]` (door to door, inclusive of both doors)
  - `travelHours(map: TownMap, from: PlaceId, to: PlaceId, speed: number): number`

- [ ] **Step 1: Write failing tests**

```ts
it('every building can reach every other building', () => {
  for (const a of TOWN.buildings) for (const b of TOWN.buildings) if (a !== b)
    expect(findPath(TOWN, a.place, b.place).length).toBeGreaterThan(1);
});
it('path starts at origin door and ends at destination door, moving one orthogonal tile per step', () => { /* check first/last equal doors; |dx|+|dy|===1 each step */ });
it('there is exactly one building per PlaceId', () => { expect(new Set(TOWN.buildings.map(b => b.place)).size).toBe(17); });
it('cheap housing is farther from downtown than the penthouse', () => {
  expect(travelHours(TOWN, 'apt_room', 'tower', 1)).toBeGreaterThan(travelHours(TOWN, 'apt_penthouse', 'tower', 1));
  expect(travelHours(TOWN, 'apt_room', 'tower', 1)).toBeGreaterThanOrEqual(4);
});
it('travelHours = ceil(steps/(TILES_PER_HOUR*speed)) + ARRIVE_COST, and no arrive cost when going to an apartment', () => {
  const steps = findPath(TOWN, 'diner', 'bank').length - 1;
  expect(travelHours(TOWN, 'diner', 'bank', 1)).toBe(Math.ceil(steps / B.TILES_PER_HOUR) + B.ARRIVE_COST);
  const s2 = findPath(TOWN, 'diner', 'apt_room').length - 1;
  expect(travelHours(TOWN, 'diner', 'apt_room', 1)).toBe(Math.ceil(s2 / B.TILES_PER_HOUR));
});
it('faster speed never costs more hours', () => { expect(travelHours(TOWN, 'apt_room', 'tower', 4)).toBeLessThan(travelHours(TOWN, 'apt_room', 'tower', 1)); });
```

- [ ] **Step 2: Run** `npx vitest run src/map`. Expected: FAIL.

- [ ] **Step 3: Implement**

- `townMap.ts`: a 24×16 tile layout as 16 strings of 24 characters (`#` road, `.` grass, `~` water, `T` tree). Place all 17 buildings, each with an in-bounds rect and a `door` tile on the building's edge that touches a `#` road tile.
  - Downtown sits centre/right: tower, bank, realty, apt_penthouse.
  - `apt_room` is at the far edge, next to the water ("Dockside").
  - The map design is the builder's call within these rules.
- `path.ts`: `findPath` runs BFS over road tiles plus the two door tiles. Treat a door as walkable only when it is the start or the goal. Throw `Error('no path')` if unreachable.
  - `travelHours` returns `Math.ceil((path.length - 1) / (B.TILES_PER_HOUR * speed))`, plus `B.ARRIVE_COST` unless `to` is an apartment place.

- [ ] **Step 4: Run** the tests. Expected: PASS.

- [ ] **Step 5: Commit** `git add src/map && git commit -m "feat(map): town layout and BFS travel"`

---

### Task 5: Pixel art, town renderer and art preview page ⏸ USER CHECKPOINT

**Why it's here:** the user wants to see and shape the pixel art early. This task depends only on Task 2 (PlaceId) and Task 4 (TOWN), and **execution pauses after it** for the user's art review.

**Files:**
- Create: `src/render/palette.ts`, `src/render/sprites.ts`, `src/render/raster.ts`, `src/render/mapRenderer.ts`, `src/render/walk.ts`, `art.html`, `src/dev/artGallery.ts`
- Test: `src/render/sprites.test.ts`, `src/render/walk.test.ts`, `src/render/hit.test.ts`

**Interfaces:**
- Consumes: `PlaceId` (Task 2), `TOWN`, `Building`, `TownMap`, `Point` (Task 4), `PLACES` (Task 3).
- Produces:
  - `PALETTE: Record<string, string>` (single-character keys → hex; `.` = transparent; 16 colours). Keys are mnemonic letters (for example `K` black, `W` white, `R` red, `Y` yellow, `G` green, `B` blue), so a person can edit sprites by hand.
  - `interface SpriteDef { w: number; h: number; rows: string[] }`, where each row is a string with one character per pixel
  - `SPRITES: Record<string, SpriteDef>`, including `grass`, `road`, `water`, `tree`, `player_a`, `player_b` (two walk frames), `rival_a`, `rival_b`, plus one 16×16 `icon_<placeId>` per place (shown on the roof and in the location header)
  - `buildingSprite(b: Building): SpriteDef` (procedural: wall and roof colours by place type, with the door at the door tile)
  - `rasterize(def: SpriteDef, scale: number): HTMLCanvasElement` (cached by def + scale)
  - `TILE = 16`
  - `drawTown(ctx: CanvasRenderingContext2D, map: TownMap, scale: number): void` (tiles, buildings, roof icons and name labels)
  - `drawActor(ctx, which: 'player' | 'rival', px: Point, frame: 0 | 1, scale: number): void`
  - `hitTest(map: TownMap, x: number, y: number, scale: number): PlaceId | null` (canvas pixel coordinates → the building under them)
  - `positionAt(path: Point[], elapsedMs: number, tilesPerSec: number): { pos: Point; frame: 0 | 1; done: boolean }` (`pos` in tile units, linearly interpolated)

**Art direction:** chunky, VGA-era (early-90s PC), original. Bright readable colours, 1px dark outlines on characters and icons, and buildings that are distinct at a glance. Never imitate any specific existing game's art. Labels on buildings use `ctx.fillText` with VT323 at the scaled size; `imageSmoothingEnabled = false` everywhere.

- [ ] **Step 1: Write failing tests**
- every SpriteDef has `rows.length === h`, every row has `length === w`, and every character is a PALETTE key or `.`
- there's an `icon_<id>` for every PlaceId
- `buildingSprite` returns dimensions `w*TILE × h*TILE` for each building
- `hitTest` at a building's centre returns its place; on a road tile it returns null
- `positionAt(path, 0)` is the first point; at full duration it's `done` and at the last point; halfway between two tiles it's interpolated; the frame alternates while moving

- [ ] **Step 2: Run** `npx vitest run src/render`. Expected: FAIL.

- [ ] **Step 3: Implement** the render modules.

- [ ] **Step 4: Build the art preview page (dev-only)**

`art.html` sits in the project root next to `index.html`, loads the VT323 font and the theme, and runs `src/dev/artGallery.ts`. It's served by `npm run dev` at `/art.html`. It isn't a build input (Vite builds only `index.html` by default), so it never reaches `dist/`. `scripts/check-build.mjs` already fails if it does.

The page shows, top to bottom:
1. **The full town**, drawn by `drawTown` at the largest integer scale that fits, with the player and rival walking a looping path between two buildings (using `positionAt`).
2. **Characters:** player and rival, both frames, at 8×, plus the animated walk cycle.
3. **Place icons:** every `icon_<placeId>` at 6×, labelled with the place name.
4. **Buildings:** each `buildingSprite` at 3×, labelled.
5. **Tiles:** grass, road, water, tree at 8×.
6. **Palette:** every key with its colour swatch and hex, so the user knows which letter is which colour when editing.

Each sprite is labelled with its `SPRITES` key and its file (`src/render/sprites.ts`), so the user can find it. Vite hot-reload redraws the page whenever `sprites.ts` or `palette.ts` is saved.

- [ ] **Step 5: Run** the tests and `npm run build`. Expected: PASS; `OK dist/index.html` (and no `art` file in `dist/`).

- [ ] **Step 6: Commit** `git add -A && git commit -m "feat(render): pixel art, town renderer, art preview page"`

- [ ] **Step 7: ⏸ USER CHECKPOINT: art review (the controller does this, not the implementer)**

Start `npm run dev` in the background, then give the user the full `/art.html` URL. Tell them they can:
- describe changes ("make the diner red-and-white striped", "the player needs a cap"), or
- edit the letter grids in `src/render/sprites.ts` themselves; the page updates on save.

**Don't start Task 6 until the user says the art is good enough to proceed.** Apply any requested changes as follow-up commits (`art: …`), keeping the Step 1 tests green. Stop the dev server once approved. Later art tweaks remain welcome at any time; they only touch `src/render/`.

---

### Task 6: Actor helpers, new game, action dispatcher, travel

**Files:**
- Create: `src/engine/actor.ts`, `src/engine/state.ts`, `src/engine/actions.ts`, `src/engine/travel.ts`, `src/engine/testkit.ts`
- Test: `src/engine/state.test.ts`, `src/engine/travel.test.ts`

**Interfaces:**
- Consumes: Task 2 types, Task 3 content, Task 4 `TOWN`, `travelHours`.
- Produces:
  - `actor.ts`:
    - `ownsItem(a, id: ItemId): boolean`
    - `countItem(a, id): number`
    - `dressLevel(a): 0|1|2|3` (max `dressLevel` of owned clothing with `weeksLeft > 0`)
    - `speedOf(a): number` (max vehicle speed, default 1)
    - `homePlace(a): PlaceId`
    - `charge(a, amount): void` (mutates: cash, then savings, then loan)
    - `careerRank(a): number` (0 if no job)
    - `eduPoints(a): number`
    - `slotsUsed(a): number`
    - `addItem(a, id): ItemInstance` (mutates; sets `weeksLeft` from `wearWeeks` or `null`)
    - `getActor(s, id): ActorState` (throws if the rival is null)
  - `state.ts`:
    - `createNewGame(opts: NewGameOptions): GameState`
    - `createActor(id, name, rng): ActorState`
    - `rollSale(rng): WeeklySale`
    - `rollPawnStock(rng): PawnOffer[]`
  - `actions.ts`:
    - `applyAction(state, actorId, action): ActionResult`
    - `type Handler = (s: GameState, a: ActorState, action: any, rng: Rng) => string[] | string`, which returns messages, or an error string. (On a rejection it must return the string **before** mutating anything.)
    - `registerHandlers(map: Partial<Record<Action['type'], Handler>>)`. Later tasks register their handlers here; `actions.ts` imports every handler module once at the bottom.
    - `ok(msgs)` / guard helpers: `needPlace(a, place)`, `needHours(a, h)`, `needCash(a, n)`, each returning an error string or `null`.
  - `testkit.ts`:
    - `newTestGame(patch?: Partial<ActorState>, opts?: Partial<NewGameOptions>): GameState`
    - `act(s, action, actor = 'player'): GameState` (expects ok)
    - `fail(s, action, actor = 'player'): string` (expects not ok, returns the error)
    - `setPlayer(s, patch): GameState`

**Rules:**
- `applyAction`:
  1. Rejects if `phase` is `'won'` or `'lost'` (`"The game is over — choose what's next"`).
  2. Clones the state, makes `new Rng(clone.rngState)`, and calls the handler.
  3. On success, writes back `clone.rngState = rng.state` and returns `{ ok: true, state: clone, messages }`.
  4. Unknown type → error.
- **Travel:**
  - error if `to === location` (`"You're already here"`)
  - `h = travelHours(TOWN, location, to, speedOf(a))`; if `h > hoursLeft`, error `"Not enough hours left this week (need N)"`
  - otherwise set location and subtract hours
- **New game:**
  - week 1, phase `'playing'`
  - `rngState = seed`
  - player from `createActor('player', playerName)`
  - rival (named `RIVAL_NAME`) unless `withRival === false`
  - sale and pawn stock rolled
- **New actor:**
  - location `apt_room`, `hoursLeft = WEEK_HOURS`, `cash = START_CASH`, `happiness = START_HAPPINESS`
  - apartment `room`, `rentDueWeek = RENT_PERIOD_WEEKS` (4)
  - one `casual_clothes` item (`weeksLeft` 26)
  - `wageMultiplier` 1, experience all 0, `botTrack` null
- **`rollSale`:** random item, with `pct = int(4,8) * 0.05` (0.20–0.40).
- **`rollPawnStock`:** `PAWN_STOCK_SIZE` random non-clothing items, each priced `Math.round(price * (PAWN_BUY_MIN + rng.next() * (PAWN_BUY_MAX - PAWN_BUY_MIN)))`.

- [ ] **Step 1: Write failing tests**

`state.test.ts`:
- `new game: week 1, playing, player at apt_room with 60 hours, $200, happiness 50, casual clothes, rent due week 4`
- `withRival false → rival null; default → rival named Chip Malone`
- `same seed → identical state` (`toEqual`)
- `sale pct between 0.2 and 0.4; pawn stock has 3 non-clothing offers`

`travel.test.ts`:
- `travel moves player and spends travelHours`
- `travel to current location is rejected`
- `travel needing more hours than left is rejected and state unchanged` (`fail` returns `/hours/i`; the original `s.player` is unchanged)
- `applyAction does not mutate input state` (deep-equal a snapshot taken before)
- `actions rejected when phase is won`
- **Review Focus #2**: `hours never go negative`. Run 300 random travel actions from `rng(1)` on a fresh game; skip rejected ones; assert `hoursLeft >= 0` after each.

- [ ] **Step 2: Run** `npx vitest run src/engine/state.test.ts src/engine/travel.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement** the files above.

- [ ] **Step 4: Run** the tests and `npm run typecheck`. Expected: PASS.

- [ ] **Step 5: Commit** `git add src/engine && git commit -m "feat(engine): new game, action dispatcher, travel"`

---

### Task 7: Jobs and food

**Files:**
- Create: `src/engine/career.ts`, `src/engine/food.ts`
- Modify: `src/engine/actions.ts` (register handlers)
- Test: `src/engine/career.test.ts`, `src/engine/food.test.ts`

**Interfaces:**
- Consumes: Task 6 guards, `dressLevel`, `ownsItem`, `testkit`.
- Produces:
  - handlers `applyJob`, `work`, `quitJob`, `eatMeal`, `buyGroceries`
  - `jobEligibility(a, id: JobId, week: number): { ok: boolean; missing: string[] }`. `missing` holds human-readable reasons such as `"Needs Food Safety Certificate"`, `"Needs 80 hrs service experience (have 12)"`, `"Needs dress level 2"` and `"Needs a Home Computer"`. Experience is waived when `a.headhunter?.job === id && a.headhunter.expiresWeek >= week`.
  - `wageOf(a): number`: `JOBS[job].wage * wageMultiplier`, rounded to cents (pay itself is rounded to whole dollars)
  - `groceryPrice(a): number`: `GROCERY_WEEK_PRICE`, reduced by `MICROWAVE_GROCERY_DISCOUNT` (rounded) if the actor owns a microwave

**Rules:**
- **`applyJob`:**
  - Location must be the job's place, OR `employment`, OR anywhere if the actor owns a pager.
  - Rejected if it's the current job, or already in `appliedThisWeek` (`"You already applied this week"`).
  - Costs `APPLY_HOURS` and pushes the job to `appliedThisWeek`.
  - If not eligible, the action is still **ok** (hours are spent) and the message lists what's missing.
  - If eligible, `rng.chance(JOB_ACCEPT_CHANCE)` decides it:
    - success: hired (job set, `wageMultiplier = 1`, headhunter cleared)
    - failure: message `"They went with someone else. Try again next week."`
- **`work {hours}`:**
  - Needs a job, being at the job's place, and an integer hours count with 1 ≤ hours ≤ `hoursLeft`.
  - Cash grows by `Math.round(wageOf * hours)`; experience in the job's track by hours; `workedThisWeek` by hours.
- **`quitJob`:** at the job's place; sets job to null.
- **`eatMeal`:** at the diner, costs 1 hour and `DINER_MEAL_PRICE`, sets `ateThisWeek = true`.
- **`buyGroceries {weeks}`:** at the mart, weeks ≥ 1.
  - Without a fridge, `groceries + weeks ≤ 1`. With one, `groceries + weeks ≤ FRIDGE_CAPACITY_WEEKS`.
  - Costs `weeks * groceryPrice`, with no extra hours.

- [ ] **Step 1: Write failing tests**
- `a broke new player can get the dishwasher job` (**Review Focus #3**): over seeds 1..20, at least one seed hires, and the job is dishwasher
- `ineligible application spends 1 hour and lists missing requirements` (line_cook without food_safety → message contains "Food Safety")
- `second application to same job in a week is rejected`
- `pager allows applying from anywhere; without pager, applying for a diner job from the bank is rejected`
- `employment office can apply for any job`
- `work pays wage*hours, adds track experience and workedThisWeek`
- `work rejected for 0 hours, non-integer hours, more than hoursLeft, and when not at workplace`
- `headhunter offer waives experience until expiresWeek`
- `eatMeal at diner sets ateThisWeek, costs $8 and 1 hour; rejected elsewhere; rejected with $5 cash and cash stays 5` (**Review Focus #3**)
- `buyGroceries: 1 week ok without fridge; 2 rejected without fridge; 4 ok with fridge; 5 rejected`
- `microwave makes groceries cheaper` (`groceryPrice` = 14)

- [ ] **Step 2: Run** `npx vitest run src/engine/career.test.ts src/engine/food.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** both files and register their handlers.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `git add src/engine && git commit -m "feat(engine): jobs, work and food"`

---

### Task 8: Goals and end of week

**Files:**
- Create: `src/engine/goals.ts`, `src/engine/week.ts`
- Test: `src/engine/goals.test.ts`, `src/engine/week.test.ts`

**Interfaces:**
- Produces:
  - `netWorth(a)`: cash + savings + Σ `PROPERTIES[p].price` + Σ item pawn value (`Math.round(price * PAWN_SELL_RATE)`) − loan
  - `measureGoals(a): Goals`: `{ wealth: netWorth, happiness, education: eduPoints, career: careerRank }`
  - `meetsGoals(a, g): boolean`: all four measured values ≥ their targets
  - `goalProgress(a, g): Goals`: each value is `min(1, measured/target)`, with target 0 counting as 1
  - `endWeek(s: GameState): { state: GameState; report: WeekReport }` (pure; clones; uses and writes back `rngState`)
  - Exported per-actor **step functions**, each `(s: GameState, a: ActorState, rng: Rng, msgs: string[]) => void`, called in this exact order. Steps marked *(Task N)* are exported as **empty functions here**, and Task N fills them in. Their test lives in Task N.

| # | step | owner |
|---|---|---|
| 1 | `stepFood`: if `!ateThisWeek`: groceries > 0 → `groceries -= 1`, else `hungry = true` + "You went hungry". Else `hungry = false`. Then, without a fridge, `groceries = 0`. | **this task** |
| 2 | `stepEvents` (random event + theft) | *(Task 16)* |
| 3 | `stepRent`: see below | **this task** |
| 4 | `stepPropertyIncome` | *(Task 15)* |
| 5 | `stepVehicleUpkeep` | *(Task 13)* |
| 6 | `stepInterest` | *(Task 15)* |
| 7 | `stepWear`: clothing `weeksLeft -= 1`; at 0 remove it with "Your <name> wore out" | **this task** |
| 8 | `stepHappiness`: Δ = −`HAPPINESS_DRIFT` + `apartment.weeklyHappiness` + `min(Σ comfort, COMFORT_CAP)` − (`workedThisWeek > OVERWORK_HOURS` ? `OVERWORK_PENALTY` : 0) − (`hungry` ? `HUNGRY_HAPPINESS_PENALTY` : 0) + (`location === homePlace` ? `END_AT_HOME_BONUS` : 0); clamp 0–100 | **this task** |
| 9 | `stepRelaxStreaks` | *(Task 14)* |
| 10 | `stepHeadhunter` | *(Task 16)* |
| 11 | `stepReset`: `hoursLeft = WEEK_HOURS − (hungry ? HUNGRY_HOURS_PENALTY : 0) − hoursPenaltyNextWeek` (min 0); `hoursPenaltyNextWeek = 0`; `ateThisWeek = false`; `workedThisWeek = 0`; clear `appliedThisWeek`, `relaxedThisWeek` and `vacantThisWeek`; `location = homePlace`; `pawnStock = rollPawnStock(rng)` | **this task** |

**`stepRent`** (only when `s.week >= rentDueWeek`):
- Pay the apartment's rent from cash, then savings. If paid: `rentDueWeek += RENT_PERIOD_WEEKS`, `rentMissed = 0`.
- If not: `rentMissed += 1`.
  - When it's 1: `charge(LATE_FEE)`, `rentDueWeek = s.week + 1`, and "Rent is overdue — pay by next week or be evicted".
  - When it's ≥ 2 and not in the room: **evict**. The apartment becomes the room; slot items beyond `room.maxItems` are removed, cheapest first; happiness −= `EVICTION_HAPPINESS_PENALTY`; `rentDueWeek = s.week + RENT_PERIOD_WEEKS`; `rentMissed = 0`.
  - When it's ≥ 2 and already in the room: `loan += rent`, the same happiness penalty, then reset `rentDueWeek` and `rentMissed` as above.

**After the per-actor steps** (player, then the rival if not null): `week += 1`, `sale = rollSale(rng)`. If `phase === 'playing'`, the player meeting the goals → `'won'`; otherwise the rival meeting them → `'lost'`. The player wins a tie.

- [ ] **Step 1: Write failing tests**
- goals: net worth includes properties and pawn value and subtracts the loan; `meetsGoals` only when all four are met; `goalProgress` is clamped to 1
- `no meal + no groceries → hungry; next week has 45 hours and happiness drops`
- `groceries are eaten automatically; they spoil without a fridge`
- `rent paid on due week from cash then savings; rentDueWeek advances by 4`
- **eviction path** (**Review Focus #3**): studio, $0, rent due → week 1: late fee goes to the loan, warning, `rentMissed` 1 → next week: evicted to the room, happiness drops, slot items trimmed to 6
- `evicted while already in room adds rent to loan`
- `clothing wears out and is removed at 0`
- `overwork (>40 h) costs happiness; ending at home gives +1`
- `week increments, location reset to home, appliedThisWeek cleared, pawn stock rerolled`
- `player meeting goals → won; rival meeting goals → lost; both → won; sandbox never changes phase`
- `endWeek does not mutate input`

- [ ] **Step 2: Run** `npx vitest run src/engine/goals.test.ts src/engine/week.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "feat(engine): goals and end-of-week processing"`

---

### Task 9: Saving, UI shell, title and new-game screens

**Files:**
- Create: `src/save/storage.ts`, `src/save/save.ts`, `src/ui/dom.ts`, `src/ui/app.ts`, `src/ui/screens/title.ts`, `src/ui/screens/newGame.ts`
- Modify: `src/ui/theme.css`, `src/main.ts`
- Test: `src/save/save.test.ts`, `src/ui/screens/title.test.ts`, `src/ui/screens/newGame.test.ts`

**Interfaces:**
- Produces:
  - **Storage:**
    - `interface KeyValueStore { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }`
    - `memoryStore(): KeyValueStore`
    - `browserStore(): KeyValueStore | null`, which returns null if `localStorage` is missing or a test write throws
  - **Saves:**
    - `SAVE_KEY = 'making-rent/save'`, `SAVE_VERSION = 1`
    - `saveGame(store: KeyValueStore | null, s: GameState): boolean` (false on any throw or a null store; never throws)
    - `type LoadResult = { kind: 'none' } | { kind: 'ok'; state: GameState } | { kind: 'corrupt' } | { kind: 'incompatible'; version: unknown }`
    - `loadGame(store): LoadResult`, `clearSave(store): void`
    - The envelope is `{ version, savedAt: ISO string, state }`.
  - **DOM:** `h(tag: string, props?: Record<string, unknown>, ...children: (Node | string | null | false)[]): HTMLElement` (props: `class`, `onclick`, `disabled`, `title`, `data-*`, `value`, …)
  - **Screens:**
    - `renderTitle(p: { load: LoadResult; savingOff: boolean; onContinue(): void; onNewGame(): void }): HTMLElement`
    - `renderNewGame(p: { onStart(o: NewGameOptions): void; onBack(): void; seed: () => number }): HTMLElement`
  - **App:**
    - `class App { constructor(root: HTMLElement, store: KeyValueStore | null, deps?: Partial<AppDeps>); start(): void; state: GameState | null; busy: boolean }`
    - `AppDeps` (injected for tests): `{ animateWalk(actor: ActorId, path: Point[], speed: number): Promise<void> }`. Its default comes from `MapView` in Task 10; use an immediately-resolving stub until then.
  - **main.ts:** `new App(document.getElementById('app')!, browserStore()).start()`

**Behaviour:**
- **Title screen:**
  - Shows "Making Rent", with **Continue** only for `load.kind === 'ok'`, and **New Game** always.
  - For `corrupt` or `incompatible` it shows "Your old save couldn't be loaded."
  - **New Game** asks `confirm()` only when a valid save exists.
  - With `savingOff`, it shows "Saving is off in this browser — progress won't be kept."
- **New game screen:**
  - A name input (default "You", max 16 characters, trimmed; empty → "You").
  - Preset buttons Short / Normal / Long (Normal selected) fill four number inputs: wealth, happiness (max 100), education (max 120), career (1–5).
  - Difficulty radios (Normal default).
  - **Start** clamps the inputs and calls `onStart`.
- **Flow:** New Game → `createNewGame` → `saveGame` → town (a placeholder `<div>` until Task 10).
- **Theme CSS:**
  - VGA-like 16-colour palette variables matching `PALETTE`, the VT323 font, chunky 3px borders and `image-rendering: pixelated` on canvases.
  - Bevelled 90s buttons, with disabled buttons greyed.
  - The layout is centred, with a minimum width of 960px.

- [ ] **Step 1: Write failing tests**
- save: round trip deep-equals, including `rngState`; `no save → none`
- **Review Focus #4**: garbage JSON → `corrupt`; `{version: 99}` → `incompatible`; missing state → `corrupt`
- **Review Focus #1**: `setItem` throwing → `saveGame` returns false and doesn't throw; `saveGame(null, s)` → false
- `reloading cannot re-roll`: from one save, apply `applyJob` on two separately loaded copies → same outcome
- `clearSave` removes the key
- title (happy-dom): Continue hidden for `none` and shown for `ok`; corrupt shows "couldn't be loaded"; `savingOff` shows the notice
- new game: Long then Start passes `GOAL_PRESETS.long`; a blank name → "You"; career 9 is clamped to 5; Hard is passed through

- [ ] **Step 2: Run** `npx vitest run src/save src/ui`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests, then `npm run build`. Expected: PASS / OK.
- [ ] **Step 5: Commit** `git commit -m "feat: versioned saves, UI shell, title and new-game screens"`

---

### Task 10: Town screen, HUD, status screen, click-to-walk

**Files:**
- Create: `src/ui/hud.ts`, `src/ui/mapView.ts`, `src/ui/screens/town.ts`, `src/ui/screens/status.ts`
- Modify: `src/ui/app.ts`
- Test: `src/ui/hud.test.ts`, `src/ui/app.travel.test.ts`, `src/ui/screens/status.test.ts`

**Interfaces:**
- Consumes: `drawTown`, `drawActor`, `hitTest`, `positionAt`, `TILE` (Task 5); `findPath` (Task 4); `goalProgress`, `measureGoals` (Task 8); `App`, `saveGame` (Task 9).
- Produces:
  - `renderHud(s: GameState): HTMLElement`: "WEEK n", an hours bar with "h/60", cash `$1,240`, "Rent due in N wk" (or "Rent OVERDUE"), a "HUNGRY" tag when `hungry`, and a "SANDBOX" tag in sandbox
  - `renderGoalsPanel(s): HTMLElement`: four goal rows with the **player's** bars from `goalProgress` (rival bars come in Task 18), plus the **End Week** and **Status** buttons
  - `renderStatus(s, onClose): HTMLElement`: goals as numbers vs targets, job and wage, completed courses, apartment, possessions with wear, properties, bank balances
  - `class MapView { constructor(canvas: HTMLCanvasElement); draw(s: GameState): void; onBuildingClick(cb: (p: PlaceId) => void): void; animateWalk(actor: ActorId, path: Point[], speed: number): Promise<void>; skip(): void }`. It scales by the largest integer that fits the container; walks run at 8 tiles/sec × speed; a canvas click during a walk calls `skip()`.
  - `App` methods: `dispatch(a: Action): boolean`, `async travelTo(p: PlaceId): Promise<void>`, `showLocation(p)` (a stub that logs "You arrive at <name>" until Task 11)

**Behaviour:**
- **`dispatch`:** `applyAction(state, 'player', a)`.
  - If ok: replace the state, `saveGame`, re-render the HUD and panel, redraw the map, and push the messages to a message log under the map (latest 5 lines). If `saveGame` returns false, show the "Saving is off" line once.
  - If not ok: put the error in the log.
  - Returns `ok`.
- **`travelTo`:**
  - If `busy`, return at once (**Review Focus #5**).
  - If the target is the current location, `showLocation`.
  - Otherwise, compute the path and `dispatch({type:'travel', to})`:
    - Rejected for hours: a popup "Not enough hours to get there. End the week?" with **End Week** (calls `App.endWeek`, a no-op until Task 11) / **Cancel**.
    - Ok: `busy = true`, await `animateWalk`, `busy = false`, then `showLocation(to)`.
  - The state is saved inside `dispatch`, **before** the animation.

- [ ] **Step 1: Write failing tests** (happy-dom; inject `animateWalk` as a deferred promise)
- HUD formats `$1,240`, shows "Rent due in 2 wk", and shows HUNGRY only when hungry
- **Review Focus #5**: `travelTo('diner')` twice without resolving → hours drop once, `busy` is true; after resolving, `busy` is false
- travel saves before the animation resolves (the memory store has the new location while the walk is pending)
- travel lacking hours shows the end-week prompt and leaves the state unchanged
- status lists the job and wage and the four goal numbers

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests, then `npm run dev`: start a new game, click buildings, the character walks, hours drop, and reloading keeps the position. Confirm visually.
- [ ] **Step 5: Commit** `git commit -m "feat(ui): town screen, HUD, status, click-to-walk"`

---

### Task 11: Location screens, End Week, win screen — 🎮 FIRST PLAYABLE ⏸ USER CHECKPOINT

**Files:**
- Create: `src/engine/placeActions.ts`, `src/ui/screens/location.ts`, `src/ui/screens/weekSummary.ts`, `src/ui/screens/endScreen.ts`
- Modify: `src/ui/app.ts`
- Test: `src/engine/placeActions.test.ts`, `src/ui/screens/location.test.ts`, `src/ui/weekflow.test.ts`

**Interfaces:**
- Consumes: `applyAction`, `jobEligibility` (Task 7), `endWeek` (Task 8), `App` (Tasks 9–10).
- Produces:
  - `interface ActionOption { label: string; action: Action; hours: number; cost: number; enabled: boolean; reason?: string; group: string }`
  - `placeActions(s, actorId, place: PlaceId): ActionOption[]`
  - `MENU_BUILDERS: Partial<Record<PlaceId, (s: GameState, a: ActorState) => { label: string; action: Action; group: string }[]>>`. Later tasks **add entries** to this map; places without an entry get only the generic job options.
  - `renderLocation(s, place, on: { action(a: Action): void; leave(): void }): HTMLElement`
  - `INFO_PANELS: Partial<Record<PlaceId, (s: GameState, a: ActorState) => HTMLElement>>` in `location.ts`. Later tasks add entries. A place with no menu entry and no info panel shows "Closed for renovation — opening soon!"
  - `renderWeekSummary(r: WeekReport, s: GameState, onClose: () => void): HTMLElement`
  - `renderEndScreen(s, on: { retire(): void; keepLiving(): void; newGame(): void }): HTMLElement`
  - `App.showLocation(p)`, `App.endWeek()`, `App.retire()`, `App.keepLiving()`

**`placeActions` approach:**
- Gather candidates: the place's `MENU_BUILDERS` entry, plus the **generic job options**:
  - `applyJob` for each job at that place (at `employment`, every job)
  - `work` 4 / 8 / all, plus `quitJob`, when it's the actor's workplace
- For each candidate, dry-run `applyAction`: `enabled = ok`, `reason = error`. `hours` and `cost` come from the difference in `hoursLeft` and `cash`, or from content when not ok.
- Exception: `applyJob` options use `enabled = jobEligibility(...).ok`, with `reason = missing.join('; ')`.
- "All" amounts resolve to concrete numbers; options that come to 0 are omitted.
- No rule logic is duplicated here.

**Menus and panels in this task:**
- `diner`: eatMeal (Food)
- `mart`: buyGroceries 1, plus 4 with a fridge (Food)
- `employment` info: every job with rank, wage and a ✓/✗ checklist
- workplace info (any place where the player works): job, wage, hours worked this week
- home info: groceries, possessions, next rent

**Location screen:**
- An interior header (a canvas with the place icon at 4× over a wall strip; skipped when there's no 2D context), the name, the info panel, buttons grouped by `group`, and **Leave**.
- Each button shows its label plus cost, like "Work 8 hrs (+8h)" or "Eat meal ($8, 1h)". Disabled buttons show the reason in small text.
- It re-renders after each action.

**`App.endWeek`:**
1. Ignored if busy.
2. busy → `endWeek` → save → busy off.
3. Show the summary: "Week n", your messages, and "This week's sale: <item> <pct>% off at <shop>".
4. After closing it, a `won` or `lost` phase shows the end screen:
   - won: "You made it!" with **Retire** and **Keep living**
   - lost: "Chip Malone got there first." with **New game** and **Keep living anyway**
- **Retire:** a final summary (weeks played, net worth, job, education, home), then `clearSave` and back to the title.
- **Keep living:** `phase = 'sandbox'`, `rival = null`, save, back to town.

- [ ] **Step 1: Write failing tests**
- `diner shows Eat meal enabled with hours 1 and cost 8`
- `a disabled job option carries the missing reason` (line cook → `/Food Safety/`)
- `work options only at the actor's workplace; "all" equals hoursLeft`
- `placeActions does not change state`
- location: the diner button text includes `$8` and clicking calls `on.action({type:'eatMeal'})`; employment lists all 14 jobs; college (no menu yet) shows "Closed for renovation"
- week flow: `endWeek` while busy is ignored; after `endWeek` the store's save has `week + 1`; the summary lists the player messages and the sale line
- a won state shows Retire and Keep living; Keep living → sandbox, rival null, saved; Retire clears the save and shows the title

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test` and `npm run build`. Expected: PASS / OK.
- [ ] **Step 5: Commit** `git commit -m "feat: location screens, week flow, end screens — first playable"`
- [ ] **Step 6: ⏸ USER CHECKPOINT: first playable (controller).** Start `npm run dev` and give the user the URL. They can now play the core loop: walk, eat, take the dishwasher job, work, end weeks, pay rent, risk eviction, and reload to continue. Collect their feedback on feel and pacing. Apply small fixes now; bigger changes go back to the user as a plan amendment. Don't start Task 12 until the user says go.

---

### Task 12: College and education

**Files:**
- Create: `src/engine/education.ts`
- Modify: `src/engine/actions.ts`, `src/engine/placeActions.ts`, `src/ui/screens/location.ts`
- Test: `src/engine/education.test.ts`, extend `src/ui/screens/location.test.ts`

**Interfaces:**
- Produces:
  - handlers `enroll`, `attendClass`
  - `canEnroll(a, id: CourseId): string | null`
  - `sessionsLeft(a): number`
  - `MENU_BUILDERS.college` (enroll per course; attendClass)
  - `MENU_BUILDERS` for each of the four apartment places gains attendClass, offered only when that place is the actor's home and they own a computer
  - `INFO_PANELS.college`: each course with status: done / enrolled n/m / available / locked plus the missing prereq

**Rules:**
- **`enroll`:**
  - At college, not already enrolled, course not completed, prereqs completed, cash ≥ cost.
  - Charges the cost; sets `enrolled` and `sessionsDone = 0`.
- **`attendClass`:**
  - Must be enrolled, and at college, or at home if the actor owns a computer.
  - Costs `CLASS_SESSION_HOURS` and increments `sessionsDone`.
  - On reaching `course.sessions`, the course is completed, `enrolled = null`, and the message is "You completed <name>!"

- [ ] **Step 1: Write failing tests**
- enroll ged charges $100; enroll without prereqs rejected; enroll while enrolled rejected
- attendClass spends 6 h; 4 sessions completes ged (+5 eduPoints); home class only with a computer; rejected with < 6 h left
- college panel: ged "available", bookkeeping "locked"
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests; in `npm run dev`, enrol and attend classes; the course completes and line cook becomes eligible after Food Safety.
- [ ] **Step 5: Commit** `git commit -m "feat: college and courses"`

---

### Task 13: Shops, possessions, vehicles and pawn

**Files:**
- Create: `src/engine/shopping.ts`
- Modify: `src/engine/actions.ts`, `src/engine/week.ts` (`stepVehicleUpkeep`), `src/engine/placeActions.ts`, `src/ui/screens/location.ts`
- Test: `src/engine/shopping.test.ts`, extend `src/engine/week.test.ts`

**Interfaces:**
- Produces:
  - handlers `buyItem`, `buyPawnItem`, `sellItem`
  - `itemPrice(s, id): number`: `Math.round(price * (1 − pct))` when `s.sale.itemId === id`, otherwise the price
  - `pawnValue(id): number`: `Math.round(price * PAWN_SELL_RATE)`
  - `MENU_BUILDERS` for `furniture`, `computers`, `wheels`, `pawn`; the `mart` builder gains clothing and microwave
  - `INFO_PANELS` for each shop: a price list with owned marks and the sale highlight
  - `stepVehicleUpkeep`: `charge(item.upkeep)` for owned items that have one

**Rules:**
- **`buyItem`:**
  - At `item.shop`, with cash ≥ `itemPrice`.
  - If `usesSlot`, the apartment must have room: `slotsUsed < apartment.maxItems` (`"No room in your apartment"`).
  - At most one of each item id (`"You already own one"`).
  - Happiness goes up by `comfort` (clamped).
- **`buyPawnItem {index}`:** at the pawn shop, buys the offer at its listed price, with the same slot and duplicate rules, and removes the offer.
- **`sellItem {uid}`:** at the pawn shop, removes the item and adds `pawnValue` to cash.
- Vehicles affect travel automatically through `speedOf` (Task 6).

- [ ] **Step 1: Write failing tests**
- buy charges `itemPrice`; the sale applies (`{tv, 0.25}` → 225); cash short → rejected and cash unchanged (**Review Focus #3**); slots full → `/room/i`; duplicate rejected
- pawn buy at the listed price removes the offer; selling gives 40%
- owning a bicycle halves travel hours (rounded up) on a long route
- `stepVehicleUpkeep` charges the car's $25 weekly
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests; in `npm run dev`, buy a fridge, stock 4 weeks of groceries, buy a bike, and see shorter walks.
- [ ] **Step 5: Commit** `git commit -m "feat: shops, possessions, vehicles, pawn"`

---

### Task 14: Apartments and relaxing

**Files:**
- Create: `src/engine/housing.ts`, `src/engine/relax.ts`
- Modify: `src/engine/actions.ts`, `src/engine/week.ts` (`stepRelaxStreaks`), `src/engine/placeActions.ts`, `src/ui/screens/location.ts`
- Test: `src/engine/housing.test.ts`, `src/engine/relax.test.ts`, extend `week.test.ts`

**Interfaces:**
- Produces:
  - handlers `moveApartment`, `relax`
  - `relaxGain(a, kind): number`: `Math.round(base * max(RELAX_MIN_MULT, 1 − RELAX_STREAK_STEP * a.relaxStreaks[kind]))`, where base is `RELAX_BASE[kind]` (+`BED_REST_BONUS` for `rest` with a bed)
  - `MENU_BUILDERS.rentals` (move to each other apartment); `MENU_BUILDERS` for each apartment place (rest / tv / music, plus attendClass from Task 12); `MENU_BUILDERS.video` (relax video)
  - `INFO_PANELS.rentals`: rent, theft risk (Low/Med/High), capacity
  - `stepRelaxStreaks`: for each kind, `streak = relaxedThisWeek.includes(kind) ? streak + 1 : 0`

**Rules:**
- **`moveApartment`:**
  - At rentals, target ≠ current, and the actor's slot items must fit `target.maxItems` (`"Too much stuff for that place"`).
  - Cash ≥ `target.rent`. Charges the rent and `MOVE_HOURS`.
  - `rentDueWeek = s.week + RENT_PERIOD_WEEKS − 1`.
- **`relax {kind}`:**
  - `rest`, `tv` and `music` at home; `tv` needs a TV, `music` a stereo.
  - `video` at the video store needs a TV and a VCR and costs `VIDEO_RENT_PRICE`.
  - All cost `RELAX_HOURS`.
  - Happiness goes up by `relaxGain` (clamped); push the kind to `relaxedThisWeek`.

- [ ] **Step 1: Write failing tests**
- move to studio: $400, 2 h, `rentDueWeek = week+3`; same place rejected; too much stuff rejected
- rest 3 (5 with bed); tv needs a TV; video needs TV+VCR at the store and costs $5
- **diminishing returns:** `relaxStreaks.video = 2` → 4; streak 10 → floored at 2
- streak increments when used and resets when not (`endWeek`)
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests; in `npm run dev`, move to a studio and relax with the TV.
- [ ] **Step 5: Commit** `git commit -m "feat: apartments and relaxing"`

---

### Task 15: Bank and real estate

**Files:**
- Create: `src/engine/bank.ts`, `src/engine/realestate.ts`
- Modify: `src/engine/actions.ts`, `src/engine/week.ts` (`stepPropertyIncome`, `stepInterest`), `src/engine/placeActions.ts`, `src/ui/screens/location.ts`
- Test: `src/engine/bank.test.ts`, `src/engine/realestate.test.ts`, extend `week.test.ts`

**Interfaces:**
- Produces:
  - handlers `deposit`, `withdraw`, `borrow`, `repay`, `buyProperty`, `sellProperty`
  - `loanLimit(a)`: `LOAN_MAX_NO_JOB` with no job, else `Math.round(wageOf(a) * FULL_TIME_HOURS * LOAN_MAX_WAGE_WEEKS)`
  - `realEstateUnlocked(a)`: `netWorth ≥ REAL_ESTATE_UNLOCK_NET_WORTH` or the actor owns any property
  - `MENU_BUILDERS.bank`: deposit 100 / 500 / all, withdraw 100 / 500 / all, borrow 100 / 500, repay 100 / all
  - `MENU_BUILDERS.realty`: buy / sell each property
  - `INFO_PANELS.bank`: cash, savings, loan, limit
  - `INFO_PANELS.realty`: price, rent, upkeep; or "Opens to buyers with $20,000 net worth"
  - `stepPropertyIncome`: for each property, cash += `weeklyRent` unless it's in `vacantThisWeek`, then `charge(upkeep)`
  - `stepInterest`: `savings += round(savings × SAVINGS_RATE_WEEKLY)`; `loan += round(loan × LOAN_RATE_WEEKLY)`

**Rules:**
- **Bank actions:** at the bank, integer amount ≥ 1, no extra hours.
  - Deposit and withdraw are limited by what you have.
  - Borrow is allowed while `loan + amount ≤ loanLimit`.
  - Repay up to `min(loan, cash)`.
- **`buyProperty`:** needs the unlock, the property not owned, and cash ≥ price.
- **`sellProperty`:** adds `round(price × PROPERTY_SELL_RATE)` to cash.

- [ ] **Step 1: Write failing tests**
- deposit/withdraw move money and reject over-amounts; borrow up to the limit and reject over; repay is capped
- buying below $20,000 net worth is rejected (`/20,000/`); buy duplex with $30,000 works; selling returns $27,000
- property income minus upkeep; vacancy skips rent; interest on savings and loan
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests; in `npm run dev`, deposit and borrow.
- [ ] **Step 5: Commit** `git commit -m "feat: bank, loans, real estate"`

---

### Task 16: Random events, theft and the pager

**Files:**
- Create: `src/content/events.ts`, `src/engine/events.ts`
- Modify: `src/engine/week.ts` (`stepEvents`, `stepHeadhunter`), `src/engine/placeActions.ts` (`anywhereActions`), `src/ui/hud.ts` (Pager button)
- Test: `src/engine/events.test.ts`, extend `week.test.ts`

**Interfaces:**
- Produces:
  - `interface EventDef { id: string; weight: number; when?: (a: ActorState, s: GameState) => boolean; apply: (a: ActorState, s: GameState, rng: Rng) => string }`, plus `EVENTS: EventDef[]`
  - `rollEvent(s, a, rng): string | null`: with `rng.chance(EVENT_CHANCE)`, a weighted pick among the events whose `when` passes
  - `rollTheft(s, a, rng): string | null`: with `rng.chance(apartment.theftChance)`, removes a random `stealable` owned item
  - `stepEvents`: runs `rollEvent` then `rollTheft`, pushing messages
  - `stepHeadhunter`: clears `headhunter` when `expiresWeek < s.week + 1`
  - `anywhereActions(s, actorId): ActionOption[]`: applyJob options for every job when the actor owns a pager, else `[]`
  - The HUD **Pager** button (shown only when owned) opens those options

**Events.** The text is the builder's: original, wry, 90s. Happiness is clamped 0–100 in every effect.

| id | w | when | effect |
|---|---|---|---|
| raise | 3 | has job | wageMultiplier += 0.1 |
| layoff | 1 | has job, rank ≤ 4 | job = null, happiness −5 |
| flu | 3 | — | hoursPenaltyNextWeek += 10 |
| mugging | 2 | cash ≥ 100 | cash −= round(cash × 0.3) |
| found_money | 3 | — | cash += 20 |
| party | 3 | — | happiness +5 |
| landlord_fee | 2 | — | charge(round(apartment.rent × 0.25)) |
| property_repair | 2 | owns property | charge(round(random owned property price × 0.02)) |
| vacancy | 2 | owns property | push random owned property to vacantThisWeek |
| headhunter | 2 | owns pager, has job, a rank+1 job exists in same track | headhunter = { job, expiresWeek: s.week + 1 } |
| power_cut | 2 | — | happiness −3 |
| tax_refund | 2 | has job | cash += 100 |
| bonus | 1 | rank ≥ 3 | cash += round(wageOf × 20) |
| broken_appliance | 2 | owns fridge or microwave | charge(50) |
| concert | 2 | — | happiness +6, charge(30) |
| scratch_card | 1 | — | cash += 250 |
| car_trouble | 2 | owns used_car | charge(150) |
| flat_tire | 2 | owns bicycle | charge(15) |
| study_group | 2 | enrolled, sessionsLeft > 1 | sessionsDone += 1 |
| overslept | 2 | — | hoursPenaltyNextWeek += 4 |
| boss_praise | 2 | has job | happiness +3 |
| parking_ticket | 2 | owns used_car | charge(40) |
| old_friend | 2 | — | happiness +4 |
| dentist | 2 | — | charge(80) |
| laundry_disaster | 2 | owns clothing | highest-dressLevel clothing weeksLeft −= 8 (min 1) |

- [ ] **Step 1: Write failing tests**
- with `EVENT_CHANCE` forced to 1, `rollEvent` always returns a message (stub RNG or seed search)
- every event keeps cash ≥ 0 and happiness in 0–100 (run each `apply` on a rich and a broke actor that passes `when`)
- conditional events never fire when their condition fails (no job, 500 rolls: never raise/layoff/bonus/tax_refund/boss_praise)
- theft removes only stealable items and never happens in the penthouse
- 25 events, unique ids, no forbidden strings
- the headhunter offer expires after its week; `anywhereActions` is empty without a pager
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`; play a few weeks in `npm run dev` and see events in the summary.
- [ ] **Step 5: Commit** `git commit -m "feat: random events, theft, pager"`

---

### Task 17: Rival bot and headless simulation

**Files:**
- Create: `src/ai/bot.ts`, `src/ai/sim.ts`
- Test: `src/ai/bot.test.ts`

**Interfaces:**
- Consumes: `applyAction`, `endWeek`, `placeActions`, `jobEligibility`, `canEnroll`, `realEstateUnlocked`, `itemPrice`, `TRACK_COURSES`, `findPath`, `travelHours`.
- Produces:
  - `interface BotStyle { efficiency: number; mistakeRate: number; varyRelax: boolean; useSales: boolean }`
  - `DIFFICULTY_STYLES: Record<Difficulty, BotStyle>` (starting values: easy `{0.55, 0.15, false, false}`, normal `{0.7, 0.08, true, false}`, hard `{0.9, 0.02, true, true}`)
  - `PROXY_STYLE = {1, 0, true, true}` (good-player stand-in), `ROUTINE_STYLE = {1, 0, false, false}`
  - `interface BotStep { action: Action; path?: Point[]; messages: string[] }`
  - `planNextAction(s, actorId, style, rng): Action | null`
  - `runBotWeek(s, actorId, style): { state: GameState; steps: BotStep[]; illegal: number }` (does **not** call `endWeek`). If `botTrack` is null, it first sets `botTrack = rng.pick(['business','tech'])` on its clone. A rejected action increments `illegal` and ends the week. Travel steps carry `path = findPath(...)`. Cap: 60 actions.
  - `runRivalWeek(s): { state; steps }`: no-op when `rival === null` or `phase !== 'playing'`
  - `simulateGame(opts: { seed: number; goals: Goals; style: BotStyle; maxWeeks: number }): { weeksToGoals: number | null; final: Goals; illegalActions: number }` (the bot plays as `player` with `withRival: false`; win detection via `endWeek`)

**`planNextAction` priority** (the first rule that yields an action wins; "go to X" = return a travel action when not already at X):
1. If `hoursLeft <= WEEK_HOURS × (1 − efficiency)` → null. With `rng.chance(mistakeRate)` → null.
2. **Food:** `!ateThisWeek && groceries === 0` → with a fridge, buy `FRIDGE_CAPACITY_WEEKS` groceries at the mart if affordable; otherwise eat at the diner.
3. **Job:** take the highest-rank eligible job in `botTrack` (fall back to rank-1 jobs of any track) that outranks the current job and isn't in `appliedThisWeek`. Apply at the employment office or the job's place, whichever is fewer travel hours. If the next job in the track is blocked **only** by dress, buy the needed clothing at the mart if affordable.
4. **Education:** not enrolled, the next incomplete course in `TRACK_COURSES[botTrack]` passes `canEnroll`, and cash ≥ cost + 100 → enroll. Enrolled with fewer than 2 classes this week (count this week's steps) → attend (at home with a computer, else at college).
5. **Housing:** the next apartment in `APARTMENT_ORDER` with `rent × 3 + 500 ≤ cash` → move.
6. **Possessions:** priority `[fridge, bed, tv, pager, bicycle, computer, vcr, couch, stereo, microwave, used_car, lamp, rug]`; skip `computer` unless the track is tech or the bot is enrolled. Buy the first unowned item with `cash ≥ itemPrice + 300`. If `useSales`, prefer the sale item when it's unowned and affordable.
7. **Banking:** cash > 1000 → deposit `cash − 300`.
8. **Real estate:** unlocked and `cash + savings ≥ cheapest unowned price + 2000` → withdraw as needed, then buy.
9. **Happiness:** happiness < the goal and nothing relaxed this week → with `varyRelax`, the available kind with the lowest streak (ties → higher base); else `rest`.
10. **Work:** with a job, work `min(8, hoursLeft)` at the workplace.
11. Return null.

- [ ] **Step 1: Write failing tests**
- `bot never proposes an illegal action`: 3 difficulty styles + PROXY + ROUTINE, seeds 1..5, 150 weeks → `illegalActions === 0`
- `runRivalWeek only changes the rival` (`state.player` deep-equal before/after)
- `runRivalWeek is deterministic`; does nothing when the rival is null or the phase is sandbox
- `bot week ends within the cap and hoursLeft >= 0`
- `PROXY reaches short goals within 150 weeks for ≥ 4 of seeds 1..5` (a sanity check, not a pacing target)
- [ ] **Step 2: Run** `npx vitest run src/ai`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS. If the PROXY sanity check fails, fix the bot logic, not the balance numbers, and note it for Task 19.
- [ ] **Step 5: Commit** `git commit -m "feat(ai): rival bot and headless simulation"`

---

### Task 18: The rival in the game

**Files:**
- Modify: `src/ui/app.ts`, `src/ui/hud.ts`, `src/ui/screens/weekSummary.ts`, `src/ui/screens/status.ts`, `src/ui/mapView.ts`
- Test: extend `src/ui/weekflow.test.ts`, `src/ui/hud.test.ts`

**Interfaces:**
- Consumes: `runRivalWeek`, `BotStep` (Task 17).
- Produces:
  - `App.endWeek` now runs `runRivalWeek` first and plays its travel steps on the map at 4× speed, with a "Skip rival's turn" button. Then it runs `endWeek` as before (still busy-guarded).
  - The goals panel shows the rival's bars beside the player's (hidden when `rival === null`).
  - The summary adds "Chip Malone's week: …" (the last 3 rival lines).
  - The status screen adds a rival summary (hidden in sandbox).
  - The map draws the rival at their location.

- [ ] **Step 1: Write failing tests**
- after `endWeek`, the rival's state has changed (hours were used before the reset, or their job/courses/cash differ) and the save contains it
- `endWeek` while the rival animation is pending is ignored (**Review Focus #5**)
- goals panel and status hide the rival when null
- the summary includes the rival line
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests; play 5 weeks in `npm run dev`. The rival walks around, their bars rise, and Skip works.
- [ ] **Step 5: Commit** `git commit -m "feat: rival turns in the game"`

---

### Task 19: Balance pass

**Files:**
- Create: `scripts/balance.ts`, `src/ai/balance.test.ts`
- Modify: `src/content/*.ts`, `src/ai/bot.ts` (`DIFFICULTY_STYLES` only)

**Targets** (Normal goals, seeds 1..40, maxWeeks 300, median weeks-to-goals):

| bot | target median |
|---|---|
| PROXY (good-player stand-in) | 60–80 |
| rival easy | ≥ 130 |
| rival normal | 90–110 |
| rival hard | 60–75 |
| ROUTINE | strictly greater than PROXY's (variety must pay) |

PROXY and the normal rival must finish ≥ 90% of seeds within 300 weeks. Also report PROXY on Short (aim 25–40) and Long (aim 120–180).

- [ ] **Step 1: Write `scripts/balance.ts`.** One row per bot: median, p10, p90, % finished. Exit 1 if any target is missed. Run `npm run balance`. Expected (first run): some FAIL rows.
- [ ] **Step 2: Tune** only `src/content/*` values and `DIFFICULTY_STYLES`; no engine rule changes. Re-run until every row passes.
- [ ] **Step 3: Write `src/ai/balance.test.ts`** (seeds 1..8, Normal): PROXY median < normal-rival median < easy-rival median; PROXY finishes all 8 within 150 weeks.
- [ ] **Step 4: Run** `npm test`. Fix any earlier test that hard-coded a tuned number so it refers to the constant instead.
- [ ] **Step 5: Commit** `git commit -m "balance: tune pacing to spec targets"`, with the final table in the body.

---

### Task 20: Final build, README, playthrough check

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write `README.md`:** what the game is (an original 90s life-sim); how to play (double-click `dist/index.html`); build (`npm install`, `npm run build`); test (`npm test`, `npm run balance`); art preview (`npm run dev` → `/art.html`); where saves live (browser localStorage, per browser); Node 18.20+ is for development only.
- [ ] **Step 2: Run** `npm run typecheck && npm test && npm run build && npm run balance`. Expected: all pass; `OK dist/index.html <N> KB` with N < 1000.
- [ ] **Step 3: file:// check.** Open `dist/index.html` straight from disk in Chrome or Edge. New game, play 2 weeks, close, reopen → **Continue** resumes at the same week and position. No console errors.
- [ ] **Step 4: Originality sweep.** `grep -riE "jones|fast lane|monolith|hi-tech u|qt clothing|zalbank|black's market|socket city" src dist` → no matches.
- [ ] **Step 5: Commit** `git commit -m "docs: README; v1 build verified"`

Then run the final whole-branch review (**Opus, high effort**).
