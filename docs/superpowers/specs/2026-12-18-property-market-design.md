# Property market and renovation: design (v1.2.0)

Date: 2026-12-18. Status: approved 2026-12-18. Its implementation plan will be written after v1.1.0 is merged. Builds on `2026-12-18-late-game-ladders-design.md` (v1.1.0), which must ship first. Extends `2026-12-08-90s-life-sim-design.md`.

## Why

After the late-game ladders, late weeks still mostly come down to work and save. The user wants late-game money to need **decisions**. In the user's words, a good late week is spent "deciding whether to renovate a property or buy another one." The user also wants property values that change, and asked for the market to be **readable**: the index and its trend shown at Metro Realty, so timing is a decision, not luck.

## Goals

- **Renovate vs buy is a real trade-off, not an obvious pick:**
  - Renovating earns a better return on its cost, but it dips net worth for a while and the property earns no rent during the works.
  - Buying keeps net worth intact, earns rent at once, and moves you up the property ladder.
- **A town-wide property market** that moves in readable booms and slumps. That makes "buy in a slump, sell in a boom" a third option next to renovating and buying.
- **The rival uses renovation and the market**, so it stays a fair pace-setter.

## Non-goals

- Fixed-term deposits: the user dropped them.
- Rent that follows the market. Rent changes only through renovation.
- Mortgages or borrowing to buy property.
- Separate markets per property or per district.
- Any way for the rival to affect the player. The market is a town fact like the week number. Neither actor can move it.

## Anti-goals

- A market swing alone must never decide a game. The index is bounded so no crash can wipe out a run.
- Renovation must not be a no-brainer, either always right or never worth it.
- Normal pacing must not shift outside its targets.
- An unreadable market: the shown trend must carry real information about the coming weeks.

## Approaches considered (market model)

1. **Booms and slumps (chosen by the user).** The market is always in a boom or a slump, each lasting several weeks, with a set weekly rate. The trend you see is real: a long slump is probably near its end. It's simple, deterministic and easy for the rival to follow.
2. **A random walk** with a slight drift. More realistic, but the week-to-week trend is mostly noise, so being able to read it barely matters. Rejected.
3. **A fixed curve drawn from the seed** at the start. Same feel as 1, but harder to tune and to change. Rejected.

## The design

The numbers are starting values. The balance pass tunes them within the targets below. Where something is my call, it says so.

### 1. The market

- `GameState` gains one shared `market` object: `{ index, phase, weeksInPhase, phaseLength, weeklyRate }`.
- **The index is stored as an integer in basis points**, with 10000 meaning 1.00×. That keeps the save free of float drift. All money computed from it is `Math.round`ed.
- **A new `stepMarket` runs once per week in `endWeek`,** before the actors are processed, using the state's RNG. So the week's values are the same for both actors, and saves replay deterministically.
  - It applies `weeklyRate` to `index` and clamps it to **7500–12500**.
  - It increments `weeksInPhase`. When `weeksInPhase` reaches `phaseLength`, or the index hits the bound in the trend's direction, the market flips to the other phase.
- **When a new phase starts,** it rolls a length and a weekly rate:
  - A boom lasts 8–14 weeks and rises 80–150 bp a week.
  - A slump lasts 6–12 weeks and falls 100–180 bp a week.
  - The ranges sit in `B` (`MARKET_*`).
- **The market cycles around the middle (the user's decision).** On average a boom gains about what a slump loses: about +1,265 bp against −1,260 bp. So the index keeps swinging both ways all game instead of drifting to the ceiling. A slight upward lean is acceptable; getting stuck near a bound is not.
- **Tested from data:** over 200 seeds × 300 weeks, the mean index from week 60 on is within 9500–10800, and the index spends under 15% of weeks within 300 bp of either bound.
- **A new game** starts at index 10000, in a boom with a rolled length.

### 2. Property value, price and sale

Let `base` be a property's data price and `idx` the index divided by 10000.

| | Formula |
|---|---|
| Buy price | `round(base × idx)` |
| Value | `round((base + renovationValue(level)) × idx)` |
| Sale price | `round(value × B.PROPERTY_SELL_RATE)` (still 0.9) |

- Net worth counts property at its **value**, so the wealth goal moves with the market.
- At the moment you buy, price and value are equal, so buying stays neutral for net worth, as it is today.
- The 10% sale loss means a quick flip doesn't pay. Only a real swing, from a slump low to a boom high, beats it. That's deliberate.
- `ActorState` gains `renovations: Partial<Record<PropertyId, { level: number; weeksLeft: number }>>`. `properties: PropertyId[]` is unchanged.
- Selling a property clears its entry. A property under renovation (`weeksLeft > 0`) can't be sold: "Wait until the works finish."

### 3. Renovation

**Action.**
- `renovateProperty({ property })` at Metro Realty, taking `B.APPLY_HOURS` (1 hour).
- You must own the property, it must be below the top level, and it must not already be under works.
- It is paid from cash first, then savings. It never takes out a loan, the same as `buyProperty` in v1.1.

**Levels, with property price P and weekly rent R:**

| Level reached | Cost | Value added | Rent added | Works (no rent) | Upkeep added |
|---|---|---|---|---|---|
| 1 | 0.15 P | 0.075 P | 0.30 R | 2 weeks | 0.10 R |
| 2 | 0.25 P | 0.125 P | 0.30 R | 3 weeks | 0.10 R |
| 3 (top) | 0.35 P | 0.175 P | 0.30 R | 4 weeks | 0.10 R |

- **The cost follows the market** (my call): a level's cost is `round(fraction × base × idx)`, and its value added is also scaled by `idx`. Renovating is then neutral to timing for net worth. Renovating in a slump is cheaper for the same rent rise, which is a mild timing angle that is consistent with buying.
- **The level goes up when you pay** (my call):
  - The value added counts at once, so the net worth dip is half the cost from day one.
  - The added rent and the added upkeep start only when the works finish.
  - `renovations[p].level` is the current level. `weeksLeft > 0` means works are in progress.
  - `renovationValue(level)` adds up across levels: 0.075 P at level 1, 0.2 P at level 2 and 0.375 P at level 3. The table is the source of truth, and the sketch below follows it.
- **Why these numbers.**
  - Each level adds half its cost as value, so renovating dips net worth by half the cost.
  - Rent added per dollar spent falls level by level: about 1.4%, then 0.9%, then 0.6% a week net of the added upkeep. Buying a new property gives about 0.7%.
  - So level 1 clearly beats buying, level 2 beats it somewhat, and level 3 roughly matches it. Choosing which property and which level to do next is the decision.
- **During the works** (`weeksLeft > 0`), `stepPropertyIncome` pays no rent for that property but still charges upkeep. `weeksLeft` counts down at week end. When it reaches 0, the new rent applies.
- The vacancy event doesn't pick a property that's under works.
- The repair event keeps using `base × 0.02`. My call: repairs don't scale with the market.
- The data lives in `src/content` as `RENOVATION_LEVELS`, so the numbers are tunable and tests derive from them.

### 4. Metro Realty screen

A text sketch of the screen:

```
METRO REALTY
Market  108   ▲ Rising for 5 weeks
--------------------------------------------------------
Westside Strip Mall     price $129,600   rent $1,000/wk   [Buy]
Midtown Offices         price $194,400   rent $1,450/wk   [Buy]
--------------------------------------------------------
YOUR PROPERTIES
Maple St. Duplex  Lv 1  value $34,830   rent $390/wk
   Renovate to Lv 2: $8,100, +$90/wk, 3 wks no rent   [Renovate]
   Sells for $31,347                                   [Sell]
Corner Shop  Lv 1  under works: 1 wk left
```

- **The market line** shows the index (10000 → "100"), the arrow and word "Rising" or "Falling", and "for N weeks", which is `weeksInPhase`.
- The phase length is never shown. Reading the trend is a judgement call.
- Buy and Renovate buttons show the handler's reason when they're disabled.
- **The week summary** gets one line: "Property market: rising (108)". The status screen shows each property's value and level.
- **Help:** a short "Property market" entry explaining booms and slumps, the 0.75–1.25 range and renovation.

### 5. The rival

The rival shares the market, so its conditions match the player's. Its rules:

- **Buy:** as today (the cheapest unowned property it can afford, plus a cushion), but **hard** waits for a slump or an index ≤ 10000 if it can wait. **Easy** and **normal** ignore the market.
- **Renovate:** when it can afford a renovation plus its reserve and can't yet afford its next property, it does the cheapest pending level whose rent per dollar is at least the buying yield. In practice that's levels 1 and 2.
- **Sell:** never. This is the same as today, and keeps the bot simple.
- Exact heuristics are the builder's, as long as the rival uses renovation in Normal and Long games and the pacing targets hold.

### 6. Balance targets (`npm run balance`)

- **All six Normal rows still PASS.** Re-tune the renovation numbers first, and the market ranges only within the "cycles around the middle" test, if Normal moves.
- **PROXY long** stays in 120–180, and the **tail** row (added in v1.1) stays at most about 35%.
- **New informational rows:**
  - the share of PROXY Long runs that renovate at least once (aim ≥ 80%)
  - the median index at the week each actor wins, as a check that the market isn't deciding games (aim 9000–11500)
- The market widens the p10–p90 spread. Report it; don't gate on it.

### 7. Saves

- `SAVE_VERSION` becomes **3**. v1.2 loads versions 1–3.
- An older save gets `market = { index: 10000, phase: 'boom', weeksInPhase: 0, … }` with a rolled phase length from the saved RNG, and `renovations: {}` for each actor.
- v1.1 already refuses unknown versions, so it never crashes on a v1.2 save.
- Update CLAUDE.md's `SAVE_VERSION` line.

## Code touch points

- **Engine:**
  - `types.ts`: the `GameState.market` type and `ActorState.renovations`
  - `state.ts`: new-game defaults
  - `week.ts`: `stepMarket`, works in `stepPropertyIncome`, and the `weeksLeft` countdown
  - `realestate.ts`: price, value and sale helpers that take the state, plus the `renovateProperty` handler
  - `goals.ts`: `netWorth` needs the market, so its signature takes the state or the index
  - `events.ts`: the vacancy filter
- **Content:** `B.MARKET_*` and `RENOVATION_LEVELS`, plus a help entry.
- **AI:** `bot.ts` rules as above.
- **UI:** realty panel, week summary, status screen.
- **Save:** `save.ts` migration.
- **Tests:**
  - the market stays in bounds, flips at length and at the bounds, and is deterministic from the seed
  - price, value and sale arithmetic
  - renovation guards, works and rent
  - net worth follows the index
  - the save migration
  - the rival renovates

## Left to the builder

- Exact numbers, within the targets.
- The rival's exact heuristics.
- How `netWorth` gets the index. Passing the state is simplest, but every caller changes.

## Release

- Ships as **v1.2.0**, after v1.1.0 is merged, released and play-tested.
- **The implementation plan is written after v1.1 is merged** (my call), so it cites real code and v1.1's tuned property prices, Long goals and tail row, not the v1.1 spec's starting values.
- Branch `feat/property-market` from `main`.
- Same release steps as v1.1:
  - `release/` files, an annotated tag, the version in About, the README's "What's new in v1.2", and CLAUDE.md updates.
  - Release notes: older saves load with a neutral market starting at 100. v1.2 saves don't open in v1.1.
