import type { Goals } from '../engine/types';

export const GOAL_PRESETS: Record<'short' | 'normal' | 'long', Goals> = {
  short: { wealth: 9000, happiness: 60, education: 20, career: 3 },
  normal: { wealth: 50000, happiness: 75, education: 40, career: 4 },
  long: { wealth: 200000, happiness: 85, education: 50, career: 5 },
};
