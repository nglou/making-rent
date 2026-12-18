import type { GameState, Phase } from '../engine/types';
import type { KeyValueStore } from './storage';

export const SAVE_KEY = 'making-rent/save';
export const SAVE_VERSION = 2;
/** v1.1 only added content ids and no required state fields, so v1 saves load unchanged. */
export const LOADABLE_VERSIONS: readonly number[] = [1, 2];

const PHASES: readonly Phase[] = ['playing', 'won', 'lost', 'sandbox'];

export type LoadResult =
  | { kind: 'none' }
  | { kind: 'ok'; state: GameState }
  | { kind: 'corrupt' }
  | { kind: 'incompatible'; version: unknown };

/** Never throws. Returns false if saving failed or is unavailable. */
export function saveGame(store: KeyValueStore | null, s: GameState): boolean {
  if (!store) return false;
  try {
    store.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, savedAt: new Date().toISOString(), state: s }));
    return true;
  } catch {
    return false;
  }
}

/** Never throws. */
export function loadGame(store: KeyValueStore | null): LoadResult {
  if (!store) return { kind: 'none' };
  let raw: string | null;
  try {
    raw = store.getItem(SAVE_KEY);
  } catch {
    return { kind: 'corrupt' };
  }
  if (raw === null) return { kind: 'none' };
  let env: unknown;
  try {
    env = JSON.parse(raw);
  } catch {
    return { kind: 'corrupt' };
  }
  if (typeof env !== 'object' || env === null) return { kind: 'corrupt' };
  const e = env as { version?: unknown; state?: unknown };
  if (typeof e.version !== 'number' || !LOADABLE_VERSIONS.includes(e.version)) return { kind: 'incompatible', version: e.version };
  if (typeof e.state !== 'object' || e.state === null) return { kind: 'corrupt' };
  const st = e.state as Partial<Record<keyof GameState, unknown>>;
  const shaped = typeof st.week === 'number' && typeof st.player === 'object' && st.player !== null
    && (PHASES as readonly unknown[]).includes(st.phase);
  if (!shaped) return { kind: 'corrupt' };
  return { kind: 'ok', state: e.state as GameState };
}

export function clearSave(store: KeyValueStore | null): void {
  try { store?.removeItem(SAVE_KEY); } catch { /* ignore */ }
}
