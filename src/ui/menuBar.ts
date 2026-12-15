import { h } from './dom';
import { HELP_TOPICS, type HelpTopic } from './screens/help';

export type MenuId = 'game' | 'view' | 'help';

export interface MenuHandlers {
  newGame(): void;
  quit(): void;
  town(): void;
  status(): void;
  help(topic: HelpTopic): void;
  /** While the app is busy (a walk, the rival's turn) menus don't open. */
  isBusy(): boolean;
}

export interface MenuBar {
  el: HTMLElement;
  open(id: MenuId): void;
  close(): void;
  isOpen(): boolean;
  setStatus(text: string): void;
}

interface Item { label: string; key?: string; action: string; run(): void }
interface Menu { id: MenuId; label: string; accel: string; items: Item[] }

/** "Game" with its accelerator letter underlined, as on an old desktop menu bar. */
function title(label: string, accel: string): (Node | string)[] {
  const i = label.toLowerCase().indexOf(accel.toLowerCase());
  return [label.slice(0, i), h('u', {}, label[i]), label.slice(i + 1)];
}

export function renderMenuBar(on: MenuHandlers, status: string): MenuBar {
  const menus: Menu[] = [
    { id: 'game', label: 'Game', accel: 'G', items: [
      { label: 'New Game…', action: 'menu-new-game', run: on.newGame },
      { label: 'Quit to Main Menu', action: 'menu-quit', run: on.quit },
    ] },
    { id: 'view', label: 'View', accel: 'V', items: [
      { label: 'Town', key: 'Esc', action: 'menu-town', run: on.town },
      { label: 'Status', key: 'S', action: 'menu-status', run: on.status },
    ] },
    { id: 'help', label: 'Help', accel: 'H', items: HELP_TOPICS.map((t) => ({
      label: t.label, key: t.id === 'howto' ? 'F1' : undefined, action: `menu-help-${t.id}`, run: () => on.help(t.id),
    })) },
  ];

  let openId: MenuId | null = null;
  const statusEl = h('span', { class: 'menubar-status warn' }, status);
  const groups = new Map<MenuId, HTMLElement>();
  const el = h('div', { class: 'menubar' });

  const onOutside = (e: Event) => { if (!el.contains(e.target as Node)) close(); };
  function close(): void {
    if (openId) groups.get(openId)!.classList.remove('open');
    openId = null;
    el.ownerDocument.removeEventListener('click', onOutside, true);
  }
  function open(id: MenuId): void {
    if (on.isBusy()) return;
    close();
    openId = id;
    groups.get(id)!.classList.add('open');
    el.ownerDocument.addEventListener('click', onOutside, true);
  }

  for (const m of menus) {
    const drop = h('div', { class: 'menu-drop' }, ...m.items.map((it) =>
      h('button', { class: 'menu-item', 'data-action': it.action, onclick: () => { close(); it.run(); } },
        h('span', {}, it.label), it.key ? h('span', { class: 'menu-key' }, it.key) : null)));
    const g = h('div', { class: 'menu-group', 'data-menu': m.id },
      h('button', { class: 'menu-title', 'data-action': `menu-${m.id}`, onclick: () => (openId === m.id ? close() : open(m.id)) },
        ...title(m.label, m.accel)),
      drop);
    groups.set(m.id, g);
    el.append(g);
  }
  el.append(statusEl);

  return { el, open, close, isOpen: () => openId !== null, setStatus: (t) => { statusEl.textContent = t; } };
}
