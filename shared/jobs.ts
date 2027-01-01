/** A vacancy abroad, as an editor writes it down from an official notice. */
import type { z } from 'zod';
import { addDays, toMinutes, weekday, type Day } from './dates.js';
import type { JobBody } from './schemas.js';

export const SEXES = ['any', 'f', 'm'] as const;
export const ORIGINS = ['government', 'agency', 'employer'] as const;
export const JOB_STATES = ['draft', 'live', 'closed'] as const;
export type JobState = (typeof JOB_STATES)[number];

export type JobData = z.infer<typeof JobBody>;
export interface Job extends JobData { id: string; state: JobState }

/** A notice with no date is trusted for this long after someone last looked at its source. */
export const TRUST_DAYS = 30;
/** The clock on the wall in Dhaka, as dhakaNow() gives it. */
export interface Now { day: Day; minutes: number }
/** Interviews go on for a few hours after the time in the notice. Later than that the day is over. */
const HOURS = 3;
/** The next day that matters: an interview still to come, or the deadline. */
export function nextDay(j: JobData, now: Now): Day | null {
  const today = j.clock && (j.days.length || j.weekly !== null) && now.minutes > toMinutes(j.clock) + HOURS * 60 ? addDays(now.day, 1) : now.day;
  const ahead = j.days.filter((d) => d >= today).sort()[0];
  if (ahead) return ahead;
  if (j.weekly !== null && j.checked >= addDays(today, -TRUST_DAYS)) return addDays(today, (j.weekly - weekday(today) + 7) % 7);
  return j.deadline && j.deadline >= today ? j.deadline : null;
}
export type JobStatus = 'open' | 'unsure' | 'over';
export function jobStatus(j: Job, now: Now): JobStatus {
  if (j.state === 'closed') return 'over';
  if (nextDay(j, now)) return 'open';
  if (j.weekly !== null) return 'unsure';
  return j.days.length || j.deadline ? 'over' : j.checked >= addDays(now.day, -TRUST_DAYS) ? 'open' : 'unsure';
}
/** The day after which a notice is of no use, kept beside it in the database. */
export const lastDay = (j: JobData): Day | null => (j.weekly !== null ? null : [...j.days, ...(j.deadline ? [j.deadline] : [])].sort().at(-1) ?? null);
export const inLang = (x: { bn: string; en: string }, lang: 'bn' | 'en') => (lang === 'en' && x.en ? x.en : x.bn);
export const lines = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean);
