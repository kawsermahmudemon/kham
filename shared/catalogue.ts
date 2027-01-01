/**
 * Scholarships open to students from Bangladesh. Dates, rules and amounts were read on the day in `checked`, on the
 * page in `source` unless a line says otherwise. Rules change every year, so the page shows the date and the link beside each one.
 */
import type { ItemKind, Level, Rule } from './check.js';
import { addDays, type Day } from './dates.js';

export interface Text { bn: string; en: string }
/** In Bangladesh time. `clock` is null when the page gives the day but not the hour. */
export interface When { day: Day; clock: string | null }
export interface Listed {
  id: string;
  name: string;
  country: Text;
  levels: Level[];
  /** One line on the money, for the list. */
  money: Text;
  pays: Text[];
  length: Text;
  rules: Partial<Record<Level, Rule[]>>;
  steps: Text[];
  tips: Text[];
  /** Months when it usually takes applications, 1 to 12. */
  months: number[];
  /** Each course or university sets its own dates. */
  varies?: true;
  opens: Day | null;
  /** Null when the next round has no date yet. */
  deadline: When | null;
  /** The dates are the usual ones, not yet announced for this round. */
  expected?: true;
  /** What is due after the first deadline. */
  later?: (When & { what: Text })[];
  /** What is known about the time of year. */
  when: Text;
  items: (ItemKind | { kind: ItemKind; title: Text; only?: Level[] })[];
  source: string;
  more?: { title: Text; link: string }[];
  checked: Day;
}

const CHECKED = '2027-01-01';
const T = (bn: string, en: string): Text => ({ bn, en });
const note = (bn: string, en: string): Rule => ({ rule: 'note', bn, en });
const same = (levels: Level[], rules: Rule[]): Listed['rules'] => Object.fromEntries(levels.map((l) => [l, rules]));
const named = (kind: ItemKind, bn: string, en: string, only?: Level[]) => ({ kind, title: T(bn, en), ...(only && { only }) });

const UK = T('যুক্তরাজ্য', 'United Kingdom');
const JAPAN = T('জাপান', 'Japan');
const KOREA = T('দক্ষিণ কোরিয়া', 'South Korea');
const TUITION = T('পুরো টিউশন ফি', 'Full tuition');
const RETURN_FLIGHT = T('যাওয়া-আসার বিমান ভাড়া', 'Flights there and back');
const INSURANCE = T('স্বাস্থ্যবীমা', 'Health insurance');
const AMOUNT_UNREAD = T('টাকার অঙ্কটা আমরা মিলিয়ে দেখতে পারিনি, সরকারি পাতায় দেখে নিন', 'We could not check the amount. Look on the official page');
const GO_HOME = note('পড়া শেষে দেশে ফিরতে হবে', 'You must return home after your studies');
const CANNOT_PAY = note('এই বৃত্তি ছাড়া যুক্তরাজ্যে পড়ার সামর্থ্য নেই, এমন হতে হবে', 'You could not afford to study in the UK without it');
const TWO_ONE = note('অনার্সে অন্তত ২:১ (আপার সেকেন্ড ক্লাস) মানের ফল, অথবা ২:২ সাথে মাস্টার্স', "A degree of at least 2:1 (upper second class), or 2:2 with a master's");
const BY_START = note('কোর্স শুরুর আগেই অনার্স শেষ হতে হবে', "Your bachelor's must be finished before the course starts");
const NO_IELTS = T('কমিশন নিজে IELTS চায় না, তবে বিশ্ববিদ্যালয় চাইতে পারে', 'The commission does not ask for IELTS, but a university may');
const MONTHLY_UK = T('মাসে £১,৭১২, লন্ডনে £২,০০০', '£1,712 a month, £2,000 in London');
const CSC_PAPERS: Listed['items'] = ['form', named('passport', 'পাসপোর্ট বা জাতীয় পরিচয়পত্র', 'Passport or national ID'), named('transcript', 'সব ডিগ্রির পুরো ট্রান্সক্রিপ্ট', 'Full transcripts of every degree'), named('essay', 'ডেভেলপমেন্ট ইমপ্যাক্ট স্টেটমেন্ট', 'Development impact statement'), named('letter', 'সুপারিশপত্র, সই করা', 'Reference, signed'), named('letter', 'সুপারিশপত্র, সই করা', 'Reference, signed')];

export const CATALOGUE: Listed[] = [
  {
    id: 'cgs', name: 'Chinese Government Scholarship', country: T('চীন', 'China'), levels: ['bachelor', 'master', 'phd'],
    money: T('মাসে ২,৫০০ থেকে ৩,৫০০ ইউয়ান', 'CNY 2,500 to 3,500 a month'),
    pays: [TUITION, T('ক্যাম্পাসে থাকা, অথবা থাকার ভাতা', 'A campus room or a housing allowance'), T('মাসে অনার্সে ২,৫০০, মাস্টার্সে ৩,০০০, পিএইচডিতে ৩,৫০০ ইউয়ান', "CNY 2,500 a month for a bachelor's, 3,000 for a master's, 3,500 for a PhD"), T('চিকিৎসা বীমা', 'Medical insurance')],
    length: T('কোর্সের পুরো সময়, লাগলে সাথে এক বছর চীনা ভাষা', 'The whole course, plus a year of Chinese if you need it'),
    opens: null, deadline: { day: '2027-01-10', clock: null }, months: [11, 12, 1],
    when: T('বাংলাদেশ থেকে ২০২৭-২৮ সালের আবেদন ১০ জানুয়ারি ২০২৭ পর্যন্ত', 'For 2027-28, applications from Bangladesh close on 10 January 2027'),
    rules: {
      bachelor: [{ rule: 'under', age: 25 }, { rule: 'finished' }, note('আবেদনের আগেই CSCA পরীক্ষার ফল লাগবে', 'You need a CSCA test result before you apply')],
      master: [{ rule: 'under', age: 35 }, note('পড়া চলতে থাকলে বিশ্ববিদ্যালয়ের প্রত্যয়নপত্র দিয়েও আবেদন করা যায়', 'If you have not graduated yet, a certificate from your university will do'), note('চীনা ভাষায় পড়লে HSK ৪ লাগে', 'A course taught in Chinese needs HSK 4')],
      phd: [{ rule: 'under', age: 40 }, note('মাস্টার্স বা সমমানের ডিগ্রি লাগে', "You need a master's degree or its equal"), note('চীনা ভাষায় পড়লে HSK ৪ লাগে', 'A course taught in Chinese needs HSK 4')],
    },
    steps: [
      T('campuschina.org-এ বিশ্ববিদ্যালয় আর বিষয় বাছুন', 'Choose a university and a subject on campuschina.org'),
      T('সেই বিশ্ববিদ্যালয় বা প্রফেসরকে লিখে প্রি-অ্যাডমিশন লেটার নিন', 'Write to the university or a professor for a pre-admission letter'),
      T('সরকারি সাইটে অনলাইন ফর্ম পূরণ করুন', 'Fill in the form on the official site'),
      T('বাংলাদেশে কোন অফিসে কাগজ দিতে হবে, দূতাবাস আর শিক্ষা মন্ত্রণালয়ের বিজ্ঞপ্তিতে দেখে নিন', 'See the notices of the embassy and the Ministry of Education for where to hand in your papers'),
    ],
    tips: [
      T('যা যা দেয় তার তালিকায় বিমান ভাড়া নেই', 'Flights are not in the list of what it pays'),
      T('স্টাডি প্ল্যান মাস্টার্স ও পিএইচডিতে অন্তত ১,০০০ শব্দ, অনার্সে ২০০', "The study plan needs at least 1,000 words for a master's or PhD, and 200 for a bachelor's"),
      T('অনেক বিশ্ববিদ্যালয় আলাদাভাবেও এই বৃত্তি দেয়। তাদের তারিখ আলাদা', 'Many universities also give this scholarship themselves, with their own dates'),
      T('পুলিশ ক্লিয়ারেন্স আর মেডিকেল দুটোই ৬ মাসের মধ্যে করা হতে হবে', 'The police clearance and the medical report must both be less than 6 months old'),
    ],
    items: ['form', 'passport', named('certificate', 'সর্বোচ্চ ডিগ্রির সনদ, নোটারি করা', 'Highest degree, notarised'), 'transcript', named('essay', 'স্টাডি প্ল্যান', 'Study plan'), named('other', 'প্রি-অ্যাডমিশন লেটার', 'Pre-admission letter'), named('other', 'CSCA পরীক্ষার ফল', 'CSCA test result', ['bachelor']), named('letter', 'সুপারিশপত্র, প্রফেসর', 'Reference, professor', ['master', 'phd']), named('letter', 'সুপারিশপত্র, প্রফেসর', 'Reference, professor', ['master', 'phd']), 'language', named('health', 'Foreigner Physical Examination Form', 'Foreigner Physical Examination Form'), named('other', 'পুলিশ ক্লিয়ারেন্স', 'Police clearance')],
    source: 'https://www.campuschina.org/content/details3_74776.html',
    more: [{ title: T('বাংলাদেশের শেষ তারিখের খবর', 'News of the deadline for Bangladesh'), link: 'https://bdnews24.com/education/nem2wgbzkl' }], checked: CHECKED,
  },
  {
    id: 'si-sweden', name: 'SI Scholarship for Global Professionals', country: T('সুইডেন', 'Sweden'), levels: ['master'],
    money: T('মাসে ১২,০০০ ক্রোনা', 'SEK 12,000 a month'),
    pays: [TUITION, T('মাসে ১২,০০০ সুইডিশ ক্রোনা', 'SEK 12,000 a month'), T('যাতায়াতের জন্য একবার ১৫,০০০ ক্রোনা', 'One travel grant of SEK 15,000')],
    length: T('মাস্টার্সের পুরো সময়', "The whole master's"),
    opens: '2026-10-16', deadline: { day: '2027-01-15', clock: null }, months: [10, 11, 12, 1, 2],
    later: [{ day: '2027-02-24', clock: '19:59', what: T('দ্বিতীয় ধাপ: SI-এর নিজের সাইটে বৃত্তির আবেদন (৮ থেকে ২৪ ফেব্রুয়ারি)', "Step two: the scholarship form on SI's own site (8 to 24 February)") }],
    when: T('দুই ধাপ: ভর্তির আবেদন ১৫ জানুয়ারি, বৃত্তির আবেদন ২৪ ফেব্রুয়ারি ২০২৭ পর্যন্ত', 'Two steps: admission by 15 January, the scholarship by 24 February 2027'),
    rules: { master: [
      { rule: 'work', hours: 3000 },
      note('এই ৩,০০০ ঘণ্টা সর্বোচ্চ তিনটা কর্মস্থল থেকে, ফেব্রুয়ারি ২০২৭-এর আগে', 'Those 3,000 hours can come from at most three employers, before February 2027'),
      note('কাজে বা সংগঠনে নেতৃত্বের অভিজ্ঞতা দেখাতে হবে', 'You must show leadership at work or in an organisation'),
      note('SI-এর তালিকার কোর্সেই আবেদন করতে হবে', "The course must be on SI's list"),
    ] },
    steps: [
      T('universityadmissions.se-তে SI-এর তালিকার কোর্সে ভর্তির আবেদন করুন। এর ফি নিজের', "Apply at universityadmissions.se for courses on SI's list. You pay that fee yourself"),
      T('৮ থেকে ২৪ ফেব্রুয়ারি SI-এর সাইটে বৃত্তির আবেদন করুন', 'Apply for the scholarship on the SI site between 8 and 24 February'),
      T('ভর্তির ফল ১ এপ্রিল, বৃত্তির ফল ২২ এপ্রিল ২০২৭', 'Admission results on 1 April, scholarship results on 22 April 2027'),
    ],
    tips: [
      T('সিভি, কাজের প্রমাণ আর সুপারিশপত্র SI-এর নিজের ফর্মে দিতে হয়। অন্য ফর্মে দিলে বাদ', "The CV, proof of work and references must be on SI's own forms"),
      T('পরিবারের জন্য আলাদা টাকা বা বীমা নেই', 'There is no money for family and no insurance'),
    ],
    items: [named('form', 'ভর্তির ফর্ম, University Admissions', 'Admission form, University Admissions'), named('form', 'বৃত্তির ফর্ম, SI', 'Scholarship form, SI'), 'passport', 'transcript', 'certificate', 'language', named('cv', 'সিভি, SI-এর ফর্মে', "CV, on SI's form"), named('other', 'কাজের প্রমাণ, SI-এর ফর্মে', "Proof of work, on SI's form"), named('letter', "সুপারিশপত্র, SI-এর ফর্মে", "Reference, on SI's form"), named('letter', "সুপারিশপত্র, SI-এর ফর্মে", "Reference, on SI's form")],
    source: 'https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/', checked: CHECKED,
  },
  {
    id: 'stipendium', name: 'Stipendium Hungaricum 2027/28', country: T('হাঙ্গেরি', 'Hungary'), levels: ['bachelor', 'master', 'phd'],
    money: T('টিউশন ফি নেই, সাথে মাসিক ভাতা', 'No tuition, and a monthly stipend'),
    pays: [T('টিউশন ফি দিতে হয় না', 'No tuition fees'), T('মাসিক ভাতা', 'A monthly stipend'), T('হোস্টেল বা থাকার ভাতা', 'A dormitory place or a housing allowance'), T('চিকিৎসা বীমা', 'Medical insurance'), AMOUNT_UNREAD],
    length: T('কোর্সের পুরো সময়', 'The whole course'),
    // 1 February, 2 p.m. in Budapest.
    opens: '2026-12-15', deadline: { day: '2027-02-01', clock: '19:00' }, months: [11, 12, 1],
    when: T('সময় বাড়িয়ে ১ ফেব্রুয়ারি ২০২৭ করা হয়েছে', 'Extended to 1 February 2027'),
    rules: same(['bachelor', 'master', 'phd'], [
      note('বাংলাদেশের শিক্ষা মন্ত্রণালয়ের মনোনয়নও লাগে, সেখানে আলাদা আবেদন করতে হয় কি না দেখে নিন', 'You also need to be nominated by the responsible ministry in Bangladesh. Check its own notice'),
      note('ভাষার শর্ত প্রতিটা কোর্সে আলাদা', 'Each course sets its own language requirement'),
    ]),
    steps: [
      T('apply.stipendiumhungaricum.hu-তে অ্যাকাউন্ট খুলে কোর্স বাছুন', 'Make an account at apply.stipendiumhungaricum.hu and choose your courses'),
      T('ফর্ম পূরণ করে কাগজ আপলোড করুন', 'Fill in the form and upload your papers'),
      T('শিক্ষা মন্ত্রণালয়ের (shed.gov.bd) বিজ্ঞপ্তি দেখে মনোনয়নের আবেদন করুন', 'Follow the notice of the Ministry of Education (shed.gov.bd) to be nominated'),
      T('মনোনীত হলে মেডিকেল সনদ দিন', 'If you are nominated, send the medical certificate'),
    ],
    tips: [T('শেষ সপ্তাহে সাইট ধীর হয়ে যায়। আগেভাগে জমা দিন', 'Do not leave it for the last days, when everyone is on the site')],
    items: ['form', 'passport', 'transcript', 'certificate', 'essay', 'language', 'letter', 'health', 'photo'],
    source: 'https://apply.stipendiumhungaricum.hu/news/new/142-application-deadline-extended-1-february-2027-important-updates-applicants',
    more: [{ title: T('আবেদনের সাইট', 'Where to apply'), link: 'https://apply.stipendiumhungaricum.hu/' }], checked: CHECKED,
  },
  {
    id: 'turkiye', name: 'Türkiye Bursları', country: T('তুরস্ক', 'Türkiye'), levels: ['bachelor', 'master', 'phd'],
    money: T('মাসে ৬,৫০০ থেকে ১৩,০০০ লিরা', 'TRY 6,500 to 13,000 a month'),
    pays: [TUITION, T('মাসে অনার্সে ৬,৫০০, মাস্টার্সে ৯,৫০০, পিএইচডিতে ১৩,০০০ লিরা', "TRY 6,500 a month for a bachelor's, 9,500 for a master's, 13,000 for a PhD"), T('থাকার জায়গা', 'Accommodation'), T('একবারের বিমান টিকিট', 'A one-off flight ticket'), T('এক বছরের তুর্কি ভাষার কোর্স', 'A year of Turkish'), INSURANCE],
    length: T('এক বছর ভাষা, তারপর পুরো কোর্স', 'A year of language, then the whole course'),
    opens: '2027-01-10', deadline: { day: '2027-02-20', clock: null }, months: [1, 2], expected: true,
    when: T('IsDB-র সাথে যৌথ বৃত্তির আবেদন ১০ জানুয়ারি থেকে ২০ ফেব্রুয়ারি ২০২৭, একই সাইটে। মূল বৃত্তির তারিখ আলাদা করে এখনও জানানো হয়নি', 'The joint scholarship with IsDB runs from 10 January to 20 February 2027 on the same site. The main one has not announced its own dates yet'),
    rules: {
      bachelor: [{ rule: 'under', age: 21 }, { rule: 'marks', percent: 70 }, note('মেডিকেল, ডেন্টাল বা ফার্মেসি হলে ৯০% লাগে', 'Medicine, dentistry and pharmacy need 90%')],
      master: [{ rule: 'under', age: 30 }, { rule: 'marks', percent: 75 }], phd: [{ rule: 'under', age: 35 }, { rule: 'marks', percent: 75 }],
    },
    steps: [
      T('tbbs.turkiyeburslari.gov.tr-তে অ্যাকাউন্ট খুলুন। আবেদনে কোনো ফি নেই', 'Make an account at tbbs.turkiyeburslari.gov.tr. Applying is free'),
      T('বিশ্ববিদ্যালয় আর বিষয় বাছুন। বৃত্তির সাথেই ভর্তি হয়ে যায়', 'Choose universities and subjects. The scholarship places you, so there is no separate admission'),
      T('"Joint Scholarship Programs" ঘরে Yes দিলে IsDB-র যৌথ বৃত্তিতেও আবেদন হয়ে যায়', 'Choose Yes under "Joint Scholarship Programs" to be considered for the IsDB one too'),
      T('বাছাই হলে ইন্টারভিউ', 'If you are shortlisted, an interview'),
    ],
    tips: [T('ডিগ্রিটা নিয়ে কী করতে চান, লেটার অফ ইনটেন্টে নির্দিষ্ট করে লিখুন', 'Be specific in the letter of intent about what you want to do with the degree')],
    items: ['form', 'passport', 'transcript', 'certificate', named('essay', 'লেটার অফ ইনটেন্ট', 'Letter of intent'), 'letter', 'photo'],
    source: 'https://www.turkiyeburslari.gov.tr/whyturkiyescholarships',
    more: [{ title: T('IsDB যৌথ বৃত্তির তারিখ', 'Dates of the IsDB joint scholarship'), link: 'https://www.turkiyeburslari.gov.tr/announcements/ytb-islamic-development-bank-isdb-joint-scholarship-program-2027-applicaiton-period-128' },
      { title: T('শর্তের সরকারি গাইড', 'Official guide to the rules'), link: 'https://www.turkiyeburslari.gov.tr/sayfa/how-to-navigate-the-turkiye-scholarship-program-a-guide-for-students-106' }], checked: CHECKED,
  },
  {
    id: 'australia-awards', name: 'Australia Awards', country: T('অস্ট্রেলিয়া', 'Australia'), levels: ['master'],
    money: T('টিউশন, বিমান ভাড়া আর থাকা-খাওয়া', 'Tuition, flights and living costs'),
    pays: [TUITION, RETURN_FLIGHT, T('পৌঁছানোর পর একবার ভাতা', 'An allowance when you arrive'), T('থাকা-খাওয়ার খরচ', 'Living costs'), INSURANCE],
    length: T('কোর্সের পুরো সময়', 'The whole course'),
    // 30 April, 11.59 p.m. in Canberra.
    opens: '2027-02-01', deadline: { day: '2027-04-30', clock: '19:59' }, months: [2, 3, 4], expected: true,
    when: T('প্রতি বছর ১ ফেব্রুয়ারি থেকে ৩০ এপ্রিল। এবারের আবেদন ২০২৭-এর শুরুতে খুলবে বলা আছে', 'Every year from 1 February to 30 April. The site says it reopens in early 2027'),
    rules: { master: [
      { rule: 'finished' }, { rule: 'ielts', band: 6.5, lower: 6 }, note('IELTS-এ কোনো অংশে ৬.০-এর কম নয়। নারী, প্রতিবন্ধী ও প্রান্তিক জনগোষ্ঠীর জন্য মোট ৬.০ হলেও চলে', 'No IELTS part below 6.0. Women, people with a disability and marginalised groups need 6.0 overall'),
      note('পূর্ণকালীন কাজের অভিজ্ঞতা লাগে, বিষয়ের সাথে মিল রেখে। কত বছর, এবারের বিজ্ঞপ্তিতে দেখে নিন', 'You need full-time work in a related field. See this round’s notice for how many years'),
      note('পড়া শেষে অন্তত দুই বছর দেশে থাকতে হবে', 'You must return home for at least two years afterwards'),
    ] },
    steps: [
      T('১ ফেব্রুয়ারির আগেই বাংলাদেশের পাতায় বিষয়ের তালিকা আর শর্ত দেখে নিন', 'Before 1 February, read the list of fields and rules on the Bangladesh page'),
      T('OASIS নামের অনলাইন সাইটে আবেদন করুন', 'Apply online in the system called OASIS'),
      T('বাছাই হলে ইন্টারভিউ', 'If you are shortlisted, an interview'),
    ],
    tips: [T('নারী, প্রতিবন্ধী আর প্রান্তিক জনগোষ্ঠীর আবেদনকে বিশেষভাবে উৎসাহ দেওয়া হয়', 'Women, people with a disability and marginalised groups are encouraged to apply')],
    items: ['form', 'passport', 'certificate', 'transcript', 'language', 'cv', named('letter', 'সুপারিশপত্র, শিক্ষক', 'Reference, teacher'), named('letter', 'সুপারিশপত্র, কর্মস্থল', 'Reference, employer'), named('essay', 'ডেভেলপমেন্ট ইমপ্যাক্ট প্ল্যান', 'Development impact plan'), named('other', 'চাকরির প্রত্যয়নপত্র', 'Employment letter')],
    source: 'https://australiaawardssouthasiamongolia.org/scholarships/',
    more: [{ title: T('বাংলাদেশের পাতা', 'The page for Bangladesh'), link: 'https://australiaawardsbangladesh.org/' }], checked: CHECKED,
  },
  {
    id: 'gks-graduate', name: 'Global Korea Scholarship, Graduate', country: KOREA, levels: ['master', 'phd'],
    money: T('বছরে প্রায় ১.৬৬ কোটি ওন', 'About KRW 16.6 million a year'),
    pays: [T('ভর্তি আর টিউশন ফি', 'Admission and tuition fees'), T('ভাষার বছরে প্রায় ১.৪৪ কোটি, কোর্সের সময় বছরে প্রায় ১.৬৬ কোটি ওন ভাতা', 'About KRW 14.4 million in the language year, then about 16.6 million a year'), T('বিমান ভাড়া', 'Flights')],
    length: T('মাস্টার্স ৩ বছর, পিএইচডি ৪ বছর। এর মধ্যে এক বছর কোরিয়ান ভাষা', "Three years for a master's, four for a PhD, both with a year of Korean"),
    opens: null, deadline: null, months: [2],
    when: T('২০২৬ সালে আবেদন ছিল ১২ থেকে ২৫ ফেব্রুয়ারি। এবারও ফেব্রুয়ারিতে হওয়ার কথা, তারিখ এখনও আসেনি', 'In 2026 it ran from 12 to 25 February. It should be February again, but there is no date yet'),
    rules: same(['master', 'phd'], [{ rule: 'under', age: 40 }, { rule: 'gpa', of4: 2.64 }, note('ফলে না মিললে নম্বরে ৮০% বা ক্লাসের সেরা ২০%-এ থাকলেও হয়', 'If your CGPA is lower, 80% marks or a place in the top 20% of the class also counts'), note('পিএইচডির জন্য মাস্টার্স শেষ হতে হবে', "A PhD needs a finished master's")]),
    steps: [
      T('দূতাবাসের পথে গেলে সর্বোচ্চ তিনটা বিশ্ববিদ্যালয়, বিশ্ববিদ্যালয়ের পথে গেলে একটাই বাছা যায়', 'Through the embassy you may name three universities. Through a university, only that one'),
      T('কাগজে অ্যাপোস্টিল করান। এতে সময় লাগে, তাই জানুয়ারিতেই শুরু করুন', 'Get your papers apostilled. It takes time, so start in January'),
      T('ফর্ম আর কাগজ জমা দিন, তারপর বাছাই আর ইন্টারভিউ', 'Hand in the form and papers, then selection and an interview'),
    ],
    tips: [
      T('প্রভিশনাল সার্টিফিকেট নেয় না, মূল সনদ লাগবে', 'A provisional certificate is not accepted. You need the original'),
      T('২০২৬ সালে বাংলাদেশের জন্য দূতাবাসে ৭টা আর বিশ্ববিদ্যালয়ে ২০টা আসন ছিল', 'In 2026 Bangladesh had 7 places through the embassy and 20 through universities'),
      T('TOPIK বা IELTS থাকলে ভালো, না থাকলেও আবেদন করা যায়', 'TOPIK or IELTS helps, but you can apply without them'),
    ],
    items: ['form', 'passport', named('certificate', 'সনদ, অ্যাপোস্টিল করা', 'Degree certificate, apostilled'), named('transcript', 'ট্রান্সক্রিপ্ট, অ্যাপোস্টিল করা', 'Transcript, apostilled'), named('essay', 'পার্সোনাল স্টেটমেন্ট', 'Personal statement'), named('essay', 'স্টাডি প্ল্যান', 'Study plan'), 'letter', named('health', 'স্বাস্থ্যের ফর্ম, নিজে পূরণ করা', 'Medical self-assessment'), named('other', 'জন্ম সনদ আর পারিবারিক সম্পর্কের প্রমাণ', 'Birth certificate and proof of family')],
    source: 'https://overseas.mofa.go.kr/bd-en/brd/m_2124/view.do?seq=760090', checked: CHECKED,
  },
  {
    id: 'erasmus-mundus', name: 'Erasmus Mundus Joint Masters', country: T('ইউরোপের কয়েকটা দেশ', 'Several European countries'), levels: ['master'],
    money: T('মাসে €১,৪০০', '€1,400 a month'),
    pays: [T('অংশগ্রহণের সব খরচ', 'All participation costs'), T('মাসে €১,৪০০। যাতায়াত, ভিসা আর থাকা-খাওয়া এর ভেতরেই', '€1,400 a month, which has to cover travel, visa and living')],
    length: T('সর্বোচ্চ ২৪ মাস, অন্তত দুই দেশে', 'Up to 24 months, in at least two countries'),
    opens: null, deadline: null, varies: true, months: [10, 11, 12, 1],
    when: T('বেশির ভাগ কোর্সের আবেদন অক্টোবর থেকে জানুয়ারি। প্রতিটা কোর্সের তারিখ আলাদা', 'Most courses take applications from October to January. Each sets its own date'),
    rules: { master: [note('অনার্স শেষ হয়েছে, বা শেষ বর্ষে আছেন আর কোর্স শুরুর আগে পাস করবেন', "You have a bachelor's, or are in the last year and will finish before the course starts"), note('ভাষা আর বিষয়ের শর্ত প্রতিটা কোর্সে আলাদা', 'Each course sets its own language and subject rules')] },
    steps: [
      T('সরকারি ক্যাটালগে নিজের বিষয়ের কোর্স খুঁজুন', 'Find courses in your field in the official catalogue'),
      T('প্রতিটা কোর্সের নিজের সাইটে সরাসরি আবেদন করুন। ভর্তি আর বৃত্তি এক আবেদনেই', "Apply directly on each course's own site, for the place and the scholarship together"),
      T('ফল সাধারণত বসন্তে আসে', 'Results usually come in spring'),
    ],
    tips: [T('প্রতিটা কোর্সের জন্য আলাদা খাম খুলুন, কারণ তারিখ আর কাগজ আলাদা', 'Start one envelope for each course, because the dates and papers differ')],
    items: ['form', 'passport', 'certificate', 'transcript', 'language', 'cv', 'essay', 'letter', 'letter'],
    source: 'https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters', checked: CHECKED,
  },
  {
    id: 'adb-jsp', name: 'ADB-Japan Scholarship Program', country: T('জাপান ও এশিয়ার অন্য দেশ', 'Japan and other Asian countries'), levels: ['master'],
    money: T('টিউশন, বাসাভাড়াসহ মাসিক ভাতা', 'Tuition and a monthly allowance with housing'),
    pays: [TUITION, T('মাসিক ভাতা, বাসাভাড়াসহ', 'A monthly allowance, housing included'), T('বই আর পড়ার জিনিস', 'Books and materials'), T('চিকিৎসা বীমা', 'Medical insurance'), T('যাতায়াত', 'Travel')],
    length: T('কোর্সের পুরো সময়', 'The whole course'),
    opens: null, deadline: null, varies: true, months: [],
    when: T('প্রতিটা বিশ্ববিদ্যালয়ের তারিখ আলাদা। ক্লাস শুরুর অন্তত ছয় মাস আগে আবেদন করতে হয়', 'Each university has its own date. Apply at least six months before classes start'),
    rules: { master: [{ rule: 'under', age: 36 }, { rule: 'finished' }, { rule: 'workYears', years: 2 }, note('কাজটা ডিগ্রির পরে, পূর্ণকালীন হতে হবে', 'The work must be full-time and after your degree'), note('আগে থেকে ওই কোর্সে ভর্তি থাকা চলবে না', 'You must not already be enrolled'), GO_HOME] },
    steps: [
      T('ADB-র তালিকার ২৭টা প্রতিষ্ঠানের (১৭টা জাপানে) একটা বাছুন', "Choose one of the 27 institutions on ADB's list, 17 of them in Japan"),
      T('ভর্তির আবেদনে লিখুন যে ADB-JSP বৃত্তিও চান, সাথে তাদের ফর্মটা দিন', 'In your admission form, say you also want the ADB-JSP scholarship, and add their form'),
      T('ADB-তে আলাদা আবেদন লাগে না। বিশ্ববিদ্যালয়ই নাম পাঠায়', 'You do not apply to ADB. The university sends your name'),
    ],
    tips: [T('পরিবারের খরচ বা ল্যাপটপ দেয় না', 'It does not pay for family or a laptop'), T('নিজের আয়ের প্রমাণ আর মা-বাবার আয়ের প্রত্যয়নপত্র লাগে', "You need proof of your income and a certificate of your parents' income")],
    items: [named('form', 'ভর্তির ফর্ম', 'Admission form'), named('form', 'ADB-JSP ফর্ম', 'ADB-JSP form'), 'passport', 'transcript', 'certificate', 'language', 'essay', 'letter', 'letter', named('other', 'আয়কর রিটার্ন বা বেতনের প্রত্যয়নপত্র', 'Tax return or salary certificate'), named('other', 'মা-বাবার আয়ের প্রত্যয়নপত্র', "Certificate of parents' income")],
    source: 'https://www.adb.org/work-with-us/careers/japan-scholarship-program/procedures-applying',
    more: [{ title: T('প্রতিষ্ঠানের তালিকা', 'List of institutions'), link: 'https://www.adb.org/work-with-us/careers/japan-scholarship-program/institutions' }], checked: CHECKED,
  },
  {
    id: 'epos', name: 'DAAD EPOS', country: T('জার্মানি', 'Germany'), levels: ['master', 'phd'],
    money: T('মাসিক ভাতা আর বীমা', 'A monthly stipend and insurance'),
    pays: [T('মাসিক ভাতা', 'A monthly stipend'), INSURANCE, T('যাতায়াত ভাতা', 'A travel allowance'), AMOUNT_UNREAD],
    length: T('কোর্স অনুযায়ী', 'Depends on the course'),
    opens: null, deadline: null, varies: true, months: [8, 9, 10],
    when: T('প্রতিটা কোর্সের তারিখ আলাদা। অনেকগুলোর সময় শরতে', 'Each course has its own deadline, many of them in autumn'),
    rules: same(['master', 'phd'], [
      { rule: 'finished' }, { rule: 'degreeAtMost', years: 6 }, { rule: 'work', hours: 3500 },
      note('কাজটা কোর্সের বিষয়ের সাথে মিলতে হবে, ইন্টার্নশিপ ধরা হয় না। ৩৫০০ ঘণ্টা মানে মোটামুটি দুই বছর', 'The work has to match the course, and internships do not count. 3,500 hours is roughly two years'),
      note('ফল ক্লাসের উপরের এক-তৃতীয়াংশে থাকতে হবে', 'Your results should be in the top third'),
    ]),
    steps: [
      T('EPOS-এর পুস্তিকা থেকে কোর্স বাছুন', 'Choose a course from the EPOS brochure'),
      T('DAAD-এ নয়, সরাসরি কোর্সে আবেদন করুন', 'Apply to the course itself, not to DAAD'),
      T('কোর্স বাছাই করে DAAD-কে নাম দেয়, তারপর DAAD-এর পোর্টালে কাগজ দিতে হয়', 'The course proposes you to DAAD, which then asks for your papers on its portal'),
    ],
    tips: [T('একাধিক কোর্সে আবেদন করলে পছন্দের ক্রম ফর্মে লিখতে হয়', 'If you apply to more than one course, the form asks for your order of preference')],
    items: ['form', 'passport', 'transcript', 'certificate', 'essay', named('letter', 'সুপারিশপত্র, কর্মস্থল', 'Reference, employer'), named('letter', 'সুপারিশপত্র, শিক্ষক', 'Reference, teacher'), named('cv', 'Europass সিভি', 'Europass CV'), 'language'],
    source: 'https://static.daad.de/media/daad_de/pdfs_nicht_barrierefrei/in-deutschland-studieren-forschen-lehren/daad_programmbroschuere_epos_2026-27.pdf', checked: CHECKED,
  },
  {
    id: 'fulbright', name: 'Fulbright Foreign Student Program', country: T('যুক্তরাষ্ট্র', 'United States'), levels: ['master'],
    money: T('টিউশন, বিমান ভাড়া আর মাসিক ভাতা', 'Tuition, flights and a monthly stipend'),
    pays: [TUITION, RETURN_FLIGHT, T('মাসিক ভাতা', 'A monthly stipend'), T('বইয়ের টাকা', 'Books'), T('ভিসায় সাহায্য', 'Help with the visa')],
    length: T('কোর্সের পুরো সময়', 'The whole course'),
    opens: null, deadline: null, months: [4, 5, 6, 7],
    when: T('গত আবেদন ১১ জুলাই ২০২৬-এ শেষ হয়েছে। পরেরটা সাধারণত বসন্ত থেকে জুলাই', 'The last round closed on 11 July 2026. The next one is usually from spring to July'),
    rules: { master: [
      { rule: 'finished' }, { rule: 'workYears', years: 2 }, { rule: 'ielts', band: 7 }, note('IELTS-এর বদলে TOEFL iBT ৯০ হলেও চলে', 'TOEFL iBT 90 also counts'),
      note('অন্তত চার বছরের অনার্স', "A bachelor's of at least four years"), note('বিদেশে মাস্টার্স বা যুক্তরাষ্ট্রের ডিগ্রি থাকলে হবে না, বাংলাদেশের মাস্টার্স থাকলে সমস্যা নেই', "No master's from abroad and no US degree. A master's from Bangladesh is fine"),
    ] },
    steps: [T('apply.iie.org-এ অনলাইন ফর্ম পূরণ করুন', 'Fill in the form at apply.iie.org'), T('তিনজনের সুপারিশপত্র জোগাড় করুন', 'Ask three people for references'), T('বাছাই হলে ইন্টারভিউ', 'If you are shortlisted, an interview')],
    tips: [T('IELTS বা TOEFL আগেই দিয়ে রাখুন। GRE/GMAT বাধ্যতামূলক নয়', 'Take IELTS or TOEFL early. GRE and GMAT are optional')],
    items: ['form', 'passport', 'transcript', 'certificate', 'language', 'essay', 'letter', 'letter', 'letter'],
    source: 'https://bd.usembassy.gov/fulbright-foreign-student-program-announcement/',
    more: [{ title: T('দূতাবাসের ঘোষণা নিয়ে প্রথম আলো। শর্তগুলো এখান থেকে পড়া', 'Prothom Alo on the embassy notice, where these rules were read'), link: 'https://en.prothomalo.com/youth/education/ajw5f94csm' }], checked: CHECKED,
  },
  {
    id: 'chevening', name: 'Chevening', country: UK, levels: ['master'],
    money: T('টিউশন, বিমান ভাড়া আর মাসিক ভাতা', 'Tuition, flights and a monthly stipend'),
    pays: [TUITION, RETURN_FLIGHT, T('মাসিক ভাতা, লন্ডনে বেশি', 'A monthly stipend, higher in London'), T('পৌঁছানো আর ফেরার ভাতা', 'Arrival and departure allowances'), T('ভিসার খরচ, যক্ষ্মা পরীক্ষায় £৭৫ পর্যন্ত', 'The visa, and up to £75 for a TB test')],
    length: T('এক বছরের মাস্টার্স', "A one-year master's"),
    opens: null, deadline: null, months: [8, 9, 10],
    when: T('পরের পর্বের তারিখ এখনও জানা যায়নি। সাধারণত আগস্ট থেকে অক্টোবর', 'No date yet for the next round. It is usually August to October'),
    rules: { master: [{ rule: 'finished' }, { rule: 'degreeAtLeast', years: 2 }, { rule: 'work', hours: 2800 }, note('পড়া শেষে কমপক্ষে দুই বছর দেশে থাকতে হবে', 'You must return home for at least two years afterwards')] },
    steps: [T('chevening.org-এ অনলাইন ফর্ম। তিনটা কোর্স বাছতে হয়', 'The form is on chevening.org. You name three courses'), T('কোর্সগুলোতে নিজে আলাদা করে ভর্তির আবেদন করুন', 'Apply to those courses yourself, separately'), T('বাছাই হলে দূতাবাসে ইন্টারভিউ', 'If you are shortlisted, an interview at the embassy')],
    tips: [T('বয়সের কোনো ঊর্ধ্বসীমা নেই', 'There is no upper age limit'), T('নেতৃত্ব আর যোগাযোগ তৈরির সত্যিকারের উদাহরণ দিন, গুণের তালিকা নয়', 'Give real examples of leading and building networks, not a list of qualities')],
    items: ['form', 'passport', 'transcript', 'certificate', 'essay', 'letter', 'letter'],
    source: 'https://www.chevening.org/resource-hub/guidance/eligibility/',
    more: [{ title: T('কী কী খরচ দেয়', 'What it covers'), link: 'https://www.chevening.org/faqs/what-does-a-chevening-scholarship-cover/' }], checked: CHECKED,
  },
  {
    id: 'commonwealth-master', name: "Commonwealth Master's Scholarship", country: UK, levels: ['master'], money: MONTHLY_UK,
    pays: [TUITION, RETURN_FLIGHT, MONTHLY_UK, T('পড়ার কাজে যাতায়াতের টাকা', 'A study travel grant'), T('সন্তান সাথে থাকলে ভাতা', 'An allowance for children who come with you')],
    length: T('এক বছরের মাস্টার্স', "A one-year master's"),
    opens: null, deadline: null, months: [9, 10],
    when: T('২০২৭-২৮ সালের আবেদন ২০ অক্টোবর ২০২৬-এ শেষ। পরেরটা সাধারণত সেপ্টেম্বর-অক্টোবর', 'The 2027-28 round closed on 20 October 2026. The next one is usually September to October'),
    rules: { master: [BY_START, TWO_ONE, CANNOT_PAY, GO_HOME] },
    steps: [
      T('মনোনয়নকারী সংস্থায় আবেদন করুন: সরকারি সংস্থা, বা তালিকার কোনো এনজিও। এদের তারিখ আগে হতে পারে', 'Apply to a nominator: the national agency or an NGO on the list. Its date may be earlier'),
      T('একই সাথে CSC-র সাইটেও আবেদন করুন। দুটোই লাগে', 'Apply on the CSC site as well. You need both'),
      T('তিনটা বিশ্ববিদ্যালয় আর কোর্স পছন্দের ক্রমে লিখুন', 'Name three universities and courses in order'),
      T('ফল জুলাইয়ের মধ্যে', 'Results by July'),
    ],
    tips: [NO_IELTS, T('বয়সের সীমা নেই', 'There is no age limit'), T('একটা ট্রান্সক্রিপ্টের একটা পাতা বাদ গেলেও আবেদন বাতিল', 'One missing page of a transcript makes the application invalid')],
    items: CSC_PAPERS, source: 'https://cscuk.fcdo.gov.uk/scholarships/commonwealth-masters-scholarship/', checked: CHECKED,
  },
  {
    id: 'commonwealth-shared', name: 'Commonwealth Shared Scholarship', country: UK, levels: ['master'], money: MONTHLY_UK,
    pays: [TUITION, RETURN_FLIGHT, MONTHLY_UK, T('থিসিস আর যাতায়াতের টাকা', 'Thesis and study travel grants'), T('যক্ষ্মা পরীক্ষার খরচ', 'The TB test')],
    length: T('এক বছরের মাস্টার্স', "A one-year master's"),
    opens: null, deadline: null, months: [11, 12],
    when: T('২০২৭-২৮ সালের আবেদন ১০ ডিসেম্বর ২০২৬-এ শেষ। পরেরটা সাধারণত নভেম্বর-ডিসেম্বর', 'The 2027-28 round closed on 10 December 2026. The next one is usually November to December'),
    rules: { master: [BY_START, TWO_ONE, note('উচ্চ আয়ের কোনো দেশে এক শিক্ষাবর্ষের বেশি পড়েননি বা কাজ করেননি', 'You have not studied or worked for more than one academic year in a high-income country'), CANNOT_PAY, GO_HOME] },
    steps: [T('CSC-র তালিকার কোর্স বাছুন, একাধিক হতে পারে', 'Choose courses on the CSC list. More than one is allowed'), T('বিশ্ববিদ্যালয়ে আলাদা করে ভর্তির আবেদন করুন', 'Apply to the university separately for a place'), T('CSC-র সাইটে বৃত্তির আবেদন করুন। মনোনয়নকারী লাগে না', 'Apply for the scholarship on the CSC site. You do not need a nominator')],
    tips: [NO_IELTS, T('বয়সের সীমা নেই', 'There is no age limit')],
    items: CSC_PAPERS, source: 'https://cscuk.fcdo.gov.uk/scholarships/commonwealth-shared-scholarships-applications/', checked: CHECKED,
  },
  {
    id: 'commonwealth-phd', name: 'Commonwealth PhD Scholarship', country: UK, levels: ['phd'], money: MONTHLY_UK,
    pays: [TUITION, RETURN_FLIGHT, MONTHLY_UK, T('স্বামী বা স্ত্রী সাথে থাকলে মাসে £৩১৩', '£313 a month for a husband or wife who comes with you'), T('মাঝপথে একবার দেশে আসার ভাড়া, শর্তসাপেক্ষে', 'One trip home midway, with conditions'), T('মাঠের কাজের জন্য যাতায়াত, অনুমোদন পেলে', 'Fieldwork travel, if approved')],
    length: T('৩৬ মাস', '36 months'),
    opens: null, deadline: null, months: [9, 10],
    when: T('২০২৭-২৮ সালের আবেদন ২০ অক্টোবর ২০২৬-এ শেষ। পরেরটা সাধারণত সেপ্টেম্বর-অক্টোবর', 'The 2027-28 round closed on 20 October 2026. The next one is usually September to October'),
    rules: { phd: [TWO_ONE, note('যুক্তরাজ্যের একজন সুপারভাইজারের সই করা সম্মতিপত্র লাগে', 'You need a signed statement from a supervisor in the UK'), note('যে শরতে আবেদন করছেন, তার আগে থেকে পিএইচডিতে ভর্তি থাকা চলবে না', 'You must not have been registered for a PhD before the autumn in which you apply'), CANNOT_PAY, GO_HOME] },
    steps: [
      T('গ্রীষ্মেই সুপারভাইজার খুঁজে লিখুন', 'Find and write to supervisors in the summer'),
      T('মনোনয়নকারী সংস্থা আর CSC, দুই জায়গায় আবেদন করুন', 'Apply to a nominator and to the CSC'),
      T('তিনটা বিশ্ববিদ্যালয় আর সুপারভাইজার ক্রমে লিখুন', 'Name three universities and supervisors in order'),
      T('বিশ্ববিদ্যালয়েও আগে থেকে ভর্তির আবেদন করে রাখুন', 'Apply to the universities for a place in advance'),
    ],
    tips: [T('চার বছরের পিএইচডিতে এই বৃত্তি দেয় না', 'It does not fund four-year PhDs'), NO_IELTS, T('সুপারভাইজারকে জিজ্ঞেস করুন ৩৬ মাসে শেষ করা যাবে কি না। চিঠিতে এটা লিখতে হয়', 'Ask the supervisor to confirm that it can be finished in 36 months. The statement has to say so')],
    items: [...CSC_PAPERS, named('letter', 'সুপারভাইজারের সম্মতিপত্র', 'Statement from a supervisor'), named('essay', 'গবেষণা পরিকল্পনা', 'Research plan')],
    source: 'https://cscuk.fcdo.gov.uk/scholarships/commonwealth-phd-scholarships-for-least-developed-countries-and-vulnerable-states/', checked: CHECKED,
  },
  {
    id: 'mext-research', name: 'MEXT Research Students', country: JAPAN, levels: ['master', 'phd'],
    money: T('মাসে ¥১,৪৩,০০০ থেকে ¥১,৪৫,০০০', '¥143,000 to ¥145,000 a month'),
    pays: [T('টিউশন ফি মাফ', 'No tuition fees'), T('মাসে ¥১,৪৩,০০০ থেকে ¥১,৪৫,০০০', '¥143,000 to ¥145,000 a month'), RETURN_FLIGHT, T('লাগলে ৬ মাস জাপানি ভাষা', 'Six months of Japanese if you need it')],
    length: T('প্রায় দুই বছর বা বেশি, কোর্স অনুযায়ী', 'About two years or more, by course'),
    opens: null, deadline: null, months: [4, 5],
    when: T('দূতাবাসের ২০২৭ সালের আবেদন শেষ। পরেরটা সাধারণত এপ্রিল-মে, জন্মতারিখের শর্ত তখন বদলাবে', 'The 2027 embassy round is closed. The next is usually April to May, with a new birth date rule'),
    rules: same(['master', 'phd'], [{ rule: 'bornFrom', day: '1992-04-02' }, { rule: 'finished' }, note('আগের পড়ার বিষয় বা কাছাকাছি বিষয়েই আবেদন করতে হয়', 'You apply in the field you studied, or one close to it')]),
    steps: [
      T('আবেদন জমা দিতে হয় শিক্ষা মন্ত্রণালয়ে (shed.gov.bd), দূতাবাসে নয়', 'Hand your papers to the Ministry of Education (shed.gov.bd), not the embassy'),
      T('কাগজ বাছাইয়ের পর জাপানি আর ইংরেজি পরীক্ষা', 'After the papers are checked, an exam in Japanese and English'),
      T('প্রথম বাছাইয়ে টিকলে জাপানের প্রফেসরদের লিখে সম্মতিপত্র নিন', 'After the first selection, write to professors in Japan for a letter of acceptance'),
      T('দ্বিতীয় বাছাইয়ের পর চূড়ান্ত ফল', 'A second selection, then the final result'),
    ],
    tips: [T('পুরনো প্রশ্নপত্র সরকারি সাইটে আছে', 'Past exam papers are on the official site'), T('বিশ্ববিদ্যালয়ের সুপারিশেও এই বৃত্তি হয়। তার আবেদন সরাসরি বিশ্ববিদ্যালয়ে, তারিখ আলাদা', 'Universities can also recommend you. You apply to them directly, on other dates')],
    items: ['form', 'passport', 'transcript', 'certificate', named('essay', 'গবেষণা পরিকল্পনা', 'Research plan'), 'letter', 'health', 'photo'],
    source: 'https://www.bd.emb-japan.go.jp/itpr_ja/00_000706.html',
    more: [{ title: T('ভাতা আর নিয়ম', 'Stipend and rules'), link: 'https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/' }, { title: T('পুরনো প্রশ্নপত্র', 'Past exam papers'), link: 'https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/examination.html' }], checked: CHECKED,
  },
  {
    id: 'mext-undergraduate', name: 'MEXT Undergraduate', country: JAPAN, levels: ['bachelor'],
    money: T('মাসে ¥১,১৭,০০০', '¥117,000 a month'),
    pays: [T('টিউশন ফি মাফ', 'No tuition fees'), T('মাসে ¥১,১৭,০০০', '¥117,000 a month'), RETURN_FLIGHT, T('প্রথম বছর জাপানি ভাষা', 'A first year of Japanese')],
    length: T('৫ বছর, ভাষার বছরসহ। মেডিকেল, ডেন্টাল আর ফার্মেসিতে ৭ বছর', 'Five years with the language year. Seven for medicine, dentistry and pharmacy'),
    opens: null, deadline: null, months: [4, 5],
    when: T('দূতাবাসের ২০২৭ সালের আবেদন শেষ। পরেরটা সাধারণত এপ্রিল-মে, জন্মতারিখের শর্ত তখন বদলাবে', 'The 2027 embassy round is closed. The next is usually April to May, with a new birth date rule'),
    rules: { bachelor: [{ rule: 'bornFrom', day: '2002-04-02' }, { rule: 'finished' }, note('লিখিত পরীক্ষা: জাপানি, ইংরেজি, গণিত। বিজ্ঞানের বিষয় হলে সাথে বিজ্ঞানের দুটো', 'A written exam in Japanese, English and maths, plus two sciences for a science course')] },
    steps: [T('আবেদন জমা দিতে হয় শিক্ষা মন্ত্রণালয়ে (shed.gov.bd)', 'Hand your papers to the Ministry of Education (shed.gov.bd)'), T('কাগজ বাছাইয়ের পর লিখিত পরীক্ষা', 'After the papers are checked, the written exam'), T('বিশ্ববিদ্যালয় ঠিক করে দেয় জাপান সরকার', 'The Japanese government chooses your university')],
    tips: [T('পরীক্ষাই আসল। পুরনো প্রশ্নপত্র সরকারি সাইটে আছে', 'The exam decides. Past papers are on the official site')],
    items: ['form', 'passport', 'transcript', 'certificate', 'letter', 'health', 'photo'],
    source: 'https://www.studyinjapan.go.jp/en/_mt/2026/04/2027_Guidelines_Undergraduate_E.pdf',
    more: [{ title: T('ভাতা আর নিয়ম', 'Stipend and rules'), link: 'https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/' }, { title: T('পুরনো প্রশ্নপত্র', 'Past exam papers'), link: 'https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/examination.html' }], checked: CHECKED,
  },
  {
    id: 'gks-undergraduate', name: 'Global Korea Scholarship, Undergraduate', country: KOREA, levels: ['bachelor'],
    money: T('টিউশন আর মাসিক ভাতা', 'Tuition and a monthly allowance'),
    pays: [TUITION, T('মাসিক ভাতা', 'A monthly allowance'), T('বিমান ভাড়া', 'Flights'), T('এক বছরের কোরিয়ান ভাষার কোর্স', 'A year of Korean'), AMOUNT_UNREAD],
    length: T('৫ থেকে ৭ বছর, ভাষার বছরসহ', 'Five to seven years with the language year'),
    opens: null, deadline: null, months: [9],
    when: T('২০২৭ সালের আবেদন ৩০ সেপ্টেম্বর ২০২৬-এ শেষ। পরেরটা সাধারণত সেপ্টেম্বরে', 'The 2027 round closed on 30 September 2026. The next one is usually in September'),
    rules: { bachelor: [{ rule: 'finished' }, note('বয়স সাধারণত ২৫-এর কম লাগে, সঠিক তারিখ বিজ্ঞপ্তিতে দেখে নিন', 'You usually need to be under 25. See the notice for the exact date'), note('ভালো ফল লাগে: সাধারণত ৮০% নম্বর বা ক্লাসের সেরা ২০%', 'You need good marks: usually 80%, or the top 20% of the class')] },
    steps: [T('studyinkorea.go.kr-এ অনলাইন আবেদন', 'Apply online at studyinkorea.go.kr'), T('অক্টোবরের শুরুতে ইংরেজিতে ইন্টারভিউ', 'An interview in English in early October'), T('প্রথম ধাপে টিকলে তবেই অ্যাপোস্টিল লাগে', 'You need the apostille only after you pass the first round')],
    tips: [T('২০২৭ সালের জন্য বাংলাদেশে দূতাবাসের আসন ছিল ৩টা', 'For 2027 the embassy had 3 places for Bangladesh')],
    items: ['form', 'passport', named('certificate', 'এইচএসসি সনদ', 'HSC certificate'), named('transcript', 'এইচএসসি নম্বরপত্র', 'HSC mark sheet'), named('essay', 'পার্সোনাল স্টেটমেন্ট', 'Personal statement'), 'letter', 'health'],
    source: 'https://www.mofa.go.kr/bd-en/brd/m_2124/view.do?seq=760106', checked: CHECKED,
  },
];

export type Status = 'open' | 'soon' | 'varies' | 'closed';
/**
 * Where a scholarship stands on a day. With dates it follows the dates. Without them it goes by the usual months:
 * "soon" when one of them is this month or within the next two.
 */
export function statusOf(c: Listed, today: Day): Status {
  const month = Number(today.slice(5, 7));
  const near = [0, 1, 2].some((n) => c.months.includes(((month - 1 + n) % 12) + 1));
  if (c.deadline && c.deadline.day >= today) return c.opens && c.opens > today ? 'soon' : 'open';
  if (c.varies) return 'varies';
  // A round that closed this week is not about to open again, even if its usual month has not ended.
  if (c.deadline && c.deadline.day >= addDays(today, -120)) return 'closed';
  return near ? 'soon' : 'closed';
}
/** The hour to work towards. When the page names no hour, noon is safe. */
export const clockOf = (w: When): string => w.clock ?? '12:00';
export const byId = (id: string | null): Listed | undefined => CATALOGUE.find((c) => c.id === id);
