# Making Rent

An original, solo life-sim for the browser, in the style of early-90s PC games.

You arrive in a small pixel-art town with a little cash and a cheap room by the docks. Each week gives you 60 hours to spend walking around town, working, studying, shopping and relaxing. You climb five ladders (education, career, housing, possessions, finances and real estate) toward goals you set at the start, while a rival named Chip Malone races you to theirs. Reach your goals first to win, then retire or keep playing in sandbox mode.

The whole game ships as a **single self-contained HTML file** (under 1 MB) that runs offline, straight from disk. It needs no install and no server.

## Status

🚧 **In development: 19 of 20 tasks done. First playable build: walk, eat, get a job, work, end weeks, pay rent.** The work follows the [implementation plan](docs/superpowers/plans/2026-12-08-making-rent-v1.md).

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
| 20 | Final build, README, playthrough check | ⏭ Next |

**What you can try today:**
- `npm run dev` and open `/art.html` to see the town map, characters, building icons and palette, with the player and rival walking around town.
- `npm test` runs 298 unit tests covering the data, pathfinding, rendering, the game engine (travel, jobs, food, education, shops and pawn, vehicles, apartments and relaxing, bank and loans, real estate, random events and theft, the pager, goals, end of week, the rival bot, headless simulation and balance pacing), saving, and the title, new-game, town, HUD, status screens and the rival turn.

The game page (`/`) is playable: start a game, click a building to walk there (hours drop, the game saves), eat at the diner, buy groceries, clothes and a microwave at the mart, shop for furniture, computers and wheels (a bicycle makes walks shorter; a car costs weekly upkeep), buy and sell at the pawn shop, move apartments or pay rent early at Sunrise Rentals, deposit, withdraw, borrow and repay at First Fidelity Bank (savings earn interest, loans cost it and dent happiness), buy properties for weekly rent once your net worth is high enough, relax at home (rest, TV, music) or rent a video for happiness (repeating the same pastime pays less), apply for jobs at Hire Ground Employment, work your shifts, enrol and attend classes at the college (or at home with a computer), then End Week to pay rent and see the week summary, which now includes random events (raises, layoffs, flu, windfalls, repair bills) and burglaries in unsafe apartments. Buy a pager at the computer shop for a Pager button on the HUD that lets you apply for any job from anywhere, and recruiters may offer a one-week shortcut up the career ladder. Missing rent risks eviction. Your rival now takes a turn each End Week: watch them walk the map (with a Skip button), see their goal bars beside yours, their progress on the Status screen, and their week in the summary. A Game / View / Help menu bar runs along the top: quit to the main menu, start a new game, open Status, or read How to Play, a guide to every place, and the keyboard shortcuts (Esc, S, F1, Alt+G/V/H). Reload to continue, and reaching your goals (or the rival reaching theirs) brings the end screen with Retire or Keep living.

## Running it

Requires **Node 18.20+**.

```bash
npm install
npm run dev        # dev server: game at http://localhost:5173/, art preview at /art.html
npm test           # unit tests
npm run build      # produces dist/index.html: one file, open it directly in a browser
```

## Art

All art is drawn in code as letter grids. Each letter is a colour from a 16-colour palette, and there are no image files. To change a sprite, edit `src/render/sprites.ts` while `npm run dev` is running, and the **art preview page** (`/art.html`) reloads to show the town, characters, building icons, tiles and palette.

## How it's built

- TypeScript, plain DOM and Canvas 2D, with no framework and no game engine.
- A pure, deterministic rules engine (`src/engine`) drives one serializable game state with a seeded RNG. The rival bot plays by the same rules.
- All game numbers live in typed data files (`src/content`), so tuning is just editing data.
- Vite and `vite-plugin-singlefile` inline everything, including the VT323 pixel font, into one HTML file.

The design is in [`docs/superpowers/specs/`](docs/superpowers/specs/2026-12-08-90s-life-sim-design.md).

## Originality

Making Rent is inspired by the *feel* of 90s life-sims. Its town, characters, names, text and art are all original.
