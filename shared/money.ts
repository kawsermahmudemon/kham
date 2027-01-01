/** Money in many currencies, and how long it takes to earn back what was spent to go. */
import type { Day } from './dates.js';

export const CURRENCIES = ['BDT', 'USD', 'EUR', 'GBP', 'JOD', 'SAR', 'AED', 'QAR', 'KWD', 'MYR', 'SGD', 'BND', 'HKD', 'JPY', 'KRW', 'RON'] as const;
export type Currency = (typeof CURRENCIES)[number];
export const PER = ['month', 'hour', 'day', 'year'] as const;
export type Per = (typeof PER)[number];
export interface Pay { amount: number; cur: Currency; per: Per }
export type Rates = Record<Currency, number>;

/**
 * Taka for one unit. USD, EUR, GBP, JPY and SGD are Bangladesh Bank's of 30 December 2026. The Gulf currencies and the dinar of
 * Jordan follow from their fixed price in dollars, BND equals SGD, and the last four are close estimates. An owner can change them.
 */
export const RATES: Rates = { BDT: 1, USD: 125.5, EUR: 133.3, GBP: 159.7, JOD: 177, SAR: 33.5, AED: 34.2, QAR: 34.5, KWD: 408, MYR: 30.8, SGD: 96.4, BND: 96.4, HKD: 16.1, JPY: 0.77, KRW: 0.083, RON: 26 };
export const RATES_DAY: Day = '2026-12-30';

/** 8 hours, 26 days: what most notices mean by a month. */
const MONTH: Record<Per, number> = { month: 1, day: 26, hour: 208, year: 1 / 12 };
export const monthly = (p: Pay, rates: Rates): number => Math.round(p.amount * MONTH[p.per] * rates[p.cur]);

export interface Plan {
  /** Everything spent before leaving, in taka. */
  cost: number;
  /** The part of it that is borrowed, its simple yearly interest and the months to repay it. */
  loan: number; interest: number; loanMonths: number;
  /** Every month, in taka. */
  pay: number; living: number;
  /** Length of the contract in months. */
  contract: number;
}
export interface Outcome { left: number; installment: number; totalInterest: number; total: number; /** Months until all of it is earned back, or null when it never is. */ months: number | null; saved: number; verdict: 'good' | 'slow' | 'never' }

/** Simple interest on the whole sum, as Probashi Kallyan Bank states it. */
export function plan(p: Plan): Outcome {
  const loan = Math.min(p.loan, p.cost);
  const totalInterest = p.loanMonths > 0 ? Math.round((loan * (p.interest / 100) * p.loanMonths) / 12) : 0;
  const installment = loan > 0 && p.loanMonths > 0 ? Math.ceil((loan + totalInterest) / p.loanMonths) : 0;
  const left = p.pay - p.living;
  const total = p.cost + totalInterest;
  const months = total === 0 ? 0 : left > 0 ? Math.ceil(total / left) : null;
  const saved = left * p.contract - total;
  return { left, installment, totalInterest, total, months, saved, verdict: months === null || months > p.contract ? 'never' : months > p.contract / 2 ? 'slow' : 'good' };
}
