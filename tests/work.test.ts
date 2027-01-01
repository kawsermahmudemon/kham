import { describe, expect, it } from 'vitest';
import { CATALOGUE } from '../shared/catalogue.js';
import { ITEM_KINDS } from '../shared/check.js';
import { FIRST_JOBS } from '../shared/first-jobs.js';
import { JobBody } from '../shared/schemas.js';
import { jobStatus, lastDay, nextDay, type Job } from '../shared/jobs.js';
import { monthly, plan, RATES } from '../shared/money.js';
import { PORTALS, ROUTES, routeById } from '../shared/routes.js';
import { danger, GOING, match, PHONES, points, ranked, SIGNS, type Answers, type PointAnswers } from '../shared/work.js';
import { readBoard } from '../server/notices.js';

const at = (day: string, minutes = 0) => ({ day, minutes });
const job = (more: Partial<Job> = {}): Job => ({ ...FIRST_JOBS[0]!, id: 'x', state: 'live', ...more });

describe('a vacancy', () => {
  it('moves on to the next interview, and is over after the last', () => {
    const j = job({ days: ['2027-01-01', '2027-01-08'], clock: '08:00' });
    expect(nextDay(j, at('2027-01-01', 9 * 60))).toBe('2027-01-01');
    expect(nextDay(j, at('2027-01-01', 11 * 60 + 1))).toBe('2027-01-08');
    expect(jobStatus(j, at('2027-01-08', 60))).toBe('open');
    expect(jobStatus(j, at('2027-01-08', 720))).toBe('over');
    expect(lastDay(j)).toBe('2027-01-08');
  });
  it('comes back every Friday while someone keeps checking it', () => {
    const j = job({ days: [], weekly: 5, clock: '07:00', checked: '2027-01-01' });
    expect(nextDay(j, at('2027-01-01', 300))).toBe('2027-01-01');
    expect(nextDay(j, at('2027-01-01', 800))).toBe('2027-01-08');
    expect(nextDay(j, at('2027-01-03'))).toBe('2027-01-08');
    expect(jobStatus(j, at('2027-02-15'))).toBe('unsure');
    expect(lastDay(j)).toBeNull();
  });
  it('with no date is trusted for a month', () => {
    const j = job({ days: [], checked: '2027-01-01' });
    expect(jobStatus(j, at('2027-01-20'))).toBe('open');
    expect(jobStatus(j, at('2027-02-20'))).toBe('unsure');
    expect(jobStatus({ ...j, state: 'closed' }, at('2027-01-20'))).toBe('over');
  });
  it('of an agency needs its licence number, and every link is https', () => {
    expect(JobBody.safeParse({ ...FIRST_JOBS[0], origin: 'agency', licence: '' }).success).toBe(false);
    expect(JobBody.safeParse({ ...FIRST_JOBS[0], origin: 'agency', licence: 'RL1857' }).success).toBe(true);
    expect(JobBody.safeParse({ ...FIRST_JOBS[0], source: 'javascript:alert(1)' }).success).toBe(false);
    expect(JobBody.safeParse({ ...FIRST_JOBS[0], ageFrom: 40, ageTo: 20 }).success).toBe(false);
  });
  it('from the first list is complete', () => { for (const j of FIRST_JOBS) { expect(JobBody.parse(j)).toEqual(j); expect(routeById(j.route)).toBeTruthy(); } });
});

describe('the ways abroad', () => {
  const me = (a: Partial<Answers>): Answers => ({ sex: null, school: null, money: null, talk: null, born: null, ...a });
  const day = '2027-01-01';
  it('open Jordan to a poor woman who left school, and say why not to a man', () => {
    const jordan = routeById('jordan')!;
    expect(match(jordan, me({ sex: 'f', school: 0, money: 5000, talk: 'none', born: '2001-05-05' }), day).verdict).toBe('yes');
    expect(match(jordan, me({ sex: 'm' }), day)).toMatchObject({ verdict: 'no', no: ['sex'] });
    expect(match(jordan, me({ sex: 'f', born: '1985-01-01' }), day).no).toEqual(['age']);
    expect(ranked(ROUTES, me({ sex: 'f', school: 0, money: 5000, talk: 'none', born: '2001-05-05' }), day)[0]!.r.id).toBe('jordan');
  });
  it('ask for no money where the company pays it all', () => expect(match(routeById('malaysia')!, me({ sex: 'm' }), day).unknown).toEqual(['school']));
  it('never say no for what is not known', () => {
    expect(match(routeById('korea')!, me({}), day)).toMatchObject({ verdict: 'unknown', no: [] });
    expect(match(routeById('korea')!, me({ school: 0, talk: 'none' }), day).no).toEqual(['school', 'talk']);
    // Japan's upper age is not stated, so sixty is not refused.
    expect(match(routeById('japan')!, me({ born: '1966-01-01' }), day).no).toEqual([]);
  });
  it('have a source, a date, both languages and known papers', () => {
    expect(new Set(ROUTES.map((r) => r.id)).size).toBe(ROUTES.length);
    for (const r of ROUTES) {
      expect(r.sources.length, r.id).toBeGreaterThan(0);
      for (const s of [...r.sources.map((x) => x.href), ...PORTALS.map((x) => x.href)]) expect(new URL(s).protocol).toBe('https:');
      for (const i of r.items) expect(ITEM_KINDS).toContain(i.kind);
      const texts = [r.name, r.through, r.talkText, r.cost.text, r.payText, r.now, ...r.gives, ...r.needs, ...r.steps, ...r.watch];
      for (const t of texts) { expect(t.bn, r.id).toMatch(/[\u0980-\u09FF]|^[A-Z]/); expect(t.en, r.id).not.toMatch(/[\u0980-\u09FF]/); }
      if (r.cost.least !== null && r.cost.most !== null) expect(r.cost.least).toBeLessThanOrEqual(r.cost.most);
    }
    expect(CATALOGUE.some((c) => c.id.includes(':'))).toBe(false);
    expect(GOING.length).toBeGreaterThan(8);
    for (const p of PHONES) expect(p.dial).toMatch(/^\+?\d{3,14}$/);
  });
});

it('counts the points for Germany as the government does', () => {
  const p: PointAnswers = { partly: false, shortage: false, years: 0, german: 'none', english: 'less', age: 'over', stayed: false, partner: false };
  expect(points(p)).toEqual({ points: 0, language: false, enough: false });
  expect(points({ ...p, years: 2, german: 'b1', age: 'under35' })).toEqual({ points: 6, language: true, enough: true });
  // Enough points, but no language at all: refused.
  expect(points({ ...p, partly: true, years: 5 })).toEqual({ points: 7, language: false, enough: false });
  expect(points({ ...p, english: 'b2' }).language).toBe(true);
});

describe('the money', () => {
  const base = { cost: 400_000, loan: 300_000, interest: 9, loanMonths: 36, pay: 50_000, living: 10_000, contract: 24 };
  it('adds simple interest and finds the month it is earned back', () => {
    const o = plan(base);
    expect(o).toMatchObject({ totalInterest: 81_000, installment: 10_584, left: 40_000, total: 481_000, months: 13, saved: 479_000, verdict: 'slow' });
    expect(plan({ ...base, cost: 2005, loan: 0 })).toMatchObject({ installment: 0, months: 1, verdict: 'good' });
    expect(plan({ ...base, cost: 0 })).toMatchObject({ months: 0, verdict: 'good' });
  });
  it('says never when the pay does not reach', () => {
    expect(plan({ ...base, pay: 9_000 })).toMatchObject({ months: null, verdict: 'never' });
    expect(plan({ ...base, cost: 2_000_000 }).verdict).toBe('never');
  });
  it('makes a month of hours, days and years', () => {
    expect(monthly({ amount: 130, cur: 'JOD', per: 'month' }, RATES)).toBe(23_010);
    expect(monthly({ amount: 20, cur: 'BND', per: 'day' }, RATES)).toBe(50_128);
    expect(monthly({ amount: 12_000, cur: 'EUR', per: 'year' }, RATES)).toBe(133_300);
  });
});

it('sees the danger in the answers', () => {
  const good = Object.fromEntries(SIGNS.map((s, i) => [i, s.danger === 'yes' ? 'no' : 'yes'])) as Record<number, 'yes' | 'no'>;
  expect(danger(good)).toBe(0);
  expect(danger({ 0: 'no', 1: 'yes' })).toBe(2);
});

it('reads the notice board of BOESL', () => {
  const row = (title: string, day: string, links: string) => `<tr class="table-tr"> <td class="table-td" data-column="id">১</td> <!-- <td class="table-td">Old</td>--> <td class="table-td" data-column="title"> ${title} </td> <td class="table-td" data-column="files"> <!--<span>x</span>--> </td> <td data-column="publish_date"> <span>${day}</span> </td> <td>${links}</td> </tr>`;
  const html = `<table><tr class="table-tr"><th data-column="title">শিরোনাম</th></tr>${row('জর্ডান &amp; <b>ব্রুনাই</b> নিয়োগ', '২৯-১২-২০২৬', '<a href="/pages/notices/long-name-1">দেখুন</a> <a href="/pages/reports/6922df90">রেফারেন্স</a>')}${row('Only its own page', '২৪-১২-২০২৬', '<a href="/pages/notices/own-2">দেখুন</a>')}${row('No date', '', '<a href="/pages/reports/3">x</a>')}</table>`;
  expect(readBoard(html)).toEqual([
    { link: 'https://boesl.gov.bd/pages/reports/6922df90', title: 'জর্ডান & ব্রুনাই নিয়োগ', day: '2026-12-29' },
    { link: 'https://boesl.gov.bd/pages/notices/own-2', title: 'Only its own page', day: '2026-12-24' },
  ]);
  expect(readBoard('<html>closed</html>')).toEqual([]);
});
