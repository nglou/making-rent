import { h } from '../dom';
import { RIVAL_NAME } from '../../content/characters';
import type { LoadResult } from '../../save/save';

export function renderTitle(p: { load: LoadResult; savingOff: boolean; onContinue(): void; onNewGame(): void }): HTMLElement {
  const hasSave = p.load.kind === 'ok';
  const lost = p.load.kind === 'corrupt' || p.load.kind === 'incompatible';
  const onNew = () => {
    if (hasSave && !window.confirm('Starting a new game will replace your saved game. Continue?')) return;
    p.onNewGame();
  };
  return h('div', { class: 'screen title' },
    h('h1', {}, 'Making Rent'),
    h('p', { class: 'tagline' }, `Pay the rent. Climb the ladder. Beat ${RIVAL_NAME}.`),
    lost && h('p', { class: 'notice' }, "Your old save couldn't be loaded."),
    p.savingOff && h('p', { class: 'notice' }, "Saving is off in this browser — progress won't be kept."),
    h('div', { class: 'menu' },
      hasSave && h('button', { class: 'btn', 'data-action': 'continue', onclick: () => p.onContinue() }, 'Continue'),
      h('button', { class: 'btn', 'data-action': 'new', onclick: onNew }, 'New Game'),
    ),
  );
}
