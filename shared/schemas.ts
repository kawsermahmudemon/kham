/** The form of what comes in from outside. Only the server loads this, so a phone does not have to. */
import { z } from 'zod';
import { isDay } from './dates.js';
import { ORIGINS, SEXES } from './jobs.js';
import { CURRENCIES, PER } from './money.js';

const day = z.string().refine(isDay);
const text = (max: number) => z.string().trim().max(max);
/** English may be left empty; the page then shows the Bangla. */
const both = (max: number) => z.object({ bn: text(max).min(1), en: text(max).default('') });
const maybe = (max: number) => z.object({ bn: text(max).default(''), en: text(max).default('') });
const web = text(500).refine((s) => /^https:\/\/[^\s]+$/i.test(s));

const some = (max: number) => text(max).default('');
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const JobBody = z.object({
  title: both(120), employer: text(120).min(1), country: both(60), route: text(40).nullable(),
  seats: z.number().int().min(1).max(100_000).nullable(), sex: z.enum(SEXES),
  ageFrom: z.number().int().min(18).max(65).nullable(), ageTo: z.number().int().min(18).max(65).nullable(),
  pay: z.object({ amount: z.number().positive().max(100_000_000), cur: z.enum(CURRENCIES), per: z.enum(PER) }).nullable(), payNote: maybe(200),
  /** What the worker pays in taka, as the notice says. */
  cost: z.number().int().min(0).max(5_000_000).nullable(), costNote: maybe(400),
  /** One line each. */
  needs: maybe(1500), gives: maybe(1500), bring: maybe(1500),
  /** Days of the interview. `weekly` is for "every Friday": 0 is Sunday. */
  days: z.array(day).max(30), weekly: z.number().int().min(0).max(6).nullable(), clock: clock.nullable(),
  deadline: day.nullable(), place: maybe(300), phone: text(200),
  origin: z.enum(ORIGINS), licence: text(20), source: web, noticed: day.nullable(), checked: day,
})
  // An agency's notice without its licence number is exactly what people must not trust.
  .refine((j) => j.origin !== 'agency' || /^RL\s?-?\d{2,5}$/i.test(j.licence), { path: ['licence'] })
  .refine((j) => j.ageFrom === null || j.ageTo === null || j.ageFrom <= j.ageTo, { path: ['ageTo'] });

// A CV --------------------------------------------------------------------------------------------

const Work = z.object({ role: some(80), place: some(120), from: some(20), to: some(20), did: some(600) });
const School = z.object({ name: some(120), place: some(120), year: some(20), result: some(40) });
export const CvBody = z.object({
  name: some(80), want: some(80), phone: some(40), email: some(120), address: some(160), born: some(20), passport: z.boolean().default(false),
  about: some(500), skills: some(600), languages: some(300), licence: some(120), work: z.array(Work).max(8).default([]), school: z.array(School).max(6).default([]), referee: some(300),
});

// The office ----------------------------------------------------------------------------------------

const note = (max: number) => z.object({ bn: some(max), en: some(max) }).default({ bn: '', en: '' });
export const SettingsBody = z.object({
  /** An empty name keeps খাম / Kham. */
  name: note(40), owner: some(120), email: z.union([z.literal(''), z.email().max(200)]).default(''), phone: some(60), address: some(200),
  /** A line across the top of every page. */
  banner: note(200),
  rates: z.partialRecord(z.enum(CURRENCIES), z.number().positive().max(10_000)).default({}), ratesDay: day.nullable().default(null),
});

/** A correction to one scholarship (its id) or one way to work abroad (w: and its id). */
export const FixBody = z.object({ hidden: z.boolean().default(false), note: note(400), opens: day.nullable().default(null), deadline: day.nullable().default(null), clock: clock.nullable().default(null), checked: day.nullable().default(null) });
