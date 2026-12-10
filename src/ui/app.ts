import type { ActorId, GameState, NewGameOptions, WeekReport } from '../engine/types';
import type { Point } from '../map/townMap';
import { createNewGame } from '../engine/state';
import { PALETTE } from '../render/palette';
import { applyAction } from '../engine/actions';
import { endWeek as runEndWeek } from '../engine/week';
import { NOT_ENOUGH_HOURS } from '../engine/travel';
import { runRivalWeek, type BotStep } from '../ai/bot';
import { speedOf } from '../engine/actor';
import type { Action, PlaceId } from '../engine/types';
import { findPath } from '../map/path';
import { TOWN } from '../map/townMap';
import { PLACES } from '../content/places';
import { clearSave, loadGame, saveGame, type LoadResult } from '../save/save';
import type { KeyValueStore } from '../save/storage';
import { h } from './dom';
import { renderTitle } from './screens/title';
import { renderNewGame } from './screens/newGame';
import { renderTown, type TownScreen } from './screens/town';
import { renderStatus } from './screens/status';
import { renderLocation, renderOptionGroups } from './screens/location';
import { anywhereActions } from '../engine/placeActions';
import { renderWeekSummary } from './screens/weekSummary';
import { renderEndScreen, renderRetirement } from './screens/endScreen';
import { renderHud } from './hud';
import { MapView } from './mapView';

const LOG_LINES = 5;
const RIVAL_WALK_SPEEDUP = 4;

export interface AppDeps {
  animateWalk(actor: ActorId, path: Point[], speed: number): Promise<void>;
}

export class App {
  state: GameState | null = null;
  busy = false;
  private deps: Partial<AppDeps>;
  private town: TownScreen | null = null;
  private mapView: MapView | null = null;
  private log: string[] = [];
  private savingWarned = false;
  private lastError: string | null = null;
  private place: PlaceId | null = null;

  constructor(private root: HTMLElement, private store: KeyValueStore | null, deps: Partial<AppDeps> = {}) {
    this.deps = deps;
  }

  start(): void {
    const style = this.root.ownerDocument.documentElement.style;
    for (const [k, v] of Object.entries(PALETTE)) if (k !== '.') style.setProperty(`--c-${k}`, v);
    this.showTitle();
  }

  private mount(el: HTMLElement, place: PlaceId | null = null): void {
    this.mapView?.dispose();
    this.mapView = null;
    this.town = null;
    this.place = place;
    this.root.replaceChildren(el);
  }

  private showTitle(): void {
    const load: LoadResult = loadGame(this.store);
    this.mount(renderTitle({
      load,
      savingOff: this.store === null,
      onContinue: () => {
        if (load.kind !== 'ok') return;
        this.state = load.state;
        if (this.state.phase === 'won' || this.state.phase === 'lost') this.showEnd();
        else this.showTown();
      },
      onNewGame: () => this.showNewGame(),
    }));
  }

  private showNewGame(): void {
    this.mount(renderNewGame({
      onStart: (o: NewGameOptions) => {
        this.state = createNewGame(o);
        saveGame(this.store, this.state);
        this.showTown();
      },
      onBack: () => this.showTitle(),
      seed: () => (Math.random() * 0x7fffffff) >>> 0,
    }));
  }

  showTown(): void {
    const state = this.state;
    if (!state) return;
    const town = renderTown(state, this.log, {
      onEndWeek: () => { void this.endWeek(); },
      onStatus: () => this.showStatus(),
      onPager: () => this.showPager(),
    });
    this.mount(town.el);
    this.town = town;
    this.mapView = new MapView(town.canvas);
    this.mapView.onBuildingClick((p) => { void this.walkTo(p); });
    this.mapView.draw(state);
  }

  private showStatus(): void {
    if (this.busy || !this.town || !this.state) return;
    const close = this.town.modal(renderStatus(this.state, () => close()));
  }

  /** Pager: apply for any job from wherever you are. Opens over the town, or over a location screen. */
  private showPager(): void {
    if (this.busy || !this.state) return;
    const options = anywhereActions(this.state, 'player');
    let close = () => {};
    const body = h('div', { class: 'pager' },
      h('h2', {}, 'Pager'),
      options.length ? h('p', {}, 'Job lines you can call from anywhere.') : h('p', {}, 'Nothing on the pager right now.'),
      ...renderOptionGroups(options, (a) => { close(); this.dispatch(a); }),
      h('button', { class: 'btn', 'data-action': 'pager-close', onclick: () => close() }, 'Close'),
    );
    if (this.town) {
      close = this.town.modal(body);
    } else {
      const m = h('div', { class: 'modal' }, h('div', { class: 'modal-box' }, body));
      this.root.firstElementChild?.append(m);
      close = () => m.remove();
    }
  }

  private say(lines: string[]): void {
    this.log = [...this.log, ...lines].slice(-LOG_LINES);
  }

  private refresh(): void {
    if (!this.state) return;
    if (this.place) { this.renderLocationScreen(this.place); return; }
    this.town?.refresh(this.state, this.log);
    this.mapView?.draw(this.state);
  }

  dispatch(a: Action): boolean {
    if (this.busy || !this.state) return false;
    const r = applyAction(this.state, 'player', a);
    if (!r.ok) {
      this.lastError = r.error;
      this.say([r.error]);
      this.refresh();
      return false;
    }
    this.lastError = null;
    this.state = r.state;
    this.persist();
    this.say(r.messages);
    this.refresh();
    return true;
  }

  /** Save, and tell the player once if saving is unavailable. */
  private persist(): void {
    if (!this.state) return;
    if (!saveGame(this.store, this.state) && !this.savingWarned) {
      this.savingWarned = true;
      this.say(['Saving is off in this browser']);
    }
  }

  /** Click handler for a building: a failed walk is reported in the log. */
  async walkTo(p: PlaceId): Promise<void> {
    try {
      await this.travelTo(p);
    } catch (e) {
      this.say([`Something went wrong: ${e instanceof Error ? e.message : String(e)}`]);
      this.refresh();
    }
  }

  async travelTo(to: PlaceId): Promise<void> {
    if (this.busy || !this.state) return;
    const from = this.state.player.location;
    if (to === from) { this.showLocation(to); return; }
    const path = findPath(TOWN, from, to);
    const speed = speedOf(this.state.player);
    if (!this.dispatch({ type: 'travel', to })) {
      if (this.lastError?.startsWith(NOT_ENOUGH_HOURS)) this.promptEndWeek();
      return;
    }
    this.busy = true;
    try {
      const walk = this.deps.animateWalk ?? ((...args: Parameters<AppDeps['animateWalk']>) =>
        this.mapView ? this.mapView.animateWalk(...args) : Promise.resolve());
      await walk('player', path, speed);
    } finally {
      this.busy = false;
    }
    this.showLocation(to);
  }

  private promptEndWeek(): void {
    if (!this.town) return;
    const close = this.town.modal(h('div', { class: 'prompt' },
      h('p', {}, 'Not enough hours to get there. End the week?'),
      h('button', { class: 'btn', 'data-action': 'prompt-end-week', onclick: () => { close(); void this.endWeek(); } }, 'End Week'),
      h('button', { class: 'btn', 'data-action': 'prompt-cancel', onclick: () => close() }, 'Cancel'),
    ));
  }

  /** The rival's turn, then the end of the week, as one busy-guarded operation. */
  async endWeek(): Promise<void> {
    if (this.busy || !this.state) return;
    this.busy = true;
    let report: WeekReport;
    try {
      const rr = runRivalWeek(this.state);
      const walks = rr.steps.filter((st) => st.path && st.path.length >= 2);
      if (walks.length > 0) await this.playRival(this.state, walks);
      const res = runEndWeek(rr.state);
      this.state = res.state;
      report = res.report;
      const stepLines = rr.steps.flatMap((st) => st.messages);
      report.rival = [...stepLines, ...report.rival].slice(-3);
      this.persist();
    } finally {
      this.busy = false;
    }
    this.mount(renderWeekSummary(report, this.state, () => this.afterSummary()));
  }

  /** Animate the rival's walks at 4x speed on the town map; the Skip button ends it at once. */
  private async playRival(before: GameState, walks: BotStep[]): Promise<void> {
    const rival = before.rival;
    if (!rival) return;
    const speed = speedOf(rival) * RIVAL_WALK_SPEEDUP;
    let skipped = false;
    let release = () => {};
    const skipP = new Promise<void>((r) => { release = r; });
    const btn = h('button', {
      class: 'btn', 'data-action': 'skip-rival',
      onclick: () => { skipped = true; this.mapView?.skip(); release(); },
    }, "Skip rival's turn");
    this.town?.el.append(btn);
    const walk = this.deps.animateWalk ?? ((...args: Parameters<AppDeps['animateWalk']>) =>
      this.mapView ? this.mapView.animateWalk(...args) : Promise.resolve());
    try {
      for (const st of walks) {
        if (skipped) break;
        await Promise.race([walk('rival', st.path!, speed), skipP]);
      }
    } finally {
      btn.remove();
    }
  }

  private afterSummary(): void {
    if (this.state && (this.state.phase === 'won' || this.state.phase === 'lost')) this.showEnd();
    else this.showTown();
  }

  private showEnd(): void {
    if (!this.state) return;
    this.mount(renderEndScreen(this.state, {
      retire: () => this.retire(),
      keepLiving: () => this.keepLiving(),
      newGame: () => this.showNewGame(),
    }));
  }

  retire(): void {
    if (!this.state) return;
    this.mount(renderRetirement(this.state, () => {
      clearSave(this.store);
      this.state = null;
      this.showTitle();
    }));
  }

  keepLiving(): void {
    if (!this.state) return;
    this.state = { ...this.state, phase: 'sandbox', rival: null };
    this.persist();
    this.showTown();
  }

  showLocation(p: PlaceId): void {
    this.say([`You arrive at ${PLACES[p].name}`]);
    this.renderLocationScreen(p);
  }

  private renderLocationScreen(p: PlaceId): void {
    const s = this.state;
    if (!s) return;
    this.mount(h('div', { class: 'screen location' },
      renderHud(s, { onPager: () => this.showPager() }),
      renderLocation(s, p, { action: (a) => { this.dispatch(a); }, leave: () => this.showTown() }),
      h('div', { class: 'message-log' }, ...this.log.map((l) => h('div', {}, l))),
    ), p);
  }
}
