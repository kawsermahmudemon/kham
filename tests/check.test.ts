import { describe, expect, it } from 'vitest';
import { CATALOGUE } from '../shared/catalogue.js';
import { check, isReady, letters, NO_PROFILE, slips, sumUp, words, yearsBetween, type Profile, type Rule } from '../shared/check.js';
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
