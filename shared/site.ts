/** What the owner can change without touching the code, and corrections to the lists that live in it. */
import type { z } from 'zod';
import type { Job } from './jobs.js';
import { RATES, RATES_DAY, type Rates } from './money.js';
import type { FixBody, SettingsBody } from './schemas.js';

export type Settings = z.infer<typeof SettingsBody>;
export const NO_SETTINGS: Settings = { name: { bn: '', en: '' }, owner: '', email: '', phone: '', address: '', banner: { bn: '', en: '' }, rates: {}, ratesDay: null };
export const ratesOf = (s: Settings): { rates: Rates; day: string } => ({ rates: { ...RATES, ...s.rates, BDT: 1 }, day: s.ratesDay ?? RATES_DAY });

export type Fix = z.infer<typeof FixBody>;
export interface Notice { link: string; title: string; day: string; handled: boolean }
export const REPORTS = ['wrong', 'over', 'scam', 'other'] as const;
export type ReportKind = (typeof REPORTS)[number];

/** Everything a visitor's page needs that is not in the program itself. */
export interface Site { settings: Settings; jobs: Job[]; notices: Notice[]; fixes: Record<string, Fix> }
export const NO_SITE: Site = { settings: NO_SETTINGS, jobs: [], notices: [], fixes: {} };
