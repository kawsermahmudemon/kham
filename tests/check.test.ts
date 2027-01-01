import { describe, expect, it } from 'vitest';
import { byId, CATALOGUE, statusOf } from '../shared/catalogue.js';
import { GUIDE, guideFor } from '../shared/guide.js';
import { nextUp } from '../shared/next.js';
import { check, isReady, ITEM_KINDS, letters, NO_PROFILE, slips, sumUp, words, yearsBetween, type Profile, type Rule } from '../shared/check.js';
import { isDay } from '../shared/dates.js';

const me = (p: Partial<Profile>): Profile => ({ ...NO_PROFILE, ...p });
const one = (r: Rule, p: Partial<Profile>, on = '2027-02-01', level: 'bachelor' | 'master' | 'phd' = 'master') => check([r], level, me(p), on)[0]!.verdict;

describe('eligibility', () => {
  it('counts birthdays, not years', () => {
    expect(yearsBetween('2000-02-02', '2027-02-01')).toBe(26);
    expect(yearsBetween('2000-02-01', '2027-02-01')).toBe(27);
    expect(one({ rule: 'under', age: 30 }, { born: '1997-02-02' })).toBe('yes');
    expect(one({ rule: 'under', age: 30 }, { born: '1997-02-01' })).toBe('no');
  });
  it('compares marks with the degree before', () => {
    expect(one({ rule: 'marks', percent: 75 }, { bachelor: 3.0 })).toBe('yes');
    expect(one({ rule: 'marks', percent: 75 }, { bachelor: 2.99 })).toBe('no');
    expect(one({ rule: 'marks', percent: 70 }, { hsc: 3.5, bachelor: 2 }, undefined, 'bachelor')).toBe('yes');
    expect(one({ rule: 'marks', percent: 75 }, { bachelor: 2.5, master: 3.5 }, undefined, 'phd')).toBe('yes');
  });
  it('knows a degree can be too new or too old', () => {
    const done = { bachelorDone: '2025-06-30' };
    expect(one({ rule: 'degreeAtLeast', years: 2 }, done)).toBe('no');
    expect(one({ rule: 'degreeAtLeast', years: 2 }, done, '2027-06-30')).toBe('yes');
    expect(one({ rule: 'degreeAtMost', years: 6 }, { bachelorDone: '2021-02-01' })).toBe('yes');
    expect(one({ rule: 'degreeAtMost', years: 6 }, { bachelorDone: '2021-01-31' })).toBe('no');
    expect(one({ rule: 'finished' }, { bachelorDone: '2027-06-01' })).toBe('no');
  });
  it('says not known instead of no when something is missing', () => {
    for (const s of CATALOGUE) for (const level of s.levels) expect(check(s.rules[level] ?? [], level, NO_PROFILE, '2027-01-01').every((f) => f.verdict === 'unknown')).toBe(true);
    expect(sumUp(check([{ rule: 'ielts', band: 6 }, { rule: 'under', age: 30 }], 'master', me({ ielts: 5.5 }), '2027-01-01'))).toBe('no');
  });
  it('does not let a note decide', () => {
    const note: Rule = { rule: 'note', bn: '', en: '' };
    expect(sumUp(check([note, { rule: 'ielts', band: 6 }], 'master', me({ ielts: 7 }), '2027-01-01'))).toBe('yes');
    expect(sumUp(check([note], 'master', NO_PROFILE, '2027-01-01'))).toBe('unknown');
  });
});

it('has a source and a date for every scholarship on the list', () => {
  for (const s of CATALOGUE) {
    expect(s.source).toMatch(/^https:\/\//);
    expect(isDay(s.checked)).toBe(true);
    for (const level of s.levels) expect(s.rules[level]?.length).toBeGreaterThan(0);
  }
});

it('does not count a paper that runs out too early', () => {
  const paper = (expires: string | null) => ({ state: 'todo' as const, paper: { state: 'ready' as const, expires } });
  expect(isReady(paper('2027-01-31'), '2027-02-01', '2027-01-01')).toBe(false);
  expect(isReady(paper('2027-02-01'), '2027-02-01', '2027-01-01')).toBe(true);
  expect(isReady(paper('2026-12-31'), null, '2027-01-01')).toBe(false);
  expect(isReady(paper(null), '2027-02-01', '2027-01-01')).toBe(true);
  expect(isReady({ state: 'ready', paper: null }, null, '2027-01-01')).toBe(true);
});

describe('writing', () => {
  it('counts like a form does', () => {
    expect(words('I am  from\nBelkuchi - Sirajganj.')).toBe(5);
    expect(words('আমি বাংলাদেশের ছাত্র।')).toBe(3);
    expect(words('')).toBe(0);
    expect(letters('কি')).toBe(1);
  });
  it('finds the name left over from another application', () => {
    const found = slips('I have always wanted to study in Hungary at this university.', 'Chevening, United Kingdom', ['Stipendium Hungaricum, Hungary', 'DAAD EPOS, Germany'], null);
    expect(found).toEqual([{ slip: 'otherName', found: 'hungary' }]);
  });
  it('knows a country by its Bangla and its English name', () => {
    expect(slips('I chose Germany because of its research.', 'Stipendium, হাঙ্গেরি', ['DAAD, জার্মানি'], null)).toEqual([{ slip: 'otherName', found: 'germany' }]);
    expect(slips('I chose Hungary.', 'Stipendium, হাঙ্গেরি', ['Another one, Hungary'], null)).toEqual([]);
    expect(slips('জার্মানিতে নয়, জাপান', 'MEXT, Japan', ['DAAD, Germany'], null)).toEqual([]);
    expect(slips('The United States and the United Kingdom', 'Chevening, UK', ['Fulbright, USA'], null)).toEqual([]);
  });
  it('does not complain about names both share, or ordinary words', () => {
    expect(slips('Japan is my choice. This university and programme suit me.', 'MEXT Research, Japan', ['MEXT Undergraduate, Japan', 'Some University Programme'], null)).toEqual([]);
  });
  it('finds blanks, doubled words and too many words', () => {
    const s = slips('Dear [name], I will join the the lab. TODO', '', [], { count: 5, by: 'words' });
    expect(s.map((x) => x.slip)).toEqual(['blank', 'blank', 'twice', 'long']);
    expect(s.at(-1)).toEqual({ slip: 'long', over: 4 });
  });
});

describe('the list of scholarships', () => {
  it('is complete in both languages and links only to safe addresses', () => {
    expect(new Set(CATALOGUE.map((c) => c.id)).size).toBe(CATALOGUE.length);
    for (const c of CATALOGUE) {
      const texts = [c.country, c.money, c.length, c.when, ...c.pays, ...c.steps, ...c.tips, ...(c.later ?? []).map((l) => l.what), ...(c.more ?? []).map((m) => m.title), ...c.items.flatMap((i) => (typeof i === 'string' ? [] : [i.title]))];
      for (const t of texts) { expect(t.bn.trim(), c.id).not.toBe(''); expect(t.en, c.id).not.toMatch(/[\u0980-\u09FF]/); }
      for (const l of [c.source, ...(c.more ?? []).map((m) => m.link)]) expect(l).toMatch(/^https:\/\//);
      for (const d of [c.deadline, ...(c.later ?? [])]) if (d) { expect(isDay(d.day)).toBe(true); expect(d.clock ?? '12:00').toMatch(/^[0-2]\d:[0-5]\d$/); }
      for (const i of c.items) expect(ITEM_KINDS).toContain(typeof i === 'string' ? i : i.kind);
      expect(c.months.every((m) => m >= 1 && m <= 12)).toBe(true);
      if (c.opens && c.deadline) expect(c.opens < c.deadline.day).toBe(true);
      if (!c.deadline && !c.varies) expect(c.months.length, c.id).toBeGreaterThan(0);
    }
  });
  it('knows what is open on a day, and closes by itself', () => {
    const on = (id: string, day: string) => statusOf(byId(id)!, day);
    expect([on('cgs', '2027-01-10'), on('cgs', '2027-01-11'), on('cgs', '2027-10-01')]).toEqual(['open', 'closed', 'soon']);
    expect([on('turkiye', '2027-01-09'), on('turkiye', '2027-01-10'), on('turkiye', '2027-02-21')]).toEqual(['soon', 'open', 'closed']);
    expect([on('commonwealth-master', '2027-01-01'), on('commonwealth-master', '2027-07-01')]).toEqual(['closed', 'soon']);
    expect(on('erasmus-mundus', '2027-05-01')).toBe('varies');
  });
  it('does not turn people away when another route is open to them', () => {
    expect(one({ rule: 'gpa', of4: 2.64 }, { bachelor: 2.5 })).toBe('unknown');
    expect(one({ rule: 'gpa', of4: 2.64 }, { bachelor: 2.64 })).toBe('yes');
    expect([1000, 2800, 3499, 3500].map((workHours) => one({ rule: 'workYears', years: 2 }, { workHours }))).toEqual(['no', 'unknown', 'unknown', 'yes']);
    expect([5.5, 6, 6.5].map((ielts) => one({ rule: 'ielts', band: 6.5, lower: 6 }, { ielts }))).toEqual(['no', 'unknown', 'yes']);
    expect(one({ rule: 'ielts', band: 7 }, { ielts: 6.5 })).toBe('no');
  });
  it('has a guide for the papers that take time', () => {
    for (const g of GUIDE) { expect(g.steps.length).toBeGreaterThan(1); if (g.link) expect(g.link.href).toMatch(/^https:\/\/[\w.]+\.gov\.bd\/|^https:\/\/www\.mygov\.bd\//); }
    expect(guideFor('other', 'পুলিশ ক্লিয়ারেন্স')?.id).toBe('police');
    expect(guideFor('transcript', 'Transcript, apostilled')?.id).toBe('apostille');
    expect(guideFor('other', 'Pre-admission letter')).toBe(null);
  });
});

describe('what to do next', () => {
  const desk = { today: '2027-01-01', papers: [] as any[], applications: [] as any[], items: [] as any[], contacts: [] as any[] };
  const app = (more = {}) => ({ id: 'a', listed: null, name: 'DAAD', deadline: '2027-01-20', stage: 'preparing' as const, ...more });
  const item = (more = {}) => ({ id: 'i', applicationId: 'a', kind: 'form' as const, title: 'Form', state: 'todo' as const, who: '', paperId: null, ...more });
  it('counts what is missing and asks for a late reference', () => {
    const next = nextUp({ ...desk, applications: [app()], items: [item(), item({ id: 'j', kind: 'letter', state: 'waiting', who: 'Rehana' })] });
    expect(next.map((n) => n.do)).toEqual(['remind', 'finish']);
    expect(next[1]).toMatchObject({ left: 2, day: '2027-01-20' });
  });
  it('names a paper that runs out too early once, not for every envelope', () => {
    const papers = [{ id: 'p', title: 'IELTS', state: 'ready' as const, expires: '2027-01-15' }];
    const next = nextUp({ ...desk, papers, applications: [app(), app({ id: 'b' })], items: [item({ paperId: 'p' }), item({ id: 'k', applicationId: 'b', paperId: 'p' })] });
    expect(next.filter((n) => n.do === 'renew')).toHaveLength(1);
  });
  it('waits ten days before writing to a professor again', () => {
    const at = (sentOn: string, state: 'sent' | 'replied' = 'sent') => nextUp({ ...desk, applications: [app({ deadline: null })], contacts: [{ id: 'c', applicationId: 'a', name: 'Weber', state, sentOn }] }).length;
    expect([at('2026-12-23'), at('2026-12-22'), at('2026-12-01', 'replied')]).toEqual([0, 1, 0]);
  });
  it('remembers the second step after the first is posted', () => {
    const next = nextUp({ ...desk, applications: [app({ listed: 'si-sweden', stage: 'posted' })] });
    expect(next).toEqual([expect.objectContaining({ do: 'later', day: '2027-02-24' })]);
    expect(nextUp({ ...desk, applications: [app({ listed: 'si-sweden', stage: 'lost' })] })).toEqual([]);
  });
});
