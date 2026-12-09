import { registerHandlers } from './registry';
import { needHours, needPlace } from './actions';
import { dressLevel, ownsItem } from './actor';
import type { ActorState, JobId } from './types';
import { B } from '../content/balance';
import { JOBS } from '../content/jobs';
import { COURSES } from '../content/courses';
import { ITEMS } from '../content/items';

export function jobEligibility(a: ActorState, id: JobId, week: number): { ok: boolean; missing: string[] } {
  const job = JOBS[id];
  const missing: string[] = [];
  for (const c of job.courses) {
    if (!a.completedCourses.includes(c)) missing.push(`Needs ${COURSES[c].name}`);
  }
  const waived = a.headhunter !== null && a.headhunter.job === id && a.headhunter.expiresWeek >= week;
  if (!waived && a.experience[job.track] < job.experience) {
    missing.push(`Needs ${job.experience} hrs ${job.track} experience (have ${a.experience[job.track]})`);
  }
  if (dressLevel(a) < job.dress) missing.push(`Needs dress level ${job.dress}`);
  if (job.needsItem && !ownsItem(a, job.needsItem)) missing.push(`Needs a ${ITEMS[job.needsItem].name}`);
  return { ok: missing.length === 0, missing };
}

/** Hourly wage, rounded to cents. Pay itself is rounded to whole dollars in `work`. */
export function wageOf(a: ActorState): number {
  if (!a.job) return 0;
  return Math.round(JOBS[a.job].wage * a.wageMultiplier * 100) / 100;
}

/** Price of one week of groceries. */
export function groceryPrice(a: ActorState): number {
  const discount = ownsItem(a, 'microwave') ? B.MICROWAVE_GROCERY_DISCOUNT : 0;
  return Math.round(B.GROCERY_WEEK_PRICE * (1 - discount));
}

registerHandlers({
  applyJob(s, a, action, rng) {
    const job = JOBS[action.job];
    if (a.job === action.job) return 'You already have that job';
    if (a.appliedThisWeek.includes(action.job)) return 'You already applied this week';
    if (a.location !== job.place && a.location !== 'employment' && !ownsItem(a, 'pager')) {
      return needPlace(a, job.place) ?? "You need to be at the job's workplace";
    }
    const err = needHours(a, B.APPLY_HOURS);
    if (err) return err;
    a.hoursLeft -= B.APPLY_HOURS;
    a.appliedThisWeek.push(action.job);
    const el = jobEligibility(a, action.job, s.week);
    if (!el.ok) return [`You applied for ${job.name}, but: ${el.missing.join('; ')}`];
    if (!rng.chance(B.JOB_ACCEPT_CHANCE)) return ['They went with someone else. Try again next week.'];
    a.job = action.job;
    a.wageMultiplier = 1;
    a.headhunter = null;
    return [`You're hired as ${job.name}!`];
  },

  work(_s, a, action) {
    if (!a.job) return "You don't have a job";
    const job = JOBS[a.job];
    const place = needPlace(a, job.place);
    if (place) return place;
    const h = action.hours;
    if (!Number.isInteger(h) || h < 1) return 'Choose a whole number of hours';
    const hrs = needHours(a, h);
    if (hrs) return hrs;
    const pay = Math.round(wageOf(a) * h);
    a.hoursLeft -= h;
    a.cash += pay;
    a.experience[job.track] += h;
    a.workedThisWeek += h;
    return [`Worked ${h}h as ${job.name} and earned $${pay}`];
  },

  quitJob(_s, a) {
    if (!a.job) return "You don't have a job";
    const job = JOBS[a.job];
    const place = needPlace(a, job.place);
    if (place) return place;
    a.job = null;
    return [`You quit your job as ${job.name}`];
  },
});
