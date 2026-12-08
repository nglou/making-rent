# Design: 90s Life-Sim (working title "Making Rent")

Date: 2026-12-08
Status: Approved 2026-12-08

## 1. Intent and why

A solo, single-player life-simulation game in the browser, made for **nostalgia**. It captures the feel of early-90s life-sim board games like Sierra's *Jones in the Fast Lane*: a limited weekly budget of hours, a juggle between time and money, and climbing from broke to comfortable.

What the player loves and wants most is **the life-sim progression**: climbing through education, jobs, finances, apartments, possessions (appliances, furniture, electronics) and, late in the game, real-estate investments.

It's played in **short sessions**. A full game is long (about 1–2 hours), but you can pick it up for 10 minutes, play a few weeks, close the tab and carry on later.

**This is an original game.** It uses the genre's mechanics (weekly time budget, goals, jobs gated by education, an AI rival) but has its own name, town, place names, characters, art and text. Nothing is copied from *Jones in the Fast Lane* or any other existing game.

## 2. Goals, non-goals, anti-goals

**Goals**
- Deep, satisfying progression on five interlocking ladders: education, career, housing, possessions, finances/real estate.
- Every week poses a real decision about how to spend limited hours and money.
- Pick up and play: open the page and continue right where you left off (autosave every week).
- A clear finish line (goals the player sets) with a win moment, then an optional sandbox to keep playing.
- A 90s flavour: pagers, video rental, "computer courses" as the hot new thing, chunky VGA-style pixel art.

**Non-goals (v1)**
- Multiplayer, online play, accounts, cloud saves.
- Sound and music (chiptune can come later).
- Mobile/touch layout. Desktop browser with mouse is the target.
- A stock market and an economy simulation.
- Multiple save slots (one game in progress at a time).

**Anti-goals (failure even if it "works")**
- Looking or reading like a copy of *Jones in the Fast Lane*: its name, Jones, its town or location names, its ring-shaped board, its art or its jokes.
- Turning into a spreadsheet grind, where the optimal week is the same every time and the player just repeats it.
- Chores without decisions: needs (food, rent) should force trade-offs, not busywork clicks.
- Requiring an internet connection or any install beyond opening the game.

## 3. Constraints

- Runs locally in a modern desktop browser (Chrome/Edge/Firefox). **Browser-only: no server, no backend, no network calls.**
- **The shipped game is one self-contained HTML file** *(call)*, with all scripts, styles, the font and the sprites inlined (for example via `vite-plugin-singlefile` or an equivalent). You open it by double-clicking; it must work from `file://`. **Size budget: under 1 MB** (expected 300–600 KB), achieved by having no engine or framework, sprites as code-defined pixel grids, and no audio or large images in v1. Node.js is a **development-time tool only**, used to compile, run tests and build that file. Players never need it.
- Saves live in that browser's `localStorage`, so a save belongs to one browser on one machine, and clearing browser data deletes it. That's acceptable for v1.
- The development machine has **Node.js 18.20** and npm 10. Tooling versions must support Node 18 (for example Vite 5.x or 6.x, not Vite 7+), or the plan must include upgrading Node as an explicit step.
- All art is original, generated from pixel grids defined in code. No third-party sprite packs.
- Fonts: one pixel-style font under an open licence (for example SIL OFL), bundled locally rather than loaded from a CDN, so it works offline.
- The project folder is `D:\projects\making-rent` (renamed from `D:\projects\jitl` on 2026-12-08). It has no code yet and isn't a git repository.

## 4. Approaches considered

| # | Approach | Trade-offs |
|---|---|---|
| **1 (chosen)** | **TypeScript browser game: canvas for the town map, HTML/CSS for location screens, menus and HUD. Game rules in a separate pure module.** | Menus, the bulk of the game, are easy in HTML, and the rules engine is unit-testable without a browser. Cost: canvas and HTML must be kept visually consistent (shared palette and pixel font). |
| 2 | Game engine (Phaser) for everything | Smoother animation and built-in tile maps. But menu-heavy screens are much more work in an engine, and it adds a large dependency. |
| 3 | HTML/CSS only, no canvas | Simplest to build. But the town becomes a static picture with hotspots, and the walking character that gives the map its feel is lost. |

**Chosen: 1.** The user picked it. It suits a game that is mostly menus with one atmospheric map.

## 5. Decided by the user

- Solo play, for nostalgia.
- The core fun is progression through education, jobs, finances, apartments, possessions (appliances and furniture for your home) and real-estate investments.
- Deep ladders and a longer game (about 1–2 hours), with saving so sessions stay short.
- Setting: **a city with a 90s flavour.**
- Look: **a top-down pixel-art town map** (VGA-era style). You click a building and your character walks there, and walking costs hours.
- Finish line: **goals set at the start**. Once you meet them, choose to end the game or **continue as a sandbox**.
- Tech approach 1 (canvas map plus HTML screens, TypeScript).
- **The rival is a pace-setter**: slightly slower than the player on Normal, and never blocks or interferes with the player.
- Planning only for now: no implementation until the user says so.

## 6. Game design

Items marked *(call)* are proposals the user hasn't confirmed. They're sensible defaults the builder may tune.

### 6.1 Core loop

- **One turn = one week.** The player gets a budget of **60 hours** per week *(call)*.
- Everything costs hours: walking between places, working, attending class, shopping (a small fixed cost per visit), eating and relaxing.
- The player acts until the hours run out or they choose **End Week**. Unused hours are lost. Ending the week at home gives a small happiness bonus *(call)*.
- Then the **rival's week** plays out (see 6.9), weekly events resolve (rent, income, random events), and the game **autosaves**.
- The week starts with a **week summary popup**: pay received, bills, rental income, events and the rival's progress.

### 6.2 The town and walking

- A top-down tile map of roughly 20×15 tiles at 16 px per tile, scaled to an integer multiple to fit the window *(call)*. Roads connect 12–14 buildings.
- Clicking a building pathfinds along roads (BFS on the road grid) and animates the character walking there. **Hours are charged by path length**, for example 1 hour per 4 road tiles on foot *(call)*.
- Transport ladder *(call; it fits the time-versus-money theme)*: walking → **bicycle** (2× speed) → **used car** (4× speed, weekly running cost).
- Your apartment's location matters: cheap housing is on the edge of town, and the best is downtown near the jobs.
- If the walk would take more hours than you have left, the game warns you and offers to end the week instead.

**Places (names are original placeholders, final names left to the builder):**

| Place | Purpose |
|---|---|
| Home (your current apartment) | Rest/relax, eat stored food, study at home (with a computer), end the week |
| Spud's Diner | Eat a meal; service-track jobs |
| Riverside Community College | Enrol in courses and attend classes |
| First Fidelity Bank | Deposit, withdraw, loans; finance-track jobs |
| Quik Video | Rent videos (needs TV + VCR) for happiness; entry retail job |
| Byte Bros. Computers | Buy electronics; tech-track jobs |
| Fair Deal Furniture | Buy furniture and appliances |
| Mega Mart | Groceries, clothes, cheap goods; retail jobs |
| Lucky's Pawn | Sell possessions for cash; buy second-hand goods cheaply |
| Hire Ground Employment Office | See all job openings and apply for any job |
| Sunrise Rentals | Change apartment, pay rent early |
| Metro Realty | Buy and sell investment properties (late game) |
| Tower Plaza (corporate offices) | Top-tier office jobs |
| Wheels & Deals | Buy a bicycle or used car |

### 6.3 Needs (light, decision-making, not busywork)

- **Food:** you must eat at least once a week. Options: a diner meal (money + 1 hour, wherever you are), or groceries eaten at home (cheaper, but they spoil after a week unless you own a **fridge**, which stores up to 4 weeks). Skipping food means you start next week **Hungry**: −15 hours and −happiness *(call)*.
- **Rent** is due every 4 weeks. Missing it gives one warning week with a late fee. Missing it again gets you evicted to the cheapest housing, and you keep your possessions only if you can store them (otherwise some are lost) *(call)*.
- **Happiness (0–100)** drifts down slowly. It rises with possessions, better housing, relaxing, entertainment, good events and promotions, and falls with hunger, evictions, theft and overwork *(call)*.

### 6.4 Education ladder

Enrol at the college for a fee. Each course needs **N class sessions** (each session 6 hours *(call)*), attended at the college or at home if you own a computer *(call)*. Completing a course adds education points and unlocks jobs.

Course tree (about 10 courses, *(call)* on names and costs):

```
                 ┌─ Food Safety Cert ── Restaurant Management
GED/Basic Skills ┼─ Bookkeeping ── Business Diploma ── Business Degree ── MBA
                 └─ Intro to Computers ── Programming Diploma ── Comp Sci Degree ── Masters in Engineering
```

- Costs and session counts rise along each track (for example $150 and 4 sessions for an early course, up to $3,000 and 12 sessions for the top ones).
- The education goal is measured in points (each course is worth points proportional to its level).

### 6.5 Career ladder

- About 12 jobs across **three tracks**: service, business/finance and tech. Each job has a wage per hour and three requirements: **education**, **experience** (hours worked in the track) and **dress code** (clothing owned).
- Example ladders *(call)*:
  - Service: Dishwasher → Line Cook → Shift Manager → Restaurant Manager
  - Business: Stock Clerk → Video Store Supervisor → Bank Teller → Loan Officer → Executive (Tower Plaza)
  - Tech: Sales Associate (Byte Bros.) → Repair Tech → Programmer → Senior Engineer → CTO
- **Jobs are a fixed list** *(call)*. Every job always exists, and you can apply once you meet its requirements. There's no system of openings that appear and expire.
- You apply in person at the workplace or at the employment office. An application can be rejected if requirements are borderline; there's a small random factor *(call)*.
- **Working:** at your workplace, choose how many hours to work (in blocks). Pay goes to cash immediately.
- **Promotion** within a workplace when requirements are met, plus occasional raises and layoffs from events.
- A **pager** (possession) lets you **apply for jobs from anywhere**, so you don't have to walk to the workplace or employment office. It also makes "headhunter" events possible (see 6.10) *(call; 90s flavour)*.
- The career goal is measured by job tier.

### 6.6 Housing ladder

Four tiers *(call)*:

| Tier | Rent / 4 weeks | Location | Effects |
|---|---|---|---|
| Rented room | low | edge of town | high theft risk, −happiness, few possession slots |
| Studio | moderate | mid-town | some theft risk |
| Apartment | higher | near downtown | low theft risk, +happiness |
| Downtown penthouse | high | centre | no theft, big +happiness, short walks |

Moving costs a deposit and a few hours.

### 6.7 Possessions ladder

About 15 items bought at shops (new) or at the pawn shop (used, cheaper). Each one does something useful besides raising happiness *(call)*:

- **Fridge:** stores groceries for 4 weeks.
- **Stove/microwave:** cheaper home meals.
- **TV:** +happiness, and relaxing at home works better.
- **VCR:** together with a TV, renting videos gives a big happiness boost.
- **Computer:** attend classes from home; some tech jobs require it.
- **Better bed:** resting gives more happiness.
- **Couch, stereo, lamp, rug:** happiness, scaled by price.
- **Clothing (casual → smart → business suit):** dress codes for jobs. It wears out over time *(call)*.
- **Pager:** job alerts from anywhere.
- **Bicycle and used car:** see 6.2.

You can sell any item at the pawn shop for part of its value. Theft removes a random item, with probability depending on housing tier.

### 6.8 Finances and real estate

- **Cash** is carried and can be lost to muggings (events). **Bank savings** are safe and earn small weekly interest.
- **Loans:** a maximum based on your current wage, with weekly interest and repayment at the bank. Unpaid debt hurts wealth and happiness.
- **Real estate** unlocks when your net worth passes a threshold *(call)*. There are 4–5 properties at Metro Realty (for example a duplex, a corner shop, a small apartment block), each with a purchase price, weekly rent income, upkeep, and events such as repairs or vacancies. They can be sold.
- The **wealth goal** is measured as net worth: cash + savings + property values + possessions' resale value − loans.

### 6.9 Goals, rival, winning, sandbox

- **New game screen:** set four goal targets (wealth, happiness, education, career), with presets **Short / Normal / Long** plus custom sliders. Normal should take about 60–80 weeks, roughly 1.5 hours *(call)*. Choose the rival's difficulty: Easy / Normal / Hard.
- **The rival is a pace-setter, not a blocker** (user decision). They have the same goals and play under the same rules, but **the rival never interferes with the player**. Their state is a separate copy of the simulation running alongside yours: they can't take your job, buy "your" property, or trigger events that affect you. Scarce things (properties) are independent per actor.
- **Rival pace targets:** on **Normal**, the rival finishes Normal goals in about **90–110 weeks**, slower than a decent player's 60–80, so a player who makes steady progress rarely loses. **Easy** is about 130+ weeks. **Hard** is about 60–75 weeks, a real race. The balance script checks these targets.
- The rival is an original AI character with their own name and personality *(call)*. Their sprite walks the map during their turn, which can be fast-forwarded or skipped. Strategy: pick their weakest goal and take the most efficient affordable next step. Difficulty changes how well they choose and how efficiently they use their hours. The goals panel shows both progress bars.
- **Win:** when all four of your goals are met at the end of a week, a win screen appears with **"Retire"** (end the game and see a summary) and **"Keep living"** (sandbox: rival removed, goals hidden, play on forever).
- **Loss:** if the rival meets their goals first, a loss screen appears with **"New game"** or **"Keep living anyway"** (sandbox) *(call)*.

### 6.10 Random events

- 0–1 events per week, weighted, from a pool of about 25 *(call)*. Examples: a raise, layoff, the flu (−hours), theft at home, mugging (lose some cash), finding $20, a friend's party (+happiness), a rent increase, a property repair, a headhunter paging you (pager owners only) with a one-off offer to skip the experience requirement for a job, a power cut.
- Tone: light, wry 90s humour. All text is original.

### 6.12 Week-to-week variety (against the "same optimal week" anti-goal) *(call)*

There's no economy simulation, but a few light systems keep weeks from repeating:
- **Weekly sale:** each week, one shop puts one random item on sale at 20–40% off, shown in the week summary.
- **Pawn shop stock** changes every week: a few random used items at varying prices.
- **Diminishing returns on relaxing:** doing the same kind of relaxation (for example renting videos) several weeks in a row gives less happiness each time. Variety pays.
- **Random events** (6.10).
- The balance script (section 8) should flag if a simple fixed weekly routine wins Normal goals as fast as adaptive play does.

### 6.11 Saving

- **Autosave to browser `localStorage` after every completed action** (arriving somewhere, working, buying, ending the week) and when starting a new game, so closing the tab mid-week loses nothing *(call)*. One slot.
- The save includes the character's position and the **random-number generator's state**, so reloading the page can't re-roll events. A walk that's in progress is saved as already finished at its destination, so its hours are already spent.
- The title screen shows **Continue** (if a save exists) and **New Game** (asks to confirm before overwriting).
- The save format includes a version number so later versions can migrate or reject old saves cleanly.

## 7. Screens

1. **Title:** Continue / New Game.
2. **New Game:** your name, goal sliders and presets, rival difficulty.
3. **Town (main screen):** pixel map on canvas, with an HTML HUD around it: week, hours-left bar, cash, next rent due, hunger status, a goals mini-panel (you and the rival), and an End Week button.
4. **Location screens:** a pixel interior header, the place's actions as buttons, and information (job offered and requirements, items and prices, and so on). Each action shows its hour and money cost before you click.
5. **Week summary popup:** start of each week.
6. **Goals and status panel:** full detail for all ladders, plus your possessions and properties.
7. **Win / loss screens.**

Rough town-screen layout:

```
┌──────────────────────────────────────────────────────────────┐
│ WEEK 12   HOURS ██████████░░░░ 38/60   $1,240   Rent: 2 wks  │
├───────────────────────────────────────────────┬──────────────┤
│                                               │ GOALS  You/Rv│
│            [ pixel-art town map ]             │ Wealth ▓▓░ ▓░│
│                                               │ Happy  ▓▓▓ ▓▓│
│                                               │ Edu    ▓░░ ▓▓│
│                                               │ Career ▓▓░ ▓░│
│                                               │ [End Week]   │
└───────────────────────────────────────────────┴──────────────┘
```

## 8. Technical design

- **Stack:** TypeScript, Vite (a version compatible with Node 18), Vitest for tests. No UI framework *(call)*: plain DOM with small render helpers. The builder may introduce a tiny library like Preact if screen code gets unwieldy.
- **Architecture:**
  - `engine/`: pure game rules, with no DOM. The game state is one serializable object, and actions are functions `(state, action, rng) → newState + messages`. A seeded RNG makes events and the rival reproducible in tests.
  - `content/`: all game data (courses, jobs, items, apartments, properties, events, map layout, balance numbers) as typed data files, so balancing means editing data rather than code.
  - `ai/`: rival decision-making, which uses the same engine actions as the player. The game state holds two independent actor states (player and rival) that share only the week counter and the content data.
  - `render/`: canvas map renderer and pixel sprites defined as palette-indexed pixel grids in code, scaled with nearest-neighbour so they stay crisp.
  - `ui/`: HTML screens, HUD, popups, and a shared CSS theme (palette, pixel font, chunky borders) so canvas and HTML look like one game.
  - `save/`: localStorage save/load with versioning.
- **Testing focus:** engine rules (hours accounting, pay, rent and eviction, course completion, job requirements, theft and events, net worth, win detection), AI sanity (the rival makes progress and never takes illegal actions), and save round-trips. Optionally, a headless "simulate N games" balance script to check that Normal goals land at about 60–80 weeks.

## 9. Left to the builder

- Exact balance numbers (wages, prices, rent, course costs, event weights), tuned toward the pacing targets above.
- Final place names, rival name and personality, event and flavour text, all original.
- Map layout and sprite designs within the chunky VGA pixel-art style.
- The pixel font choice (open licence, bundled).
- Exact rival AI heuristics, as long as difficulty levels feel distinct.
