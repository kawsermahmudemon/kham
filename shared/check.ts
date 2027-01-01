/** Who can apply, which papers are in order, and what is still wrong in a text. */
import type { Day } from './dates.js';

// Eligibility ---------------------------------------------------------------------------------

export const LEVELS = ['bachelor', 'master', 'phd'] as const;
export type Level = (typeof LEVELS)[number];
/** What an envelope is for. 'work' is a job abroad. */
export const AIMS = [...LEVELS, 'work'] as const;
export type Aim = (typeof AIMS)[number];

/** Everything is optional. What is not filled in makes an answer "not known", never "no". */
export interface Profile {
  born: Day | null;
  /** Out of 5. */
  hsc: number | null;
  /** Out of 4, with the day the degree was or will be finished. */
  bachelor: number | null;
  bachelorDone: Day | null;
  master: number | null;
  masterDone: Day | null;
  /** Hours of work after the bachelor's degree. A year of full-time work is about 1,400 to 1,800. */
  workHours: number | null;
  ielts: number | null;
  passportUntil: Day | null;
  /** For work abroad: four answers that decide which ways are open. */
  sex: 'f' | 'm' | null;
  school: 0 | 10 | 12 | 16 | null;
  /** What can be spent before leaving, in taka. */
  money: number | null;
  talk: 'none' | 'learn' | 'have' | null;
}
export const NO_PROFILE: Profile = { born: null, hsc: null, bachelor: null, bachelorDone: null, master: null, masterDone: null, workHours: null, ielts: null, passportUntil: null, sex: null, school: null, money: null, talk: null };

export type Rule =
  | { rule: 'under'; age: number }
  | { rule: 'bornFrom'; day: Day }
  | { rule: 'marks'; percent: number }
  | { rule: 'finished' }
  | { rule: 'work'; hours: number }
  | { rule: 'degreeAtMost'; years: number }
  | { rule: 'degreeAtLeast'; years: number }
  /** In years of full-time work. Between 1,400 and 1,750 hours a year it depends on the country, so that is "not known". */
  | { rule: 'workYears'; years: number }
  /** Out of 4. Missing it is "not known", because these scholarships also accept a rank in class. */
  | { rule: 'gpa'; of4: number }
  /** From `lower` up, some groups of people are accepted. */
  | { rule: 'ielts'; band: number; lower?: number }
  /** Something only the person can judge. Shown, never decided. */
  | { rule: 'note'; bn: string; en: string };
export type Verdict = 'yes' | 'no' | 'unknown';
export interface Finding { rule: Rule; verdict: Verdict; /** The person's own value, to show beside the rule. */ have: number | string | null }

/** Full years between two days. */
export function yearsBetween(from: Day, to: Day): number {
  const years = Number(to.slice(0, 4)) - Number(from.slice(0, 4));
  return to.slice(5) < from.slice(5) ? years - 1 : years;
}
/** The last degree finished before the level applied for. */
function before(level: Level, p: Profile): { percent: number | null; done: Day | null } {
  const of = (x: number | null, top: number) => (x === null ? null : Math.round((x / top) * 1000) / 10);
  if (level === 'bachelor') return { percent: of(p.hsc, 5), done: null };
  if (level === 'master') return { percent: of(p.bachelor, 4), done: p.bachelorDone };
  return { percent: of(p.master ?? p.bachelor, 4), done: p.masterDone ?? p.bachelorDone };
}

/** `on` is the deadline when it is known, and today when it is not. */
export function check(rules: Rule[], level: Level, p: Profile, on: Day): Finding[] {
  const last = before(level, p);
  const say = (rule: Rule, have: number | string | null, ok: boolean): Finding => ({ rule, have, verdict: have === null ? 'unknown' : ok ? 'yes' : 'no' });
  return rules.map((r): Finding => {
    switch (r.rule) {
      case 'under': { const age = p.born ? yearsBetween(p.born, on) : null; return say(r, age, age! < r.age); }
      case 'bornFrom': return say(r, p.born, p.born! >= r.day);
      case 'marks': return say(r, last.percent, last.percent! >= r.percent);
      case 'finished': return level === 'bachelor' ? say(r, p.hsc, true) : say(r, last.done, last.done! <= on);
      case 'work': return say(r, p.workHours, p.workHours! >= r.hours);
      case 'degreeAtMost': { const y = last.done ? yearsBetween(last.done, on) : null; return say(r, y, y! < r.years || (y === r.years && last.done!.slice(5) === on.slice(5))); }
      case 'degreeAtLeast': { const y = last.done ? yearsBetween(last.done, on) : null; return say(r, y, y! >= r.years); }
      case 'workYears': return { ...say(r, p.workHours, p.workHours! >= r.years * 1750), ...(p.workHours !== null && p.workHours < r.years * 1750 && p.workHours >= r.years * 1400 && { verdict: 'unknown' as const }) };
      case 'gpa': { const have = level === 'phd' ? p.master ?? p.bachelor : p.bachelor; return { rule: r, have, verdict: have !== null && have >= r.of4 ? 'yes' : 'unknown' }; }
      case 'ielts': return { ...say(r, p.ielts, p.ielts! >= r.band), ...(p.ielts !== null && p.ielts < r.band && p.ielts >= (r.lower ?? r.band) && { verdict: 'unknown' as const }) };
      case 'note': return { rule: r, verdict: 'unknown', have: null };
    }
  });
}
/** One answer from many. A note does not hold anyone back, but notes alone are not an answer either. */
export function sumUp(findings: Finding[]): Verdict {
  if (findings.every((f) => f.rule.rule === 'note')) return 'unknown';
  if (findings.some((f) => f.verdict === 'no')) return 'no';
  return findings.some((f) => f.verdict === 'unknown' && f.rule.rule !== 'note') ? 'unknown' : 'yes';
}

// The envelope ------------------------------------------------------------------------------------

export const ITEM_KINDS = ['form', 'passport', 'transcript', 'certificate', 'essay', 'letter', 'language', 'cv', 'health', 'photo', 'contract', 'visa', 'card', 'other'] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];
export const STATES = ['todo', 'waiting', 'ready'] as const;
export type State = (typeof STATES)[number];
export const STAGES = ['preparing', 'posted', 'interview', 'won', 'lost', 'dropped'] as const;
export type Stage = (typeof STAGES)[number];

/** Where an email to a professor or supervisor stands. */
export const CONTACT_STATES = ['draft', 'sent', 'replied', 'agreed', 'declined'] as const;
export type ContactState = (typeof CONTACT_STATES)[number];

export interface Packed { state: State; /** From the shelf of papers, when this item uses one. */ paper: { state: State; expires: Day | null } | null }
/** A paper that runs out before the deadline does not count as ready. */
export const isReady = (i: Packed, deadline: Day | null, today: Day): boolean => {
  if (!i.paper) return i.state === 'ready';
  const until = deadline && deadline > today ? deadline : today;
  return i.paper.state === 'ready' && (i.paper.expires === null || i.paper.expires >= until);
};

// Writing ---------------------------------------------------------------------------------------------

/** Words as an application form counts them: groups of letters or digits between spaces. */
export const words = (text: string): number => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
/** People see one letter in কি, so a letter with its signs counts once. */
export const letters = (text: string): number => [...new Intl.Segmenter('bn', { granularity: 'grapheme' }).segment(text.replace(/\r\n/g, '\n'))].length;

export type Slip =
  | { slip: 'otherName'; found: string }
  | { slip: 'blank'; found: string }
  | { slip: 'twice'; found: string }
  | { slip: 'long'; over: number };

/** Countries students from Bangladesh often apply to. A letter in English has to be checked against a name typed in Bangla. */
const CODES = 'AU AT BE BN BR CA CN CZ DK EG EE FI FR DE GR HK HU IS IN ID IE IT JP KR KW LV LT LU MY MV MT MX MA NL NZ NO OM PK PH PL PT QA RO RU SA SG SK SI ZA ES LK SE CH TW TH TR AE GB US VN'.split(' ');
const COUNTRIES: string[][] = (() => {
  const [bn, en] = ['bn', 'en'].map((l) => new Intl.DisplayNames([l], { type: 'region' }));
  const more: Record<string, string[]> = { GB: ['UK', 'England', 'Britain', 'ব্রিটেন', 'ইংল্যান্ড', 'ইউকে'], US: ['USA', 'America', 'আমেরিকা', 'মার্কিন যুক্তরাষ্ট্র'], TR: ['Turkey', 'Türkiye', 'তুরস্ক'], KR: ['Korea', 'কোরিয়া'], CZ: ['Czech'], NL: ['Holland', 'নেদারল্যান্ড'] };
  return CODES.map((c) => [bn!.of(c)!, en!.of(c)!, ...(more[c] ?? [])]);
})();
/** Adds the other names of every country that is named in `s`. */
export const withCountries = (s: string): string => {
  const words = ` ${SAME(s).split(/[^\p{L}\p{M}\p{N}]+/u).join(' ')} `;
  return [s, ...COUNTRIES.filter((names) => names.some((n) => words.includes(` ${SAME(n)} `))).flat()].join(' ');
};

const SAME = (s: string) => s.normalize('NFC').toLowerCase();
/** Names worth looking for. "Hungary" counts; "the University of" alone does not. */
const COMMON = new Set(['united', 'kingdom', 'states', 'republic', 'south', 'north', 'university', 'scholarship', 'scholarships', 'programme', 'program', 'international', 'government', 'college', 'institute', 'school', 'master', 'masters', 'bachelor', 'science', 'research', 'students', 'student', 'global', 'বিশ্ববিদ্যালয়', 'বৃত্তি', 'স্কলারশিপ', 'সরকার'].map(SAME));
const namesIn = (s: string) => SAME(s).split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length >= 4 && !/^\d+$/.test(w) && !COMMON.has(w));

/**
 * The mistakes that sink an application and that nobody sees after the tenth reading: another scholarship's name
 * left over from the text it was copied from, a [blank] never filled in, a word typed twice, and a text that is too long.
 */
export function slips(text: string, own: string, others: string[], limit: { count: number; by: 'words' | 'letters' } | null): Slip[] {
  const out: Slip[] = [];
  const mine = new Set(namesIn(withCountries(own)));
  const seen = new Set(SAME(text).split(/[^\p{L}\p{M}\p{N}]+/u));
  const foreign = new Set(others.map(withCountries).flatMap(namesIn).filter((w) => !mine.has(w)));
  for (const w of foreign) if (seen.has(w)) out.push({ slip: 'otherName', found: w });
  for (const m of text.matchAll(/\[[^\]\n]{0,60}\]|\b(?:XX+|TODO|TBD)\b|_{3,}/g)) out.push({ slip: 'blank', found: m[0] });
  // জন জন and "had had" can be right, so this only points.
  for (const m of text.matchAll(/(?<![\p{L}\p{M}])([a-z]{2,})\s+\1(?![\p{L}\p{M}])/giu)) out.push({ slip: 'twice', found: m[1]! });
  if (limit && limit.count > 0) {
    const n = limit.by === 'words' ? words(text) : letters(text);
    if (n > limit.count) out.push({ slip: 'long', over: n - limit.count });
  }
  return out.slice(0, 30);
}
