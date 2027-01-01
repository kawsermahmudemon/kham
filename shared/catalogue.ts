/**
 * A few scholarships open to students from Bangladesh, with rules read on the official pages on the day in `checked`.
 * Rules change every year. The page shows the date and the source beside each one.
 */
import type { ItemKind, Level, Rule } from './check.js';
import type { Day } from './dates.js';

export interface Listed {
  id: string;
  name: string;
  country: { bn: string; en: string };
  levels: Level[];
  rules: Partial<Record<Level, Rule[]>>;
  /** True when the last round is over and the next one has no date. */
  closed?: true;
  /** In Bangladesh time. Null when the next round has no date yet. */
  deadline: { day: Day; clock: string } | null;
  /** What is known about the time of year. */
  when: { bn: string; en: string };
  items: ItemKind[];
  source: string;
  checked: Day;
}
const note = (bn: string, en: string): Rule => ({ rule: 'note', bn, en });

export const CATALOGUE: Listed[] = [
  {
    id: 'stipendium', name: 'Stipendium Hungaricum 2027/28', country: { bn: 'হাঙ্গেরি', en: 'Hungary' }, levels: ['bachelor', 'master', 'phd'],
    // 1 February, 2 p.m. in Budapest.
    deadline: { day: '2027-02-01', clock: '19:00' },
    when: { bn: 'সময় বাড়িয়ে ১ ফেব্রুয়ারি ২০২৭ করা হয়েছে', en: 'Extended to 1 February 2027' },
    rules: Object.fromEntries((['bachelor', 'master', 'phd'] as const).map((l) => [l, [
      note('বাংলাদেশের শিক্ষা মন্ত্রণালয়ের মনোনয়নও লাগে, সেখানে আলাদা আবেদন করতে হয় কি না দেখে নিন', 'You also need to be nominated by the responsible ministry in Bangladesh. Check its own notice'),
      note('ভাষার শর্ত প্রতিটা কোর্সে আলাদা', 'Each course sets its own language requirement'),
    ]])),
    items: ['form', 'passport', 'transcript', 'certificate', 'essay', 'language', 'letter', 'health', 'photo'],
    source: 'https://apply.stipendiumhungaricum.hu/news/new/142-application-deadline-extended-1-february-2027-important-updates-applicants', checked: '2027-01-01',
  },
  {
    id: 'turkiye', name: 'Türkiye Bursları', country: { bn: 'তুরস্ক', en: 'Türkiye' }, levels: ['bachelor', 'master', 'phd'],
    deadline: null, when: { bn: 'সাধারণত জানুয়ারি-ফেব্রুয়ারিতে। এবারের তারিখ সরকারি সাইটে দেখুন', en: 'Usually January to February. See the official site for this year' },
    rules: {
      bachelor: [{ rule: 'under', age: 21 }, { rule: 'marks', percent: 70 }, note('মেডিকেল, ডেন্টাল বা ফার্মেসি হলে ৯০% লাগে', 'Medicine, dentistry and pharmacy need 90%')],
      master: [{ rule: 'under', age: 30 }, { rule: 'marks', percent: 75 }], phd: [{ rule: 'under', age: 35 }, { rule: 'marks', percent: 75 }],
    },
    items: ['form', 'passport', 'transcript', 'certificate', 'essay', 'letter', 'photo'],
    source: 'https://www.turkiyeburslari.gov.tr/sayfa/how-to-navigate-the-turkiye-scholarship-program-a-guide-for-students-106', checked: '2027-01-01',
  },
  {
    id: 'chevening', name: 'Chevening', country: { bn: 'যুক্তরাজ্য', en: 'United Kingdom' }, levels: ['master'],
    deadline: null, when: { bn: 'পরের পর্বের তারিখ এখনও জানা যায়নি', en: 'No date yet for the next round' },
    rules: { master: [{ rule: 'finished' }, { rule: 'degreeAtLeast', years: 2 }, { rule: 'work', hours: 2800 }, note('পড়া শেষে কমপক্ষে দুই বছর দেশে থাকতে হবে', 'You must return home for at least two years afterwards')] },
    items: ['form', 'passport', 'transcript', 'certificate', 'essay', 'letter'],
    source: 'https://www.chevening.org/resource-hub/guidance/eligibility/', checked: '2027-01-01',
  },
  {
    id: 'epos', name: 'DAAD EPOS', country: { bn: 'জার্মানি', en: 'Germany' }, levels: ['master', 'phd'],
    deadline: null, when: { bn: 'প্রতিটা কোর্সের তারিখ আলাদা', en: 'Each course has its own deadline' },
    rules: Object.fromEntries((['master', 'phd'] as const).map((l) => [l, [
      { rule: 'finished' }, { rule: 'degreeAtMost', years: 6 }, { rule: 'work', hours: 3500 },
      note('কাজটা কোর্সের বিষয়ের সাথে মিলতে হবে, ইন্টার্নশিপ ধরা হয় না। ৩৫০০ ঘণ্টা মানে মোটামুটি দুই বছর', 'The work has to match the course, and internships do not count. 3,500 hours is roughly two years'),
      note('ফল ক্লাসের উপরের এক-তৃতীয়াংশে থাকতে হবে', 'Your results should be in the top third'),
    ] as Rule[]])),
    items: ['form', 'passport', 'transcript', 'certificate', 'essay', 'letter', 'letter', 'cv', 'language'],
    source: 'https://static.daad.de/media/daad_de/pdfs_nicht_barrierefrei/in-deutschland-studieren-forschen-lehren/daad_programmbroschuere_epos_2026-27.pdf', checked: '2027-01-01',
  },
  {
    id: 'mext-research', name: 'MEXT Research Students 2027', country: { bn: 'জাপান', en: 'Japan' }, levels: ['master', 'phd'], closed: true,
    deadline: null, when: { bn: 'দূতাবাসের ২০২৭ সালের আবেদন শেষ। পরের পর্বে জন্মতারিখের শর্ত বদলাবে', en: 'The 2027 embassy round is closed. The birth date rule changes with the next round' },
    rules: Object.fromEntries((['master', 'phd'] as const).map((l) => [l, [{ rule: 'bornFrom', day: '1992-04-02' }, { rule: 'finished' }, note('আগের পড়ার বিষয় বা কাছাকাছি বিষয়েই আবেদন করতে হয়', 'You apply in the field you studied, or one close to it')] as Rule[]])),
    items: ['form', 'passport', 'transcript', 'certificate', 'essay', 'letter', 'health', 'photo'],
    source: 'https://www.bd.emb-japan.go.jp/itpr_ja/00_000706.html', checked: '2027-01-01',
  },
  {
    id: 'mext-undergraduate', name: 'MEXT Undergraduate 2027', country: { bn: 'জাপান', en: 'Japan' }, levels: ['bachelor'], closed: true,
    deadline: null, when: { bn: 'দূতাবাসের ২০২৭ সালের আবেদন শেষ। পরের পর্বে জন্মতারিখের শর্ত বদলাবে', en: 'The 2027 embassy round is closed. The birth date rule changes with the next round' },
    rules: { bachelor: [{ rule: 'bornFrom', day: '2002-04-02' }, { rule: 'finished' }, note('লিখিত পরীক্ষা আছে', 'There is a written exam')] },
    items: ['form', 'passport', 'transcript', 'certificate', 'letter', 'health', 'photo'],
    source: 'https://www.studyinjapan.go.jp/en/_mt/2026/04/2027_Guidelines_Undergraduate_E.pdf', checked: '2027-01-01',
  },
];
