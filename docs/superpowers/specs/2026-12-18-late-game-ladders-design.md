# Late-game ladders: design (v1.1.0)

Date: 2026-12-18. Status: approved 2026-12-18 (revised after an Opus/high review). Implemented on `feat/late-game-ladders`: all 9 tasks done, and the final review is clean. It waits on the user's Long playthrough before the v1.1.0 merge. As shipped, rank 6 needs 3,600 experience and Long is `{200000, 85, 120, 6}`; see the README "What's new in v1.1". Extends `2026-12-08-90s-life-sim-design.md`.

## Why

In a Long playthrough, the user hit a long run of weeks with nothing to do but work and deposit, grinding toward the $150,000 wealth goal. Career (rank 5) and education were already done, and pay was the only real source of money. The user wants **more to chase** in the late game: higher-tier jobs and pay, more education, more real estate, and more to buy for the home. Today a Studio's 10 slots hold every home item in the game.

The review measured the grind as the **tail**: the weeks from the last non-wealth goal met to the win (PROXY long, median of 40 seeds). It is **60 of 102 weeks today**. Just raising pay and the wealth target makes the tail longer: 62 weeks at $250k, 82 at $350k. So this design makes the *non-wealth* ladders taller and makes late purchases worth something, not just bigger.

## Goals

- Every ladder gets more to chase late: career, education, real estate, possessions.
- Long finishes in the spec's aim of **120–180 weeks** (PROXY long).
- The tail shrinks: **at most about 35%** of the PROXY long game. It is 59% today. The review's first test of change 1 gave 42 of 113 weeks (37%).
- Late purchases are worth making: they hold their value, and some give hours back.

## Non-goals

- Approach 2 (renovation, changing property values, fixed-term deposits) is not in this release. We'll discuss it next. Per-item resale values (below) are deliberately its starting point.
- No changes to the Short or Normal presets. No new buildings or map changes.

## Anti-goals

- Normal pacing must not shift: all six Normal rows stay PASS.
- No new grind: higher pay must not just move the work-and-deposit stretch elsewhere. The new tail row measures this.
- No luxury purchase that is a net trap for the player against the rival.

## Approaches considered

1. **Taller ladders (chosen),** revised as below.
2. **Money with decisions (parked, discussed next).**
3. **Both at once.** Rejected for this release.

## The design

Every name and number is my call unless marked as the user's. Numbers are starting values that the balance pass tunes to meet the targets above.

### 1. Taller non-wealth ladders

**New top course per track** (worth 25 points each):

| Course | Track | Cost | Sessions | Prereq |
|---|---|---|---|---|
| Hospitality Executive Program | service | $5,000 | 14 | `restaurant_mgmt` |
| Doctorate of Business | business | $5,500 | 14 | `mba` |
| PhD in Computer Science | tech | $5,500 | 14 | `masters_eng` |

`TRACK_COURSES` appends each one to its track.

**New rank 6 jobs** (all at Tower Plaza, dress 3, **experience 3,000**):

| Job | Track | Wage | Courses | Needs |
|---|---|---|---|---|
| Hospitality Group President | service | $52 | Hospitality Executive Program, Business Diploma | |
| Company President | business | $60 | Doctorate of Business | |
| Chief Scientist | tech | $65 | PhD in Computer Science | computer |

**Long preset:** career 6, **education 120** (this forces a full second track, so studying competes with work for late hours), happiness 85 (unchanged: it is met by about week 18 whatever the cap), and **wealth about $200k**. Tune wealth, rank-6 experience and education together until PROXY long sits in 120–180 *and* the tail is at most about 35%. The rival (easy, normal, hard) must still be able to finish Long within the script's 300-week cap.

### 2. The tail row in the balance check

- `src/ai/sim.ts` records the week each goal is first met.
- `scripts/balance.ts` prints a **PROXY long tail** row: median weeks from the last non-wealth goal to the win, and that as a share of the game.
- It is an AIM row, with a target of at most 35%. Like the other AIM rows, it doesn't set the exit code.

### 3. Luxury possessions that pay back

**New items:**

| Item | Shop | Price | Comfort | Slot | Stealable | Resale | Needs |
|---|---|---|---|---|---|---|---|
| Waterbed | Fair Deal Furniture | $900 | 2 | yes | no | 0.4 | |
| Video Game Console | Byte Bros. Computers | $300 | 1 | yes | yes | 0.4 | |
| Big-Screen TV | Byte Bros. Computers | $2,000 | 3 | yes | yes | 0.4 | |
| Surround Sound System | Byte Bros. Computers | $1,800 | 2 | yes | yes | 0.4 | |
| Pinball Machine | Fair Deal Furniture | $3,000 | 3 | yes | no | 0.6 | |
| Hot Tub | Fair Deal Furniture | $5,000 | 4 | yes | no | 0.5 | Flat or better |
| Grand Piano | Fair Deal Furniture | $8,000 | 4 | yes | no | 0.7 | Flat or better |
| Art Collection | Fair Deal Furniture | $12,000 | 5 | yes | no | 0.9 | Flat or better |
| Sports Car | Wheels & Deals | $25,000 | 4 | no | no | 0.5 | +3 hours a week, upkeep $60 |

**Resale value per item.**
- `Item` gains an optional `resale` (default `B.PAWN_SELL_RATE`, 0.4).
- Both the pawn sell price and net worth use it (`shopping.ts` sell value, `goals.ts` netWorth). Luxury items then hold their value instead of erasing net worth.
- No-arbitrage invariant, written down and tested: an item's pawn buy price must always be above its resale value. Items with `resale ≥ B.PAWN_BUY_MIN` never appear in pawn stock.

**Bonus hours.**
- `Item` gains an optional `bonusHours`.
- `stepReset` adds the bonus hours of the items the actor owns to the week's hours. The Sports Car gives +3 hours a week instead of a speed bump that changes no trip.
- Hours stay integers.

**Minimum apartment (the user's decision).**
- `Item` gains optional `minApartment`, compared by `APARTMENT_ORDER`.
- The check lives in `cannotOwn` (`shopping.ts`), so it guards both shop and pawn buys. The Buy button shows the handler's reason: "Needs a Flat or better".
- Items with a minimum apartment never appear in pawn stock.

**Comfort cap by apartment.**
- `B.COMFORT_CAP` becomes `comfortCap` on each apartment: Room 6, Studio 6, **Flat 12, Penthouse 20**.
- The v1 items already total 15 comfort, so these caps are what let the new items count at all.
- Happiness isn't what limits the game, so this is a reward, not a pacing lever. Normal is measured as unchanged.

**The rival** adds the Sports Car and the Art Collection to its shopping list (`bot.ts`), so it uses the new content and the race stays fair. Whether it buys others is left to the builder.

### 4. Real estate the chase can use

**New mid-tier properties** in the gap where a Long game actually buys:

| Property | Price | Weekly rent | Upkeep |
|---|---|---|---|
| Westside Strip Mall | $120,000 | $1,000 | $180 |
| Midtown Offices | $180,000 | $1,450 | $260 |

**Sandbox properties**, worth buying after you win (help text and the realty row say so):

| Property | Price | Weekly rent | Upkeep |
|---|---|---|---|
| Riverside Office Park | $250,000 | $2,100 | $400 |
| Grand Harbor Hotel | $400,000 | $3,300 | $600 |

**Paying from savings.**
- `buyProperty` pays from cash first, then savings. It never takes out a loan.
- So you don't have to carry six figures in cash past a possible mugging, which takes 30% of cash.

### 5. Moving down

- **A voluntary move** to an apartment below an owned item's `minApartment` is blocked, with the reason "Your Hot Tub needs a Flat or better".
- **Eviction** first sells, at resale value, any items the new apartment doesn't allow, then applies the existing slot trim. The money goes to cash, and the week summary lists the sales.

### 6. Saves (the user's decision; changes a CLAUDE.md rule)

- `SAVE_VERSION` becomes **2**. v1.1 loads both version 1 and version 2 saves.
- v1.0 already shows "couldn't be loaded" for an unknown version, so it never crashes on a v1.1 save.
- A game already in progress keeps its own goals, because goals live in the save.
- Update CLAUDE.md's "`SAVE_VERSION = 1`" line.

### Code touch points

- `Job.rank` widens to `1..6`.
- The new ids go into the `CourseId`, `JobId`, `PropertyId` and `ItemId` unions.
- `Item` gains `resale?`, `bonusHours?` and `minApartment?`, and `Apartment` gains `comfortCap`.
- `MAX_CAREER` and `MAX_EDUCATION` stay derived from the data (they become 6 and 195).
- Help text lists are derived from the data; add the sandbox note for real estate.
- The Sports Car counts as a vehicle wherever `used_car` is special-cased only if that's sensible. The car events currently check `used_car` only. Builder's call, documented.
- Tests stay data-driven.

## Left to the builder

- Exact numbers, within the targets.
- Which other new items the rival buys.
- Whether the Sports Car shares the used-car events.

## Release

- Ships as **v1.1.0**; any follow-up fixes are v1.1.x.
- The work goes on the branch `feat/late-game-ladders`. It is merged to `main` with no fast-forward after review and the user's Long playthrough.
- **Version in the game:** inject the `package.json` version with Vite `define` and show it in Help → About.
- **Docs:**
  - Bump `package.json` to 1.1.0.
  - The README gets a new "What's new in v1.1" section and a v1.1 line under the status table.
  - Update CLAUDE.md: the status line and `SAVE_VERSION`.
- **Release steps, written out**, since the v1.0.0 steps weren't:
  1. `npm test`, `npm run typecheck`, `npm run balance` (exit 0) and `npm run build`.
  2. Copy `dist/index.html` to `release/making-rent-v1.1.0.html`, and write `release/RELEASE_NOTES-v1.1.0.md`. `release/` is git-ignored. Don't use `dist/`, which `check-build.mjs` requires to hold only `index.html` and which every build wipes. Also move the v1.0.0 files there.
  3. `git tag -a v1.1.0 -m "Making Rent v1.1.0"` on the merge commit, then `git push origin main v1.1.0` over SSH.
  4. The user creates the GitHub release in the browser and attaches the two files.
- **Release notes:**
  - The new Long row in the preset table, and the new top jobs.
  - v1.0 saves load in v1.1, and a game in progress keeps its old goals.
  - v1.1 saves don't open in v1.0.

## Next: Approach 2

To be discussed right after this design is approved: property renovation, changing property values, fixed-term deposits. Per-item `resale` is the hook for changing values.
