# Making Rent

An original, solo life-sim for the browser, in the style of early-90s PC games.

You arrive in a small pixel-art town with a little cash and a cheap room by the docks. Each week gives you 60 hours to spend walking around town, working, studying, shopping and relaxing. You climb five ladders (education, career, finances, housing, and possessions and real estate) toward goals you set at the start, while a rival named Chip Malone races you to theirs. Reach your goals first to win, then retire or keep playing in sandbox mode.

The whole game ships as a **single self-contained HTML file** (under 1 MB) that runs offline, straight from disk. It needs no install and no server.

## Status

**v1 is finished: 20 of 20 tasks done.** The work followed the [implementation plan](docs/superpowers/plans/2026-12-08-making-rent-v1.md).

| # | Task | Status |
|---|---|---|
| 1 | Project scaffold and single-file build | ✅ Done |
| 2 | Core types and seeded RNG | ✅ Done |
| 3 | Game content data (places, courses, jobs, apartments, items, properties) | ✅ Done |
| 4 | Town map and pathfinding | ✅ Done |
| 5 | Pixel art, town renderer and art preview page | ✅ Done (art approved) |
| 6 | Actor helpers, new game, action dispatcher, travel | ✅ Done |
| 7 | Jobs and food | ✅ Done |
| 8 | Goals and end of week | ✅ Done |
| 9 | Saving, UI shell, title and new-game screens | ✅ Done |
| 10 | Town screen, HUD, status screen, click-to-walk | ✅ Done |
| 11 | Location screens, End Week, win screen: **🎮 first playable** | ✅ Done |
| 12 | College and education | ✅ Done |
| 13 | Shops, possessions, vehicles and pawn | ✅ Done |
| 14 | Apartments and relaxing | ✅ Done |
| 15 | Bank and real estate | ✅ Done |
| 16 | Random events, theft and the pager | ✅ Done |
| 17 | Rival bot and headless simulation | ✅ Done |
| 18 | The rival in the game | ✅ Done |
| 19 | Balance pass | ✅ Done |
| 20 | Final build, README, playthrough check | ✅ Done |

### v1.1: late-game ladders

**Built and reviewed: 9 of 9 tasks done, final whole-branch review clean.** It is on the branch `feat/late-game-ladders` and waits on a Long playthrough before it is merged and released as v1.1.0. See [What's new in v1.1](#whats-new-in-v11) and the [v1.1 plan](docs/superpowers/plans/2026-12-18-late-game-ladders-v1.1.md).

| # | Task | Status |
|---|---|---|
| 1 | Rank 6 jobs and top courses | ✅ Done |
| 2–3 | Item resale, minimum apartment, bonus hours, comfort cap; luxury items and the rival's shopping | ✅ Done |
| 4 | Moving down and eviction with luxury items | ✅ Done |
| 5 | Mid-tier and sandbox real estate, paid from savings | ✅ Done |
| 6 | Save version 2 (loads v1 saves) | ✅ Done |
| 7 | Balance report: the Long "tail" row | ✅ Done |
| 8 | Balance pass for the new Long preset | ✅ Done |
| 9 | Version in About, README, release layout | ✅ Done |
| — | Final review fixes: shop tags, Status experience row, v1.0 save fixture | ✅ Done |
| — | Long playthrough, then merge and tag v1.1.0 | ⏳ Waiting on the playthrough |

### v1.2: property market and renovation

The design is approved ([spec](docs/superpowers/specs/2026-12-18-property-market-design.md)). Its plan will be written after v1.1 is merged.

## How to play

Open **`dist/index.html`** by double-clicking it. It runs from disk in any modern browser, with no server, no install and no network. (Run `npm run build` first if `dist/` does not exist yet.)

- Pick a goal preset (Short, Normal or Long) or set your own targets for wealth, happiness, education and career, then start a new game.
- Click a building to walk there. Walking, working, studying and relaxing all spend your 60 hours for the week.
- Eat at the diner or buy groceries, apply for jobs at Hire Ground Employment, enrol in classes at the college (or study at home with a computer), shop for furniture, computers and wheels, buy and sell at the pawn shop, move apartments or pay rent early at Sunrise Rentals, bank and borrow at First Fidelity Bank, and buy property at Metro Realty.
- Press **End Week** to pay rent and see the week summary: random events (raises, layoffs, flu, windfalls, repair bills), burglaries in unsafe apartments, and your rival's week. Missing rent risks eviction.
- Your rival, Chip Malone, races you to their own goals. Pick the rival difficulty (Easy, Normal or Hard) on the new-game screen. Reach yours first to win, then **Retire** or **Keep living** in sandbox mode.
- A Game / View / Help menu bar runs along the top: quit to the main menu, start a new game, open Status, or read **Help > How to Play**. Keyboard shortcuts: Esc, S (Status), F1 (How to Play), Alt+G / Alt+V / Alt+H (open the menus).
- The game saves automatically. Use **Continue** on the title screen to resume.

**Saves** live in your browser's `localStorage` (key `making-rent/save`), so they are per browser (some browsers also keep separate saves for each file location). Clearing site data erases them. If the browser blocks storage, the game is still playable but will not save.

## What's new in v1.1

- **Rank 6 jobs** at Tower Plaza: Hospitality Group President ($52/h), Company President ($60/h) and Chief Scientist ($65/h, needs a computer). Each needs 3,600 hours of experience in its track. The headhunter never offers rank 6.
- **Top courses**, 25 points each: Hospitality Executive Program, Doctorate of Business and PhD in Computer Science.
- **Nine luxury items:** Waterbed, Video Game Console, Big-Screen TV, Surround Sound System, Pinball Machine, Hot Tub, Grand Piano, Art Collection and Sports Car. Items have their own resale values (the Art Collection keeps 90%). The Hot Tub, Grand Piano and Art Collection need a Flat or better; you can't move down while you own one, and eviction sells them. The Sports Car is a comfort and time luxury, not an investment: it gives +3 hours a week and resells for half its price. The comfort cap is now per apartment: Room 6, Studio 6, Flat 12, Penthouse 20.
- **New properties:** Westside Strip Mall ($120k) and Midtown Offices ($180k), plus Riverside Office Park ($250k) and Grand Harbor Hotel ($400k) for after you win. Property can be bought with cash plus savings, never with a loan.
- **New Long goals:** wealth $200,000, happiness 85, education 120, career 6. Short and Normal are unchanged.
- **Saves:** v1.0 saves load in v1.1 and keep their old goals. v1.1 saves don't open in v1.0.

## Building and testing

Node **18.20+** is needed for development only. Players need nothing but a browser.

```bash
npm install
npm run dev        # dev server: game at http://localhost:5173/, art preview at /art.html
npm test           # unit tests (vitest)
npm run typecheck  # tsc --noEmit
npm run balance    # headless pacing report against the design targets
npm run build      # produces dist/index.html: one file, open it directly in a browser
```

`npm run build` also runs a check that `dist/` holds only `index.html`, that it references no external script or stylesheet, and that it is under 1,000,000 bytes (the build is well under 1 MB).

`npm run balance` simulates 40 seeded games per bot and compares median game length with the pacing targets. The goal presets are in `src/content/presets.ts` and all other tunable numbers are in `src/content/balance.ts`.

## Releasing

1. Run `npm test`, `npm run typecheck`, `npm run balance` (exit 0) and `npm run build`.
2. Copy `dist/index.html` to `release/making-rent-vX.Y.Z.html` and write `release/RELEASE_NOTES-vX.Y.Z.md`. `release/` is git-ignored. Don't use `dist/`: `check-build.mjs` requires it to hold only `index.html`, and every build wipes it.
3. Tag the merge commit with `git tag -a vX.Y.Z -m "Making Rent vX.Y.Z"`, then `git push origin main vX.Y.Z` over SSH.
4. Create the GitHub release yourself in the browser and attach the two files (there is no `gh` CLI here, so Claude does not do this step).

## Art

All art is drawn in code as letter grids. Each letter is a colour from a 16-colour palette, and there are no image files. To change a sprite, edit `src/render/sprites.ts` while `npm run dev` is running, and the **art preview page** (`http://localhost:5173/art.html`) reloads to show the town, characters, building icons, tiles and palette.

## How it's built

- TypeScript, plain DOM and Canvas 2D, with no framework and no game engine.
- A pure, deterministic rules engine (`src/engine`) drives one serializable game state with a seeded RNG. The rival bot plays by the same rules.
- All game numbers live in typed data files (`src/content`), so tuning is just editing data.
- Vite and `vite-plugin-singlefile` inline everything, including the VT323 pixel font, into one HTML file.

The design is in [`docs/superpowers/specs/`](docs/superpowers/specs/2026-12-08-90s-life-sim-design.md).

## Originality

Making Rent is inspired by the *feel* of 90s life-sims. Its town, characters, names, text and art are all original.
