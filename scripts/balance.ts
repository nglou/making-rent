import { simulateGame } from '../src/ai/sim';
import { DIFFICULTY_STYLES, PROXY_STYLE, ROUTINE_STYLE } from '../src/ai/bot';
import type { BotStyle } from '../src/ai/bot';
import { GOAL_PRESETS } from '../src/content/presets';
import type { Goals } from '../src/engine/types';

const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const MAX_WEEKS = 300;

interface Row { name: string; median: number; p10: number; p90: number; pct: number; ok: boolean; gating: boolean; target: string }

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return Infinity;
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]!;
}

/** Weeks for every seed; seeds that never finish count as MAX_WEEKS + 1 so they sort last. */
function run(goals: Goals, style: BotStyle): { weeks: number[]; finished: number; tails: number[]; shares: number[]; opens: number[]; openShares: number[] } {
  const weeks: number[] = [];
  const tails: number[] = [];
  const shares: number[] = [];
  const opens: number[] = [];
  const openShares: number[] = [];
  let finished = 0;
  for (const seed of SEEDS) {
    const r = simulateGame({ seed, goals, style, maxWeeks: MAX_WEEKS });
    if (r.weeksToGoals !== null) {
      finished++;
      const g = r.goalWeeks;
      if (g.happiness === null || g.education === null || g.career === null) throw new Error(`seed ${seed}: finished without a recorded non-wealth goal week`);
      const tail = r.weeksToGoals - Math.max(g.happiness, g.education, g.career);
      tails.push(tail);
      shares.push(tail / r.weeksToGoals);
      if (r.coursesAndRank5Week === null) throw new Error(`seed ${seed}: finished without a courses-and-rank-5 week`);
      const open = r.weeksToGoals - r.coursesAndRank5Week;
      opens.push(open);
      openShares.push(open / r.weeksToGoals);
    }
    weeks.push(r.weeksToGoals ?? MAX_WEEKS + 1);
  }
  return { weeks: weeks.sort((x, y) => x - y), finished, tails: tails.sort((x, y) => x - y), shares: shares.sort((x, y) => x - y), opens: opens.sort((x, y) => x - y), openShares: openShares.sort((x, y) => x - y) };
}

type Run = ReturnType<typeof run>;

function row(name: string, result: Run, lo: number, hi: number, gating: boolean, minPct = 0, target?: string): Row {
  const { weeks, finished } = result;
  const median = percentile(weeks, 0.5);
  const pct = (100 * finished) / SEEDS.length;
  const ok = median >= lo && median <= hi && pct >= minPct;
  return { name, median, p10: percentile(weeks, 0.1), p90: percentile(weeks, 0.9), pct, ok, gating, target: target ?? (hi === Infinity ? `≥${lo}` : `${lo}-${hi}`) };
}

/** AIM row: weeks from the last non-wealth goal to the win (the work-and-deposit grind). Median tail in the median column, median share in the target column. */
function tailRow(name: string, result: Run, maxShare: number): Row {
  const { tails, shares, finished } = result;
  const medianShare = percentile(shares, 0.5);
  return { name, median: percentile(tails, 0.5), p10: percentile(tails, 0.1), p90: percentile(tails, 0.9), pct: (100 * finished) / SEEDS.length, ok: medianShare <= maxShare, gating: false, target: `${(100 * medianShare).toFixed(0)}% (<=${100 * maxShare}%)` };
}

/**
 * Info row: weeks from the last of (education goal met, career rank one below the goal reached) to the win.
 * Unlike the tail row, this counts the rank 6 experience wait, which the tail row books as career progress. Never gates.
 */
function openRow(name: string, result: Run): Row {
  const { opens, openShares, finished } = result;
  return { name, median: percentile(opens, 0.5), p10: percentile(opens, 0.1), p90: percentile(opens, 0.9), pct: (100 * finished) / SEEDS.length, ok: true, gating: false, target: `${(100 * percentile(openShares, 0.5)).toFixed(0)}% (info)` };
}

const normal = GOAL_PRESETS.normal;
const rows: Row[] = [];
const proxy = row('PROXY normal', run(normal, PROXY_STYLE), 60, 80, true, 90);
rows.push(proxy);
rows.push(row('rival easy', run(normal, DIFFICULTY_STYLES.easy), 130, Infinity, true));
rows.push(row('rival normal', run(normal, DIFFICULTY_STYLES.normal), 90, 110, true, 90));
rows.push(row('rival hard', run(normal, DIFFICULTY_STYLES.hard), 60, 75, true));
const routine = row('ROUTINE normal', run(normal, ROUTINE_STYLE), proxy.median + 1, Infinity, true, 0, '> PROXY');
rows.push(routine);
rows.push(row('PROXY short', run(GOAL_PRESETS.short, PROXY_STYLE), 25, 40, false));
const long = run(GOAL_PRESETS.long, PROXY_STYLE);
rows.push(row('PROXY long', long, 120, 180, false));
rows.push(tailRow('PROXY long tail', long, 0.35));
rows.push(openRow('PROXY long open', long));

const pad = (v: string | number, n: number) => String(v).padEnd(n);
console.log(`Balance report: seeds 1..${SEEDS.length}, maxWeeks ${MAX_WEEKS}`);
console.log(pad('bot', 16) + pad('median', 8) + pad('p10', 6) + pad('p90', 6) + pad('done%', 8) + pad('target', 18) + 'result');
for (const r of rows) {
  const result = r.ok ? 'PASS' : r.gating ? 'FAIL' : 'OFF';
  console.log(pad(r.name, 16) + pad(r.median, 8) + pad(r.p10, 6) + pad(r.p90, 6) + pad(r.pct.toFixed(0), 8) + pad(r.target, 18) + (r.ok && !r.gating ? 'AIM' : result));
}
process.exit(rows.some(r => r.gating && !r.ok) ? 1 : 0);
