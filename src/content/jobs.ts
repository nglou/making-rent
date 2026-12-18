import type { Job, JobId } from '../engine/types';
import { PLACES } from './places';

/** "Dishwasher at Spud's Diner": a job with its employer. */
export const jobTitle = (j: Job): string => `${j.name} at ${PLACES[j.place].name}`;

export const JOBS: Record<JobId, Job> = {
  dishwasher: { id: 'dishwasher', name: 'Dishwasher', place: 'diner', track: 'service', rank: 1, wage: 5, courses: [], experience: 0, dress: 0 },
  line_cook: { id: 'line_cook', name: 'Line Cook', place: 'diner', track: 'service', rank: 2, wage: 8, courses: ['food_safety'], experience: 80, dress: 1 },
  shift_manager: { id: 'shift_manager', name: 'Shift Manager', place: 'diner', track: 'service', rank: 3, wage: 12, courses: ['food_safety'], experience: 200, dress: 2 },
  restaurant_manager: { id: 'restaurant_manager', name: 'Restaurant Manager', place: 'diner', track: 'service', rank: 4, wage: 18, courses: ['restaurant_mgmt'], experience: 400, dress: 2 },
  // The service ladder's top rung borrows the Business Diploma from the business track.
  franchise_director: { id: 'franchise_director', name: 'Franchise Director', place: 'tower', track: 'service', rank: 5, wage: 30, courses: ['restaurant_mgmt', 'business_diploma'], experience: 600, dress: 3 },
  stock_clerk: { id: 'stock_clerk', name: 'Stock Clerk', place: 'mart', track: 'business', rank: 1, wage: 6, courses: [], experience: 0, dress: 1 },
  video_supervisor: { id: 'video_supervisor', name: 'Store Supervisor', place: 'video', track: 'business', rank: 2, wage: 9, courses: ['ged'], experience: 80, dress: 1 },
  bank_teller: { id: 'bank_teller', name: 'Bank Teller', place: 'bank', track: 'business', rank: 3, wage: 13, courses: ['bookkeeping'], experience: 160, dress: 2 },
  loan_officer: { id: 'loan_officer', name: 'Loan Officer', place: 'bank', track: 'business', rank: 4, wage: 20, courses: ['business_diploma'], experience: 320, dress: 3 },
  executive: { id: 'executive', name: 'Executive', place: 'tower', track: 'business', rank: 5, wage: 38, courses: ['mba'], experience: 600, dress: 3 },
  sales_associate: { id: 'sales_associate', name: 'Sales Associate', place: 'computers', track: 'tech', rank: 1, wage: 6, courses: [], experience: 0, dress: 1 },
  repair_tech: { id: 'repair_tech', name: 'Repair Technician', place: 'computers', track: 'tech', rank: 2, wage: 10, courses: ['intro_computers'], experience: 80, dress: 1 },
  // Rank 3 by experience alone (like Shift Manager): a cheaper rung than Programmer while saving for the diploma.
  network_tech: { id: 'network_tech', name: 'Network Technician', place: 'computers', track: 'tech', rank: 3, wage: 13, courses: ['intro_computers'], experience: 160, dress: 2 },
  programmer: { id: 'programmer', name: 'Programmer', place: 'tower', track: 'tech', rank: 3, wage: 16, courses: ['programming_diploma'], experience: 200, dress: 2 },
  senior_engineer: { id: 'senior_engineer', name: 'Senior Engineer', place: 'tower', track: 'tech', rank: 4, wage: 24, courses: ['cs_degree'], experience: 400, dress: 2, needsItem: 'computer' },
  cto: { id: 'cto', name: 'Chief Technology Officer', place: 'tower', track: 'tech', rank: 5, wage: 43, courses: ['masters_eng'], experience: 700, dress: 3, needsItem: 'computer' },
  hospitality_president: { id: 'hospitality_president', name: 'Hospitality Group President', place: 'tower', track: 'service', rank: 6, wage: 52, courses: ['hospitality_exec', 'business_diploma'], experience: 3600, dress: 3 },
  company_president: { id: 'company_president', name: 'Company President', place: 'tower', track: 'business', rank: 6, wage: 60, courses: ['doctorate_business'], experience: 3600, dress: 3 },
  chief_scientist: { id: 'chief_scientist', name: 'Chief Scientist', place: 'tower', track: 'tech', rank: 6, wage: 65, courses: ['phd_cs'], experience: 3600, dress: 3, needsItem: 'computer' },
};
