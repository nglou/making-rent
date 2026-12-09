import type { ActorId, GameState, NewGameOptions } from '../engine/types';
import type { Point } from '../map/townMap';
import { createNewGame } from '../engine/state';
import { PALETTE } from '../render/palette';
import { loadGame, saveGame, type LoadResult } from '../save/save';
import type { KeyValueStore } from '../save/storage';
import { h } from './dom';
import { renderTitle } from './screens/title';
import { renderNewGame } from './screens/newGame';

export interface AppDeps {
  animateWalk(actor: ActorId, path: Point[], speed: number): Promise<void>;
}

export class App {
  state: GameState | null = null;
  busy = false;
  private deps: AppDeps;

  constructor(private root: HTMLElement, private store: KeyValueStore | null, deps: Partial<AppDeps> = {}) {
    // Replaced by MapView's walker in Task 10.
    this.deps = { animateWalk: () => Promise.resolve(), ...deps };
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

  /** Placeholder until the town screen arrives in Task 10. */
  private showTown(): void {
    void this.deps;
    this.mount(h('div', { class: 'screen town-placeholder' }, 'Town: coming in Task 10'));
  }
}
