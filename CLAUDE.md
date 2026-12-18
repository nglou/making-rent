# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**Making Rent** is an original, solo, 90s-flavoured life-sim browser game. It has a pixel-art town, a weekly hour budget, five progression ladders (education, career, finances, housing, possessions/real estate), a pace-setter rival bot, and a goals-then-sandbox finish. It ships as **one self-contained `dist/index.html`** that runs from `file://`, with no server.

- Spec (binding authority): `docs/superpowers/specs/2026-12-08-90s-life-sim-design.md`
- Implementation plan (20 tasks): `docs/superpowers/plans/2026-12-08-making-rent-v1.md`

The game is built task by task from that plan. All 20 tasks are done (v1 is complete): everything through the first playable build (approved 2026-12-09), then the rival bot, the rival's turns in the game, and the balance pass (`scripts/balance.ts` checks the pacing targets), and finally the final build and README. README.md has the live status table.

v1.1 (late-game ladders) is built and reviewed on `feat/late-game-ladders` (all 9 tasks done, final whole-branch review clean as of 2026-12-18). It waits on the user's Long playthrough, then a `--no-ff` merge to `main` and the `v1.1.0` tag. Its spec is `docs/superpowers/specs/2026-12-18-late-game-ladders-design.md` and its plan is `docs/superpowers/plans/2026-12-18-late-game-ladders-v1.1.md`. The v1.2 property-market design is approved, and its plan will be written after v1.1 merges. Read a task's section of the plan before working on it.

## Commands

Node **18.20.2** is the target. Dependency versions are pinned exactly; don't upgrade to Vite 6+ or Vitest 3+.

```bash
npm test                              # vitest run (all *.test.ts)
npx vitest run src/map                # one directory
npx vitest run src/map/path.test.ts   # one file
npx vitest run -t "reach every"       # by test name
npm run typecheck                     # tsc --noEmit (covers src/ and scripts/)
npm run build                         # vite build + scripts/check-build.mjs
npm run dev                           # dev server; game at /, art preview at /art.html
npm run balance                       # headless pacing report vs the spec targets (scripts/balance.ts); exits 1 on a missed Normal-goal row
```

`check-build.mjs` fails the build if `dist/` holds anything besides `index.html`, if the HTML references an external script/link, or if it is ≥ 1,000,000 bytes. Release artifacts go in the git-ignored `release/` folder, never in `dist/`, which every build wipes (see README "Releasing").

## Architecture

```
src/engine   pure rules: types.ts (ALL shared types), rng.ts, registry.ts + guards.ts (leaf modules handlers import), actions.ts, week.ts, goals.ts, handler modules
src/content  typed game data + B (balance.ts): every tunable number lives here
src/map      TOWN layout (24×16 tiles) and BFS pathfinding / travelHours
src/ai       rival bot using the same engine actions (Task 17+)
src/save     localStorage save/load (Task 9+)
src/render   palette-indexed sprites, canvas town renderer, walk interpolation
src/ui       plain-DOM screens + theme.css (Task 9+)
src/dev      artGallery.ts for the dev-only art.html (never built into dist)
```

- **Engine model:** one serializable `GameState`. `applyAction(state, actor, action)` and `endWeek(state)` return new state. They `structuredClone` their input and never mutate it. The RNG state is stored inside `GameState`, so saves resume deterministically. The player and the rival go through the same actions.
- **Layering:** `engine`, `content`, `map`, `ai` and `save` must not touch `window`, `document` or `localStorage`. The only exception is `src/save/storage.ts`. Render modules must not touch the DOM at import time, because tests run in vitest's `node` environment. Canvases are created lazily. UI tests opt in with `// @vitest-environment happy-dom` as their first line.
- **Data, not code:** numbers and lists come from `src/content` (`B`, `PLACES`, `JOBS`, `APARTMENTS`, …). Tests and logic derive from that data; they don't hard-code tuned values or hand-written id lists.
- **Map ↔ art coupling:** the art is a 3/4 top-down view. Every building's door is on its **bottom row**, with a `#` road tile directly below; `path.test.ts` enforces this. `buildingSprite` always draws the roof at the top. Name plates are placed by `plateRect` so they never overlap `doorRect`. Housing location is a gradient tested from data: average travel hours fall strictly as rent rises.
- **Art:** all art is letter grids in `src/render/sprites.ts`, using the 16-colour `PALETTE` (single-char keys, `.` = transparent). There are no image files, and `imageSmoothingEnabled = false` everywhere. The user hand-edits these grids, so keep them aligned and commented.

## Invariants (from the plan's Global Constraints)

- Money and hours are **integers** (`Math.round`). `cash` and `hoursLeft` never go negative. Charges that can exceed cash go through `charge()` (cash → savings → loan).
- Rent is collected automatically at week end; it can also be paid early at Sunrise Rentals.
- Saves use `localStorage` key `"making-rent/save"` with `SAVE_VERSION = 2`; version 1 saves still load. If saving is unavailable the game stays playable.
- No UI framework, no game engine, no runtime network requests, no CDN.
- **Originality:** nothing from *Jones in the Fast Lane* or any other existing game. Never use these strings anywhere outside test denylists: "Jones", "Fast Lane", "Monolith", "Hi-Tech U", "QT Clothing", "Zalbanks", "Black's Market", "Socket City", "Rent Office".
- Test files import `describe`/`it`/`expect` from `'vitest'` explicitly (there are no globals).

## Workflow

- Plan execution uses subagent-driven development. The progress ledger lives at `.superpowers/sdd/2026-12-08-making-rent-v1/progress.md`, which is git-ignored and local only. It records task status, rulings that override the plan text (for example, handlers register via a leaf `engine/registry.ts` to avoid a circular import; diner meal 12 / groceries 8), and deferred minor findings. Read it before resuming. SHAs recorded before the 2026-12-08 author rewrite are stale; the ledger maps them. The v1.1 ledger is `.superpowers/sdd/2026-12-18-late-game-ladders-v1.1/progress.md`.
- Subagent models: implementer **Sonnet/medium**, per-task reviewer **Opus/medium**, final whole-branch review **Opus/high**.
- The user decides when to continue. Stop at the plan's checkpoints (after Task 11: first playable) and wherever the user asks.
- After finishing a task, update the status table in `README.md`.
- Commits: conventional style (`feat(engine): …`, `art: …`), staged with `git add -A`, ending with the Co-Authored-By trailer.
- Git identity for this repo is local: `nglou <48078676+nglou@users.noreply.github.com>`. The global identity is a work email and must never appear in commits. Push over SSH: `origin` = `git@github-personal:nglou/making-rent.git`. HTTPS credential prompts don't work from Claude's session, and there is no `gh` CLI.
