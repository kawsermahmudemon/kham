/** Which ways abroad fit one person, what to do in which order, and how to know a fraud. */
import type { Text } from './catalogue.js';
import type { Profile, Verdict } from './check.js';
import { yearsBetween } from './check.js';
import type { Day } from './dates.js';
import type { Route } from './routes.js';

const T = (bn: string, en: string): Text => ({ bn, en });

export type Answers = Pick<Profile, 'sex' | 'school' | 'money' | 'talk' | 'born'>;
export type Reason = 'sex' | 'age' | 'school' | 'money' | 'talk';
export interface Match { verdict: Verdict; no: Reason[]; unknown: Reason[] }
/** Says no only for what the source states. What the source or the person leaves open is "not known". */
export function match(r: Route, a: Answers, today: Day): Match {
  const no: Reason[] = [];
  const unknown: Reason[] = [];
  const put = (why: Reason, ok: boolean | null) => { if (ok === false) no.push(why); else if (ok === null) unknown.push(why); };
  if (r.sex !== 'any') put('sex', a.sex && a.sex === r.sex ? true : a.sex ? false : null);
  if (r.ages) put('age', a.born ? yearsBetween(a.born, today) >= r.ages[0] && (r.ages[1] === null || yearsBetween(a.born, today) <= r.ages[1]) : null);
  if (r.school !== 0) put('school', r.school === null || a.school === null ? null : a.school >= r.school);
  put('money', r.cost.most === 0 ? true : a.money === null || r.cost.least === null ? null : a.money >= r.cost.least);
  if (r.talk !== 'none') put('talk', a.talk === null ? null : a.talk !== 'none');
  return { verdict: no.length ? 'no' : unknown.length ? 'unknown' : 'yes', no, unknown };
}
/** The best answers first, and among them the cheapest. */
const RANK: Record<Verdict, number> = { yes: 0, unknown: 1, no: 2 };
export const ranked = (list: Route[], a: Answers, today: Day) => list.map((r) => ({ r, m: match(r, a, today) }))
  .sort((x, y) => RANK[x.m.verdict] - RANK[y.m.verdict] || (x.r.cost.least ?? 150_000) - (y.r.cost.least ?? 150_000));

/** Points for Germany's Opportunity Card, as the German government lists them. Six are needed. */
export interface PointAnswers { partly: boolean; shortage: boolean; years: 0 | 2 | 5; german: 'none' | 'a1' | 'a2' | 'b1' | 'b2'; english: 'less' | 'b2' | 'c1'; age: 'under35' | 'to40' | 'over'; stayed: boolean; partner: boolean }
export function points(p: PointAnswers): { points: number; language: boolean; enough: boolean } {
  const n = (p.partly ? 4 : 0) + (p.shortage ? 1 : 0) + ({ 0: 0, 2: 2, 5: 3 } as const)[p.years] + ({ none: 0, a1: 0, a2: 1, b1: 2, b2: 3 } as const)[p.german]
    + (p.english === 'c1' ? 1 : 0) + ({ under35: 2, to40: 1, over: 0 } as const)[p.age] + (p.stayed ? 1 : 0) + (p.partner ? 1 : 0);
  const language = p.german !== 'none' || p.english !== 'less';
  return { points: n, language, enough: n >= 6 && language };
}

/** From the first thought to the plane. */
export const GOING: { title: Text; text: Text; cost: Text | null; link?: { title: Text; href: string } }[] = [
  { title: T('পথ বাছুন', 'Choose the way'), text: T('আগে সরকারি পথ দেখুন: বোয়েসেলের জর্ডান, মালয়েশিয়া, কোরিয়া। খরচ কম, টাকা মার যাওয়ার ভয়ও কম।', 'Look at the government ways first: Jordan, Malaysia and Korea through BOESL. They cost less and your money is safer.'), cost: null },
  { title: T('পাসপোর্ট', 'Passport'), text: T('নামের বানান, জন্মতারিখ এনআইডির সাথে হুবহু মেলান। পাসপোর্ট কখনো দালালের কাছে জমা রাখবেন না।', 'Match the spelling of your name and the birth date with your NID. Never leave your passport with an agent.'), cost: null, link: { title: T('ই-পাসপোর্ট', 'E-passport'), href: 'https://www.epassport.gov.bd/' } },
  { title: T('কাজ শিখুন', 'Learn the work'), text: T('কাছের সরকারি কারিগরি প্রশিক্ষণ কেন্দ্রে (টিটিসি) যান। সনদ থাকলে বেতন বাড়ে, কম খরচের পথও খোলে। ভাষাও শেখায়।', 'Go to the nearest government technical training centre (TTC). A certificate brings better pay and opens the cheaper ways. They teach languages too.'), cost: null, link: { title: T('বিএমইটি', 'BMET'), href: 'https://bmet.gov.bd' } },
  { title: T('বিএমইটিতে নিবন্ধন', 'Register with BMET'), text: T('OEP-তে অ্যাকাউন্ট খুলে নিবন্ধন করুন, তারপর জেলা কর্মসংস্থান অফিসে আঙুলের ছাপ দিন।', 'Open an account on OEP and register, then give your fingerprints at the district employment office.'), cost: T('আঙুলের ছাপ প্রায় ২০০ টাকা', 'Fingerprints, about 200 taka'), link: { title: T('OEP নিবন্ধন', 'OEP registration'), href: 'https://employee.oep.gov.bd/employee/registration' } },
  { title: T('চুক্তি পড়ুন', 'Read the contract'), text: T('কোম্পানির নাম, কাজ, বেতন, ঘণ্টা, ছুটি, থাকা, খাওয়া, মেয়াদ আর ফেরার টিকিট আছে কি না দেখুন। না বুঝলে পড়তে পারে এমন কাউকে দিয়ে পড়িয়ে নিন। এক কপি বাড়িতে রাখুন।', 'Look for the company, the work, pay, hours, leave, housing, food, length and the ticket home. If you cannot read it, ask someone who can. Leave a copy at home.'), cost: null },
  { title: T('মেডিকেল', 'Medical test'), text: T('দূতাবাস বা এজেন্সি যে সেন্টারের নাম দেয়, সেটা অনুমোদিত কি না দেখে করান। নির্বাচিত হওয়ার আগে করাবেন না।', 'Use an approved centre, and only after you have been chosen.'), cost: null },
  { title: T('ভিসা নিজে যাচাই করুন', 'Check the visa yourself'), text: T('সৌদি আরব, কাতার, বাহরাইন, সিঙ্গাপুর আর আমিরাতের ভিসা বিএমইটি বিনা টাকায় দেখে দেয়।', 'BMET checks visas for Saudi Arabia, Qatar, Bahrain, Singapore and the UAE for free.'), cost: T('বিনা টাকায়', 'Free') },
  { title: T('ঋণ লাগলে ব্যাংক', 'A bank, if you need a loan'), text: T('প্রবাসী কল্যাণ ব্যাংক জামানত ছাড়া ৩ লাখ টাকা পর্যন্ত দেয়: ৩ বছর, বছরে ৯% সরল সুদ, ৭ কর্মদিবসে। ভিসা, বিএমইটি কার্ড আর ২ জন জামিনদার লাগে। মহাজনের সুদে কখনো যাবেন না। ফোন ১৬২৩৮।', 'Probashi Kallyan Bank lends up to 300,000 taka without security: 3 years, 9% simple interest a year, within 7 working days. You need the visa, the BMET card and 2 guarantors. Never go on a moneylender’s interest. Phone 16238.'), cost: T('ফি ১% আর ভ্যাট, লাখে ৯০০ টাকা ঝুঁকি তহবিল', 'Fees of 1% and VAT, and 900 taka a lakh for the risk fund'), link: { title: T('অভিবাসন ঋণ', 'Migration loan'), href: 'https://pkb.gov.bd/pages/static-pages/6922dca4933eb65569e11660' } },
  { title: T('প্রাক-বহির্গমন প্রশিক্ষণ', 'Orientation before you leave'), text: T('৩ দিনের সরকারি ক্লাস। দেশের আইন, অধিকার আর টাকা পাঠানো শেখায়। সনদ ছাড়া স্মার্ট কার্ড হয় না।', 'A government class on the law, your rights and sending money. There is no smart card without its certificate.'), cost: T('২০০ থেকে ৩০৫ টাকা', '200 to 305 taka') },
  { title: T('স্মার্ট কার্ড আর বীমা', 'Smart card and insurance'), text: T('এই কার্ড ছাড়া বিমানবন্দর পার হওয়া যায় না, আর গেলেও সরকার সাহায্য করতে পারে না। বীমা ৫ বছরের: মৃত্যু বা পঙ্গু হলে ১০ লাখ, ৬ মাসের মধ্যে চাকরি গেলে ৫০ হাজার টাকা।', 'You cannot pass the airport without this card, and the government cannot help you without it. The insurance covers 5 years: 10 lakh for death or disability, 50,000 if you lose the job within 6 months.'), cost: T('সরকারি তালিকায় মোট ৫,৪৫০ টাকা। অক্টোবর ২০২৬ থেকে ৭,৪৫০ হয়েছে বলে শোনা গেছে, দেওয়ার আগে জেনে নিন', 'The official list says 5,450 taka. It is reported as 7,450 since October 2026, so ask before you pay'), link: { title: T('কল্যাণ বোর্ডের বীমা', 'Welfare Board insurance'), href: 'https://wewb.gov.bd/pages/static-pages/6922dbcb933eb65569e0c955' } },
  { title: T('যাওয়ার দিন', 'The day you leave'), text: T('পাসপোর্ট, ভিসা, চুক্তি, স্মার্ট কার্ড আর টিকিটের ছবি তুলে বাড়িতে পাঠিয়ে রাখুন। দূতাবাসের নম্বর ফোনে আর কাগজে লিখে নিন।', 'Photograph your passport, visa, contract, smart card and ticket and send them home. Write the embassy number in your phone and on paper.'), cost: null },
  { title: T('পৌঁছে', 'When you arrive'), text: T('টাকা পাঠান ব্যাংকে বা বৈধ অ্যাপে। বেতন না পেলে, মারধর হলে বা পাসপোর্ট আটকে রাখলে দূতাবাসে বা ১৬১৩৫-এ ফোন করুন।', 'Send money by a bank or a legal app. If you are not paid, are beaten or your passport is kept, call the embassy or 16135.'), cost: null },
];

/** Each is a question with one dangerous answer. */
export const SIGNS: { ask: Text; why: Text; danger: 'yes' | 'no' }[] = [
  { ask: T('এজেন্সির লাইসেন্স নম্বর (RL) সরকারি তালিকায় "Active" দেখাচ্ছে?', "Is the agency's licence number (RL) shown as Active on the government's list?"), why: T('লাইসেন্স ছাড়া কেউ বিদেশে লোক পাঠাতে পারে না। অনেক লাইসেন্স বাতিল বা মেয়াদ শেষ', 'Nobody may send people abroad without a licence, and many are cancelled or out of date'), danger: 'no' },
  { ask: T('টাকা নগদে বা কারও নিজের বিকাশে চাইছে?', 'Do they want cash, or money on someone’s own bKash?'), why: T('টাকা শুধু এজেন্সির নামে ব্যাংক হিসাবে দেবেন। রসিদ না থাকলে পরে কিছুই প্রমাণ করা যাবে না', "Pay only into a bank account in the agency's name. Without a receipt you can prove nothing later"), danger: 'yes' },
  { ask: T('পাসপোর্ট জমা রাখতে বলছে?', 'Do they want to keep your passport?'), why: T('পাসপোর্ট আটকে রেখে বেশি টাকা আদায় করা হয়। ফটোকপি দিন, মূলটা না', 'It is held back to squeeze out more money. Give a copy, not the passport'), danger: 'yes' },
  { ask: T('বলছে "বোয়েসেলে আমার লোক আছে" বা "লটারিতে নাম তুলে দেব"?', 'Do they say they know someone at BOESL or can put your name in the lottery?'), why: T('বোয়েসেলের কোনো দালাল নেই, নগদও নেয় না', 'BOESL has no agents and takes no cash'), danger: 'yes' },
  { ask: T('ভ্রমণ ভিসায় পাঠিয়ে পরে কাগজ করে দেওয়ার কথা বলছে?', 'Will they send you on a tourist visa and arrange papers later?'), why: T('এতে আপনি অবৈধ হয়ে যাবেন। জেল, জরিমানা আর ফেরত আসা ছাড়া কিছু থাকে না', 'It makes you illegal. What follows is jail, a fine and the way home'), danger: 'yes' },
  { ask: T('চুক্তির কাগজ যাওয়ার আগেই হাতে পেয়েছেন?', 'Do you have the contract in your hands before you go?'), why: T('"ওখানে গিয়ে সই করবেন" মানে বেতন আর কাজ দুটোই বদলে যেতে পারে', '"You will sign it there" means both the pay and the work can change'), danger: 'no' },
  { ask: T('বেতন অবিশ্বাস্য রকম বেশি, বা "আজই টাকা না দিলে সুযোগ শেষ" বলছে?', 'Is the pay unbelievably high, or must you pay today or lose it?'), why: T('তাড়া দেওয়াটাই প্রতারণার কৌশল। সত্যিকারের চাকরি এক দিন ভাবার সময় দেয়', 'The hurry is the trick. A real job leaves you a day to think'), danger: 'yes' },
];
export const danger = (answers: Record<number, 'yes' | 'no'>) => SIGNS.filter((s, i) => answers[i] === s.danger).length;

export const PHONES: { who: Text; number: string; dial: string; when: Text }[] = [
  { who: T('প্রবাসবন্ধু কল সেন্টার', 'Probashbondhu call centre'), number: '16135', dial: '16135', when: T('বিদেশ যাওয়া নিয়ে যেকোনো প্রশ্ন বা বিপদ', 'Any question or trouble about going abroad') },
  { who: T('প্রবাসবন্ধু, বিদেশ থেকে', 'Probashbondhu, from abroad'), number: '+880 9610 102030', dial: '+8809610102030', when: T('বিদেশে বেতন, মারধর, পাসপোর্ট আটকে রাখা', 'Unpaid wages, violence or a kept passport abroad') },
  { who: T('প্রবাসী কল্যাণ ব্যাংক', 'Probashi Kallyan Bank'), number: '16238', dial: '16238', when: T('ঋণ নিয়ে সমস্যা', 'Trouble with a loan') },
  { who: T('OEP হটলাইন', 'OEP hotline'), number: '09614 445271', dial: '09614445271', when: T('নিবন্ধন আর স্মার্ট কার্ড', 'Registration and the smart card') },
  { who: T('জরুরি সেবা', 'Emergency'), number: '999', dial: '999', when: T('কেউ আটকে রাখলে বা ভয় দেখালে', 'If someone holds or threatens you') },
];
export const COMPLAIN = 'https://probashi.gov.bd/pages/static-pages/694032b335ce18e1c0560d10';
export const REGISTER = 'https://raims.oep.gov.bd/agencies';
/** The government's limits of 2017 for a male worker, in taka. */
export const LIMITS: { country: Text; taka: number }[] = [
  [T('সৌদি আরব', 'Saudi Arabia'), 165_000], [T('মালয়েশিয়া', 'Malaysia'), 78_990], [T('সংযুক্ত আরব আমিরাত', 'UAE'), 107_780], [T('কাতার', 'Qatar'), 100_780], [T('কুয়েত', 'Kuwait'), 106_780], [T('ওমান', 'Oman'), 100_780], [T('বাহরাইন', 'Bahrain'), 97_780],
  [T('ইরাক', 'Iraq'), 129_540], [T('লেবানন', 'Lebanon'), 117_780], [T('জর্ডান', 'Jordan'), 102_780], [T('মালদ্বীপ', 'Maldives'), 115_780], [T('ব্রুনাই', 'Brunei'), 120_780], [T('জাপান', 'Japan'), 148_500],
].map(([country, taka]) => ({ country: country as Text, taka: taka as number }));
export const LIMITS_SOURCE = 'https://www.tbsnews.net/bangladesh/migration/migration-costs-workers-still-high-despite-govt-assurances-1021351';
