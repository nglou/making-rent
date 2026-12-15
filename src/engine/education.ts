import { registerHandlers } from './registry';
import { needCash, needHours, needPlace } from './guards';
import { charge, ownsItem, homePlace } from './actor';
import type { ActorState, CourseId } from './types';
import { B } from '../content/balance';
import { COURSES } from '../content/courses';

/** Why the actor cannot enrol in this course right now (ignoring location and cash), or null. */
export function canEnroll(a: ActorState, id: CourseId): string | null {
  const c = COURSES[id];
  if (a.completedCourses.includes(id)) return `You already completed ${c.name}`;
  if (a.enrolled) return `You're already enrolled in ${COURSES[a.enrolled].name}`;
  const missing = c.prereqs.filter((p) => !a.completedCourses.includes(p));
  if (missing.length) return `Needs ${missing.map((p) => COURSES[p].name).join(', ')} first`;
  return null;
}

/** Courses the actor can take next: not completed, every prerequisite completed. */
export function openCourses(a: ActorState): CourseId[] {
  return (Object.keys(COURSES) as CourseId[]).filter((id) =>
    !a.completedCourses.includes(id) && COURSES[id].prereqs.every((p) => a.completedCourses.includes(p)));
}

/** Sessions still to attend in the current course (0 when not enrolled). */
export function sessionsLeft(a: ActorState): number {
  return a.enrolled ? COURSES[a.enrolled].sessions - a.sessionsDone : 0;
}

registerHandlers({
  enroll(_s, a, action) {
    const c = COURSES[action.course];
    const err = needPlace(a, 'college') ?? canEnroll(a, action.course) ?? needCash(a, c.cost);
    if (err) return err;
    charge(a, c.cost);
    a.enrolled = c.id;
    a.sessionsDone = 0;
    return [`You enrolled in ${c.name} ($${c.cost})`];
  },

  attendClass(_s, a) {
    if (!a.enrolled) return "You're not enrolled in a course";
    const atHome = a.location === homePlace(a) && ownsItem(a, 'computer');
    if (a.location !== 'college' && !atHome) {
      return needPlace(a, 'college') ?? 'You need to be at college, or at home with a computer';
    }
    const hrs = needHours(a, B.CLASS_SESSION_HOURS);
    if (hrs) return hrs;
    const c = COURSES[a.enrolled];
    a.hoursLeft -= B.CLASS_SESSION_HOURS;
    a.sessionsDone += 1;
    if (a.sessionsDone >= c.sessions) {
      a.completedCourses.push(c.id);
      a.enrolled = null;
      a.sessionsDone = 0;
      return [`You completed ${c.name}!`];
    }
    return [`Attended ${c.name} (session ${a.sessionsDone}/${c.sessions})`];
  },
});
