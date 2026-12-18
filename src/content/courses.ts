import type { Course, CourseId, Track } from '../engine/types';

export const COURSES: Record<CourseId, Course> = {
  ged: { id: 'ged', name: 'Basic Skills (GED)', track: 'basic', cost: 100, sessions: 4, points: 5, prereqs: [] },
  food_safety: { id: 'food_safety', name: 'Food Safety Certificate', track: 'service', cost: 150, sessions: 3, points: 5, prereqs: ['ged'] },
  restaurant_mgmt: { id: 'restaurant_mgmt', name: 'Restaurant Management', track: 'service', cost: 800, sessions: 6, points: 10, prereqs: ['food_safety'] },
  bookkeeping: { id: 'bookkeeping', name: 'Bookkeeping', track: 'business', cost: 300, sessions: 4, points: 5, prereqs: ['ged'] },
  business_diploma: { id: 'business_diploma', name: 'Business Diploma', track: 'business', cost: 900, sessions: 6, points: 10, prereqs: ['bookkeeping'] },
  business_degree: { id: 'business_degree', name: 'Business Degree', track: 'business', cost: 2000, sessions: 10, points: 15, prereqs: ['business_diploma'] },
  mba: { id: 'mba', name: 'MBA', track: 'business', cost: 3500, sessions: 12, points: 20, prereqs: ['business_degree'] },
  intro_computers: { id: 'intro_computers', name: 'Intro to Computers', track: 'tech', cost: 300, sessions: 4, points: 5, prereqs: ['ged'] },
  programming_diploma: { id: 'programming_diploma', name: 'Programming Diploma', track: 'tech', cost: 1000, sessions: 6, points: 10, prereqs: ['intro_computers'] },
  cs_degree: { id: 'cs_degree', name: 'Computer Science Degree', track: 'tech', cost: 2200, sessions: 10, points: 15, prereqs: ['programming_diploma'] },
  masters_eng: { id: 'masters_eng', name: 'Masters in Engineering', track: 'tech', cost: 3500, sessions: 12, points: 20, prereqs: ['cs_degree'] },
  hospitality_exec: { id: 'hospitality_exec', name: 'Hospitality Executive Program', track: 'service', cost: 5000, sessions: 14, points: 25, prereqs: ['restaurant_mgmt'] },
  doctorate_business: { id: 'doctorate_business', name: 'Doctorate of Business', track: 'business', cost: 5500, sessions: 14, points: 25, prereqs: ['mba'] },
  phd_cs: { id: 'phd_cs', name: 'PhD in Computer Science', track: 'tech', cost: 5500, sessions: 14, points: 25, prereqs: ['masters_eng'] },
};

export const TRACK_COURSES: Record<Track, CourseId[]> = {
  // Every course the track's jobs need, in study order (the service top rung needs the Business Diploma).
  service: ['ged', 'food_safety', 'restaurant_mgmt', 'bookkeeping', 'business_diploma', 'hospitality_exec'],
  business: ['ged', 'bookkeeping', 'business_diploma', 'business_degree', 'mba', 'doctorate_business'],
  tech: ['ged', 'intro_computers', 'programming_diploma', 'cs_degree', 'masters_eng', 'phd_cs'],
};
