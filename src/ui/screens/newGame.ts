import { h } from '../dom';
import type { Difficulty, Goals, NewGameOptions } from '../../engine/types';
import { GOAL_PRESETS } from '../../content/presets';
import { COURSES } from '../../content/courses';
import { JOBS } from '../../content/jobs';

const MAX_NAME = 16;
const MAX_EDUCATION = Object.values(COURSES).reduce((n, c) => n + c.points, 0);
const MAX_CAREER = Math.max(...Object.values(JOBS).map((j) => j.rank));
const MAX_HAPPINESS = 100;

type PresetKey = keyof typeof GOAL_PRESETS;
const PRESETS: { key: PresetKey; label: string }[] = [
  { key: 'short', label: 'Short' }, { key: 'normal', label: 'Normal' }, { key: 'long', label: 'Long' },
];
const DIFFS: { key: Difficulty; label: string }[] = [
  { key: 'easy', label: 'Easy' }, { key: 'normal', label: 'Normal' }, { key: 'hard', label: 'Hard' },
];

function clamp(v: string, lo: number, hi: number, fallback: number): number {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n) || v.trim() === '') return fallback;
  return Math.min(hi, Math.max(lo, n));
}

export function renderNewGame(p: { onStart(o: NewGameOptions): void; onBack(): void; seed: () => number }): HTMLElement {
  const name = h('input', { type: 'text', name: 'name', value: 'You', maxlength: MAX_NAME }) as HTMLInputElement;
  const mk = (n: string, min: number, max: number) =>
    h('input', { type: 'number', name: n, min, max, step: 1, value: '' }) as HTMLInputElement;
  const inputs: Record<keyof Goals, HTMLInputElement> = {
    wealth: mk('wealth', 0, 1_000_000_000), happiness: mk('happiness', 0, MAX_HAPPINESS),
    education: mk('education', 0, MAX_EDUCATION), career: mk('career', 1, MAX_CAREER),
  };
  const presetBtns = new Map<PresetKey, HTMLElement>();
  const select = (k: PresetKey) => {
    const g = GOAL_PRESETS[k];
    for (const f of Object.keys(inputs) as (keyof Goals)[]) inputs[f].value = String(g[f]);
    for (const [key, b] of presetBtns) b.classList.toggle('selected', key === k);
  };
  for (const { key, label } of PRESETS) {
    presetBtns.set(key, h('button', { class: 'btn', type: 'button', 'data-preset': key, onclick: () => select(key) }, label));
  }
  const diffRadios = DIFFS.map(({ key, label }) =>
    h('label', { class: 'radio' },
      h('input', { type: 'radio', name: 'difficulty', value: key, checked: key === 'normal' }), ` ${label}`));
  select('normal');

  const field = (label: string, el: HTMLElement) => h('label', { class: 'field' }, h('span', {}, label), el);
  const start = () => {
    const goals: Goals = {
      wealth: clamp(inputs.wealth.value, 0, 1_000_000_000, GOAL_PRESETS.normal.wealth),
      happiness: clamp(inputs.happiness.value, 0, MAX_HAPPINESS, GOAL_PRESETS.normal.happiness),
      education: clamp(inputs.education.value, 0, MAX_EDUCATION, GOAL_PRESETS.normal.education),
      career: clamp(inputs.career.value, 1, MAX_CAREER, GOAL_PRESETS.normal.career),
    };
    const checked = diffRadios.map((l) => l.querySelector('input') as HTMLInputElement).find((r) => r.checked);
    p.onStart({
      playerName: name.value.trim().slice(0, MAX_NAME) || 'You',
      goals,
      difficulty: (checked?.value ?? 'normal') as Difficulty,
      seed: p.seed(),
      withRival: true,
    });
  };

  return h('div', { class: 'screen new-game' },
    h('h2', {}, 'New Game'),
    field('Your name', name),
    h('div', { class: 'presets' }, h('span', {}, 'Game length'), ...presetBtns.values()),
    h('div', { class: 'goals' },
      field('Wealth ($)', inputs.wealth), field(`Happiness (max ${MAX_HAPPINESS})`, inputs.happiness),
      field(`Education (max ${MAX_EDUCATION})`, inputs.education), field(`Career (1-${MAX_CAREER})`, inputs.career)),
    h('div', { class: 'difficulty' }, h('span', {}, 'Difficulty'), ...diffRadios),
    h('div', { class: 'menu' },
      h('button', { class: 'btn', type: 'button', 'data-action': 'start', onclick: start }, 'Start'),
      h('button', { class: 'btn', type: 'button', 'data-action': 'back', onclick: () => p.onBack() }, 'Back')),
  );
}
