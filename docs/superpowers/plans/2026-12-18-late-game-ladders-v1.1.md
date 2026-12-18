# Late-Game Ladders (v1.1.0) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give Long games more to chase in the late game: rank 6 jobs, top courses, luxury possessions that hold value, mid-tier and sandbox real estate, and a re-tuned Long preset whose work-and-deposit tail is measured.

**Architecture:** Mostly data in `src/content`. There are a few small engine rules: per-item resale value, bonus hours, a minimum apartment, a per-apartment comfort cap, property paid from savings, and move-down and eviction handling. The rival goes through the same actions. `scripts/balance.ts` gains a tail row and gates the tuning.

**Tech Stack:** TypeScript, Vite 5 + vite-plugin-singlefile, Vitest 2 (versions pinned; Node 18.20.2).

**Spec:** `docs/superpowers/specs/2026-12-18-late-game-ladders-design.md`. Read it with this plan.

## Global Constraints

- Branch: `feat/late-game-ladders`. Never commit to `main`.
- Money and hours are integers (`Math.round`). `cash` and `hoursLeft` never go negative. Charges that can exceed cash go through `charge()`.
- `engine`, `content`, `map`, `ai` and `save` never touch `window`, `document` or `localStorage`, except `src/save/storage.ts`.
- Data, not code: tunables live in `src/content` (`B`, `ITEMS`, `JOBS`, …). Tests derive from the data, with no hard-coded tuned values or hand-written id lists (fixture ids are fine).
- Test files import `describe`, `it` and `expect` from `'vitest'`. UI tests start with `// @vitest-environment happy-dom`.
- Originality: all new names are original. Never use "Jones", "Fast Lane", "Monolith", "Hi-Tech U", "QT Clothing", "Zalbanks", "Black's Market", "Socket City" or "Rent Office".
- `dist/` holds only `index.html`, and the build is under 1,000,000 bytes (`check-build.mjs`).
- Commits are conventional (`feat(engine): …`, `balance: …`), use `git add -A`, and end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. The git identity is the repo-local `nglou`.
- Every task ends with `npm test` and `npm run typecheck` green. Tasks 1–7 must keep the six Normal balance rows passing; run `npm run balance` at the end of each.

## Review Focus

1. **A luxury item bought at a discount then pawned for a profit** (weekly sale up to 40% off, or pawn stock). Expected: no item can ever be bought below its resale value. Tested in Task 2.
2. **Evicted from a Penthouse while owning an Art Collection.** Expected: it's sold at resale value, the cash is credited and listed in the week summary, and nothing vanishes silently. Tested in Task 4.
3. **A v1.0 save in the middle of a Long game, loaded in v1.1.** Expected: it loads, keeps its old goals ($150k, rank 5), and the week ends without error. Tested in Task 6.
4. **Buying a property with $50k cash and $100k savings for a $120k property.** Expected: the purchase succeeds, cash goes to 0, savings to $30k, and no loan is taken. Tested in Task 5.
5. **A Studio dweller tries to buy a Hot Tub** from the shop or the pawn shop. Expected: the shop refuses with "Needs a Flat or better", and the pawn shop never offers it. Tested in Task 2.

---

### Task 1: Rank 6 jobs and top courses

**Files:**
- Modify: `src/engine/types.ts` (the `CourseId` and `JobId` unions; `Job.rank` becomes `1 | 2 | 3 | 4 | 5 | 6`)
- Modify: `src/content/courses.ts` (3 courses; append to `TRACK_COURSES`)
- Modify: `src/content/jobs.ts` (3 jobs)
- Test: `src/content/content.test.ts`

**Interfaces:**
- Produces course ids `hospitality_exec`, `doctorate_business` and `phd_cs`, and job ids `hospitality_president`, `company_president` and `chief_scientist`.

- [ ] **Step 1: Write the failing tests** in `content.test.ts`:
  - `it('every track tops out at rank 6, and the top job needs the track's last course')`: for each `Track`, the maximum rank in `JOBS` is 6, and every rank 6 job's `courses` includes `TRACK_COURSES[track].at(-1)`.
  - `it('each track's last course is worth more points than any earlier course')`: compare against the rest of `TRACK_COURSES[track]`.
- [ ] **Step 2: Run** `npx vitest run src/content`. Expected: FAIL (max rank is 5).
- [ ] **Step 3: Add the data, with the values from spec §1:**
  - **Courses:**
    - `hospitality_exec` "Hospitality Executive Program": service, $5,000, 14 sessions, 25 points, prereq `restaurant_mgmt`.
    - `doctorate_business` "Doctorate of Business": business, $5,500, 14 sessions, 25 points, prereq `mba`.
    - `phd_cs` "PhD in Computer Science": tech, $5,500, 14 sessions, 25 points, prereq `masters_eng`.
  - **`TRACK_COURSES`:** append each course to its track.
  - **Jobs** (all at `tower`, rank 6, experience 3000, dress 3):
    - `hospitality_president` "Hospitality Group President": $52, courses `['hospitality_exec', 'business_diploma']`.
    - `company_president` "Company President": $60, courses `['doctorate_business']`.
    - `chief_scientist` "Chief Scientist": $65, courses `['phd_cs']`, needs item `computer`.
- [ ] **Step 4: Run** `npm test`, `npm run typecheck` and `npm run balance`. Expected: all pass. Normal rows PASS; Long may read OFF.
- [ ] **Step 5: Commit** `feat(content): rank 6 jobs and top courses`.

### Task 2: Item resale, minimum apartment, bonus hours, comfort cap

**Files:**
- Modify: `src/engine/types.ts`. `Item` gains `resale?: number; bonusHours?: number; minApartment?: ApartmentId`. `Apartment` gains `comfortCap: number`.
- Modify: `src/content/apartments.ts`. Add `comfortCap` (Room 6, Studio 6, Flat 12, Penthouse 20), and `export const APARTMENT_TIER: Record<ApartmentId, string> = { room: 'Room', studio: 'Studio', flat: 'Flat', penthouse: 'Penthouse' }`.
- Modify: `src/content/balance.ts` (remove `COMFORT_CAP`)
- Modify: `src/engine/actor.ts`, `src/engine/shopping.ts`, `src/engine/goals.ts`, `src/engine/state.ts` (pawn and sale pools), and `src/engine/week.ts` (`stepHappiness`, `stepReset`)
- Test: `src/engine/shopping.test.ts`, `src/engine/week.test.ts`, `src/engine/goals.test.ts`, `src/content/content.test.ts`

**Interfaces:**
- Produces in `src/engine/actor.ts`:
  - `resaleValue(id: ItemId): number`, which is `Math.round(ITEMS[id].price * (ITEMS[id].resale ?? B.PAWN_SELL_RATE))`.
  - `apartmentAllows(apt: ApartmentId, id: ItemId): boolean`, true when the item has no `minApartment` or `APARTMENT_ORDER.indexOf(apt) >= APARTMENT_ORDER.indexOf(min)`.
  - `bonusHours(a: ActorState): number`, the sum of `bonusHours` over owned items.
- Produces: `pawnValue(id)` (shopping.ts) returns `resaleValue(id)`, and `netWorth` (goals.ts) counts items at `resaleValue`.
- Produces in `src/engine/state.ts`: `pawnPool(): ItemId[]` and `salePool(): ItemId[]`, both exported for tests.

- [ ] **Step 1: Write the failing tests:**
  - **shopping.test:** `it('refuses an item above the actor's apartment with "Needs a Flat or better"')`. Pick any data item with `minApartment` from `ITEMS`, after Step 3 adds the Task 3 items in the same commit. A studio actor at the shop gets that exact error string (built from `APARTMENT_TIER`). A flat actor can buy it.
  - **content.test:** `it('no item can be bought below its resale value')`. For every item:
    - If it is in `salePool()`, then `price × (1 - B.SALE_MAX) > resaleValue`.
    - If it is in `pawnPool()`, then `price × B.PAWN_BUY_MIN > resaleValue`.
    - `pawnPool()` never contains clothing or items with `minApartment`.
  - **goals.test:** `it('net worth counts items at their resale value')`. Pick an item from `ITEMS` with `resale` set.
  - **week.test:**
    - `it('comfort counts up to the apartment's comfortCap')`: comfort 15 in a Studio gives +6, and in a Penthouse +15.
    - `it('owned bonusHours add to next week's hours')`: an owned item with `bonusHours` gives `hoursLeft` of `B.WEEK_HOURS + bonusHours` after `endWeek`.
  - **Order of work:** these tests need the Task 3 data. Do Task 2 and Task 3 as one commit: write both tasks' tests, then the Task 2 rules, then the Task 3 data. They are one review unit.
- [ ] **Step 2: Run** `npx vitest run src/engine src/content`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The three helpers in `actor.ts`.
  - **`cannotOwn`:** check `apartmentAllows` before the slot check, and return `` `Needs a ${APARTMENT_TIER[min]} or better` ``.
  - **`stepHappiness`:** use `APARTMENTS[a.apartment].comfortCap`.
  - **`stepReset`:** `Math.max(0, B.WEEK_HOURS + bonusHours(a) - …)`.
  - **`pawnPool()`:** excludes clothing, items with `minApartment`, and items with `(resale ?? B.PAWN_SELL_RATE) >= B.PAWN_BUY_MIN`.
  - **`salePool()`:** excludes items with resale `>= 1 - B.SALE_MAX`.
  - `rollPawnStock` and `rollSale` pick from these pools.
  - Fix the stale comment on `netWorth`.
- [ ] **Step 4: Run** `npm test`, `npm run typecheck` and `npm run balance`. Expected: pass, with Normal rows unchanged in median.
- [ ] **Step 5: Commit** together with Task 3 (see Task 3, Step 5).

### Task 3: Luxury items and the rival's shopping

**Files:**
- Modify: `src/engine/types.ts` (`ItemId` union)
- Modify: `src/content/items.ts`
- Modify: `src/ai/bot.ts` (`POSSESSION_PRIORITY`, and the `possessionRule` `wanted` check)
- Test: `src/content/content.test.ts`, `src/ai/bot.test.ts`

**Interfaces:**
- Consumes from Task 2: `apartmentAllows` and `resaleValue`.
- Produces item ids `waterbed`, `game_console`, `big_screen_tv`, `surround_sound`, `pinball`, `hot_tub`, `grand_piano`, `art_collection` and `sports_car`.

- [ ] **Step 1: Write the failing tests:**
  - **bot.test:** `it('never plans to buy an item its apartment does not allow')`. Give a Studio rival lots of cash and run `runBotWeek`. No `buyItem` step targets an item where `!apartmentAllows('studio', id)`, and `illegal` is 0.
  - **bot.test:** `it('buys the sports car once it can afford it with its reserve')`. Give a rival in a Penthouse who owns every cheaper priority item $40,000 cash. Within one week it owns `sports_car`.
- [ ] **Step 2: Run** `npx vitest run src/ai`. Expected: FAIL (unknown ids).
- [ ] **Step 3: Add the nine items with the exact values in spec §3's table.**
  - **Categories:** `waterbed`, `pinball`, `hot_tub`, `grand_piano` and `art_collection` are furniture. `game_console`, `big_screen_tv` and `surround_sound` are electronics. `sports_car` is a vehicle.
  - **Sports Car:** speed 4 (not higher), upkeep 60, `bonusHours: 3`. The car events (`car_trouble`, `parking_ticket`) stay keyed to `used_car` only. That's my call: the Sports Car is the trouble-free upgrade.
  - **Rival shopping:** append `'sports_car'` and `'art_collection'` to `POSSESSION_PRIORITY`, and add `apartmentAllows(a.apartment, id)` to `wanted`.
  - Check the step 1 test of Task 2 now runs on a real data item.
- [ ] **Step 4: Run** `npm test`, `npm run typecheck` and `npm run balance`. Expected: pass, Normal rows PASS.
- [ ] **Step 5: Commit** Tasks 2 and 3 together: `feat: luxury possessions with resale value, minimum apartment, bonus hours and per-apartment comfort cap`.

### Task 4: Moving down and eviction

**Files:**
- Modify: `src/engine/housing.ts` (`moveApartment`)
- Modify: `src/engine/week.ts` (the `stepRent` eviction branch)
- Test: `src/engine/housing.test.ts`, `src/engine/week.test.ts`

**Interfaces:**
- Consumes from Task 2: `apartmentAllows`, `resaleValue` and `APARTMENT_TIER`.

- [ ] **Step 1: Write the failing tests:**
  - **housing.test:** `it('blocks moving to a place too small for an owned item')`. A Penthouse actor owning `hot_tub` gets the error `Your Hot Tub needs a Flat or better` when moving to the studio. Moving to the flat succeeds.
  - **week.test:** `it('eviction sells items the room does not allow at resale value, then trims')`. Set up a Penthouse actor with `art_collection` and `hot_tub`, two missed rents and no money. After `endWeek`:
    - They own neither item.
    - Cash rose by `resaleValue('art_collection') + resaleValue('hot_tub')`, less any charges in the same week; assert using a fixture with no other charges.
    - The player messages include `Sold your Art Collection for $10,800 (no room for it)` (format `` `Sold your ${name} for $${value} (no room for it)` ``).
- [ ] **Step 2: Run** `npx vitest run src/engine/housing.test.ts src/engine/week.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **`moveApartment`:** before the slot check, find the first owned item where `!apartmentAllows(target.id, id)`. If there is one, return `` `Your ${name} needs a ${APARTMENT_TIER[min]} or better` ``.
  - **Eviction:** before `trimSlotItems`, remove each disallowed item, add its `resaleValue` to cash, and push the message.
- [ ] **Step 4: Run** `npm test` and `npm run typecheck`. Expected: pass.
- [ ] **Step 5: Commit** `feat(engine): luxury items block moving down; eviction sells them`.

### Task 5: Mid-tier and sandbox real estate, paid from savings

**Files:**
- Modify: `src/engine/types.ts` (`PropertyId` union; `Property` gains `sandbox?: boolean`)
- Modify: `src/content/properties.ts`, `src/engine/realestate.ts` (`buyProperty`), `src/ui/screens/location.ts` (`realtyPanel`) and `src/content/help.ts` (Metro Realty place help)
- Test: `src/engine/realestate.test.ts`, the realty panel in the existing location UI test file

**Interfaces:**
- Produces property ids `strip_mall`, `midtown_offices`, `office_park` (sandbox) and `grand_hotel` (sandbox).

- [ ] **Step 1: Write the failing tests:**
  - **realestate.test:** `it('pays from cash, then savings, never a loan')`. Cash $50,000 and savings $100,000 buying `strip_mall` gives cash 0, savings 30,000 and loan 0.
  - **realestate.test:** `it('refuses when cash plus savings fall short')`. The error is `` `Not enough money (need ${fmtMoney(price)})` ``, and the state is unchanged.
  - **UI test:** `it('marks sandbox properties in the realty panel')`. Every row whose property has `sandbox` contains `for after you win`.
- [ ] **Step 2: Run** the two test files. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **Data,** with the values from spec §4 (price / weekly rent / upkeep):
    - `strip_mall` "Westside Strip Mall": $120,000 / $1,000 / $180.
    - `midtown_offices` "Midtown Offices": $180,000 / $1,450 / $260.
    - `office_park` "Riverside Office Park": $250,000 / $2,100 / $400, sandbox.
    - `grand_hotel` "Grand Harbor Hotel": $400,000 / $3,300 / $600, sandbox.
  - **`buyProperty`:** take the cash part first, then the rest from savings. Don't use `charge()`, which can borrow.
  - **Realty panel:** sandbox rows append ` (for after you win)`.
  - **Help:** Metro Realty gets one sentence saying the two biggest properties are for after you win.
- [ ] **Step 4: Run** `npm test`, `npm run typecheck` and `npm run balance`. Expected: pass, Normal rows PASS.
- [ ] **Step 5: Commit** `feat(content): mid-tier and sandbox properties; buy property from savings`.

### Task 6: Save version 2

**Files:**
- Modify: `src/save/save.ts` and `CLAUDE.md` (the `SAVE_VERSION = 1` line becomes "`SAVE_VERSION = 2`; loads 1 and 2")
- Test: `src/save/save.test.ts`

**Interfaces:**
- Produces: `SAVE_VERSION = 2` and `LOADABLE_VERSIONS: readonly number[] = [1, 2]`.

- [ ] **Step 1: Write the failing tests:**
  - `it('saves with version 2')`.
  - `it('loads a version 1 save and keeps its goals')`. Build a v1-shaped envelope from `createNewGame` with goals `{ wealth: 150000, happiness: 85, education: 70, career: 5 }`. Assert `kind` is `'ok'`, the goals are unchanged, and that `endWeek` on the loaded state doesn't throw.
  - `it('reports version 3 as incompatible')`.
- [ ] **Step 2: Run** `npx vitest run src/save`. Expected: FAIL.
- [ ] **Step 3: Implement.** `loadGame` accepts any version in `LOADABLE_VERSIONS`. No migration is needed, because every new field is content-side or optional.
- [ ] **Step 4: Run** `npm test` and `npm run typecheck`. Expected: pass.
- [ ] **Step 5: Commit** `feat(save): save version 2, loads version 1 saves`.

### Task 7: The tail row

**Files:**
- Modify: `src/ai/sim.ts` and `scripts/balance.ts`
- Test: `src/ai/sim.test.ts` (create it if `simulateGame` has no test file; otherwise extend the existing one)

**Interfaces:**
- Produces: `simulateGame` additionally returns `goalWeeks: Record<keyof Goals, number | null>`, the first week each goal's measure met its target.

- [ ] **Step 1: Write the failing test:** `it('records the week each goal was first met, none after the win')`. On seed 1 with the Short preset and `PROXY_STYLE`, every `goalWeeks` value is non-null and at most `weeksToGoals`, and the maximum equals `weeksToGoals`.
- [ ] **Step 2: Run** `npx vitest run src/ai`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **`sim.ts`:** after each `endWeek`, compare `measureGoals(s.player)` with the goals.
  - **`balance.ts`:** add an AIM row, `PROXY long tail`. Per seed, tail = `weeksToGoals − max(goalWeeks.happiness, goalWeeks.education, goalWeeks.career)` (finished runs only). Print the median tail in the median column and the median share in the target column. Pass if the median of tail / weeks is at most 0.35. It doesn't affect the exit code.
- [ ] **Step 4: Run** `npm test`, `npm run typecheck` and `npm run balance`. Expected: the report shows the new row; the exit code is unchanged.
- [ ] **Step 5: Commit** `feat(balance): measure the Long work-and-deposit tail`.

### Task 8: Balance pass for the new Long preset

**Files:**
- Modify: `src/content/presets.ts`
- Modify tunables only in `src/content/*`. Bot planning fixes in `src/ai/bot.ts` are allowed only if the rival can't reach the new goals. No engine rule changes.
- Test: `src/ai/balance.test.ts` (existing; keep it fast)

- [ ] **Step 1: Set Long** to `{ wealth: 200000, happiness: 85, education: 120, career: 6 }`.
- [ ] **Step 2: Run** `npm run balance`, plus Long for each rival difficulty using a temporary local call of `simulateGame`. Don't commit that call.
- [ ] **Step 3: Tune these, in this order, until all targets hold:** Long wealth; then rank 6 `experience`; then the top courses' sessions; then Long education.
  - **Targets:**
    - The six Normal rows PASS.
    - PROXY long median is 120–180.
    - The PROXY long tail share is at most 0.35.
    - Rival easy, normal and hard each finish Long in under 300 weeks on at least 90% of seeds.
  - If a target can't be reached without an engine change, stop and report the numbers.
- [ ] **Step 4: Run** `npm test`, `npm run typecheck` and `npm run balance`. Expected: exit 0, with the Long and tail rows reading AIM. Paste the table into the commit message body.
- [ ] **Step 5: Commit** `balance: v1.1 Long preset and late-game tuning`.

### Task 9: Version, docs and release layout

**Files:**
- Modify: `vite.config.ts` (`define: { __APP_VERSION__: JSON.stringify(version) }`, with `version` read from `package.json`)
- Create: `src/globals.d.ts` (`declare const __APP_VERSION__: string;`)
- Modify: `src/content/help.ts` (`ABOUT_TEXT` gains `` `Version ${__APP_VERSION__}` ``)
- Modify: `package.json` (version 1.1.0), `.gitignore` (add `release/`), `README.md` and `CLAUDE.md`
- Test: `src/content/content.test.ts`

- [ ] **Step 1: Write the failing test:** `it('About shows the package version')`. `ABOUT_TEXT` contains `` `Version ${pkg.version}` ``, with `pkg` imported from `../../package.json`.
- [ ] **Step 2: Run** `npx vitest run src/content`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **The `define`, the global and the About line.** Bump `package.json` to 1.1.0.
  - **`.gitignore`:** add `release/`. Move the local `dist/making-rent-v1.0.0.html` and `dist/RELEASE_NOTES-v1.0.0.md` into `release/`.
  - **README:**
    - Under the status table, add the line "v1.1: late-game ladders (see What's new)".
    - Add a `## What's new in v1.1` section: rank 6 jobs, top courses, luxury items, new properties, the new Long goals, and save compatibility. v1.0 saves load and keep their goals; v1.1 saves don't open in v1.0.
    - Add a `## Releasing` section with the spec's release steps 1–4.
  - **CLAUDE.md:** the status paragraph mentions v1.1 and its spec and plan, and adds `release/` to the build notes.
- [ ] **Step 4: Run** `npm test`, `npm run typecheck` and `npm run build`. Expected: pass, and `dist/` holds only `index.html`.
- [ ] **Step 5: Commit** `chore: v1.1.0 version, About version line, README and release layout`.

---

## After the plan (not tasks)

1. Final whole-branch review (Opus/high).
2. The user plays a Long game on the branch build.
3. Once the user approves: merge `feat/late-game-ladders` into `main` with `--no-ff`, and build.
4. Write `release/making-rent-v1.1.0.html` and `release/RELEASE_NOTES-v1.1.0.md`.
5. Tag with `git tag -a v1.1.0 -m "Making Rent v1.1.0"`, then `git push origin main v1.1.0`.
6. The user creates the GitHub release.
