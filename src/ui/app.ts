import type { ActorId, GameState, NewGameOptions } from '../engine/types';
import type { Point } from '../map/townMap';
import { createNewGame } from '../engine/state';
import { PALETTE } from '../render/palette';
import { applyAction } from '../engine/actions';
import { NOT_ENOUGH_HOURS } from '../engine/travel';
import { speedOf } from '../engine/actor';
import type { Action, PlaceId } from '../engine/types';
import { findPath } from '../map/path';
import { TOWN } from '../map/townMap';
import { PLACES } from '../content/places';
import { loadGame, saveGame, type LoadResult } from '../save/save';
import type { KeyValueStore } from '../save/storage';
import { h } from './dom';
import { renderTitle } from './screens/title';
import { renderNewGame } from './screens/newGame';
import { renderTown, type TownScreen } from './screens/town';
import { renderStatus } from './screens/status';
import { MapView } from './mapView';

const LOG_LINES = 5;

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

  constructor(private root: HTMLElement, private store: KeyValueStore | null, deps: Partial<AppDeps> = {}) {
    this.deps = deps;
  }

  start(): void {
    const style = this.root.ownerDocument.documentElement.style;
    for (const [k, v] of Object.entries(PALETTE)) if (k !== '.') style.setProperty(`--c-${k}`, v);
    this.showTitle();
  }

  private mount(el: HTMLElement): void {
    this.root.replaceChildren(el);
  }

  private showTitle(): void {
    const load: LoadResult = loadGame(this.store);
    this.mount(renderTitle({
      load,
      savingOff: this.store === null,
      onContinue: () => { if (load.kind === 'ok') { this.state = load.state; this.showTown(); } },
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
      onEndWeek: () => this.endWeek(),
      onStatus: () => this.showStatus(),
    });
    this.town = town;
    this.mount(town.el);
    this.mapView = new MapView(town.canvas);
    this.mapView.onBuildingClick((p) => { void this.travelTo(p); });
    this.mapView.draw(state);
  }

  private showStatus(): void {
    if (!this.town || !this.state) return;
    const close = this.town.modal(renderStatus(this.state, () => close()));
  }

  private say(lines: string[]): void {
    this.log = [...this.log, ...lines].slice(-LOG_LINES);
  }

  private refresh(): void {
    if (!this.state) return;
    this.town?.refresh(this.state, this.log);
    this.mapView?.draw(this.state);
  }

  dispatch(a: Action): boolean {
    if (!this.state) return false;
    const r = applyAction(this.state, 'player', a);
    if (!r.ok) {
      this.say([r.error]);
      this.refresh();
      return false;
    }
    this.state = r.state;
    const saved = saveGame(this.store, this.state);
    this.say(r.messages);
    if (!saved && !this.savingWarned) {
      this.savingWarned = true;
      this.say(['Saving is off in this browser']);
    }
    this.refresh();
    return true;
  }

  async travelTo(to: PlaceId): Promise<void> {
    if (this.busy || !this.state) return;
    const from = this.state.player.location;
    if (to === from) { this.showLocation(to); return; }
    const path = findPath(TOWN, from, to);
    const speed = speedOf(this.state.player);
    const hoursBefore = this.state.player.hoursLeft;
    if (!this.dispatch({ type: 'travel', to })) {
      // No hours were spent and the location is unchanged: the hours check failed.
      const last = this.log[this.log.length - 1] ?? '';
      if (last.startsWith(NOT_ENOUGH_HOURS) && this.state.player.hoursLeft === hoursBefore) this.promptEndWeek();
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
      h('button', { class: 'btn', 'data-action': 'prompt-end-week', onclick: () => { close(); this.endWeek(); } }, 'End Week'),
      h('button', { class: 'btn', 'data-action': 'prompt-cancel', onclick: () => close() }, 'Cancel'),
    ));
  }

  /** Stub until Task 11. */
  endWeek(): void {}

  /** Stub until Task 11. */
  showLocation(p: PlaceId): void {
    this.say([`You arrive at ${PLACES[p].name}`]);
    this.refresh();
  }
}
