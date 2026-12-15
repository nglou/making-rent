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
