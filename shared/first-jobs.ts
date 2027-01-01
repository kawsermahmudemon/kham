/** The notices on BOESL's site on 1 January 2027, read there one by one. A new database starts with them; after that the editors take over. */
import type { JobData } from './jobs.js';

const PAGE = 'https://boesl.gov.bd/pages/reports/6922df90dbfbab28ce06ff13';
const PHONES = '02-48319125, 02-48317515, 02-58311838, 16135';
const KOREA_TTC = { bn: 'বাংলাদেশ-কোরিয়া কারিগরি প্রশিক্ষণ কেন্দ্র, দারুস সালাম রোড, মিরপুর, ঢাকা', en: 'Bangladesh-Korea Technical Training Centre, Darus Salam Road, Mirpur, Dhaka' };
const WOMEN_TTC = { bn: 'মহিলা কারিগরি প্রশিক্ষণ কেন্দ্র, দারুস সালাম রোড, মিরপুর, ঢাকা', en: "Women's Technical Training Centre, Darus Salam Road, Mirpur, Dhaka" };
const GIVES = {
  bn: 'থাকা ও খাওয়া\nপ্রাথমিক চিকিৎসা ও যাতায়াত\nযাওয়ার বিমান ভাড়া, আর ৩ বছর শেষে ফেরার ভাড়া\nবোয়েসেলের সার্ভিস চার্জ, স্মার্টকার্ড ও কল্যাণ ফি',
  en: "Housing and food\nBasic medical care and transport\nThe flight there, and the flight home after 3 years\nBOESL's service charge, the smart card and the welfare fee",
};
const BRING = {
  bn: '৪ কপি রঙিন পাসপোর্ট সাইজ ছবি, সাদা পটভূমি\nমূল পাসপোর্ট, পুরনো থাকলে সেটাও, আর ছবির পাতার ফটোকপি\nএখনকার চাকরির পরিচয়পত্র বা হাজিরা কার্ড\nকাজের বা প্রশিক্ষণের সনদ, থাকলে\nভোটার আইডির কপি',
  en: '4 colour passport photos on a white background\nYour passport, any old one too, and copies of the photo page\nThe identity or attendance card of your present job\nWork or training certificates, if you have them\nA copy of your voter ID',
};
const NEEDS = { bn: 'সেলাই মেশিন চালানোর বাস্তব অভিজ্ঞতা\nদিনে ৮ ঘণ্টা, সপ্তাহে ৬ দিন\n৩ বছরের চুক্তি, নবায়ন করা যায়\nদেশে বা জর্ডানে কোনো মামলা থাকা যাবে না', en: 'Real experience on a sewing machine\n8 hours a day, 6 days a week\nA 3-year contract that can be renewed\nNo court case in Bangladesh or Jordan' };
const base = {
  title: { bn: 'সেলাই মেশিন অপারেটর (নারী)', en: 'Sewing machine operator (women)' }, country: { bn: 'জর্ডান', en: 'Jordan' }, route: 'jordan', sex: 'f' as const, ageFrom: 20, ageTo: 35,
  payNote: { bn: 'মূল বেতন, ওভারটাইম আলাদা', en: 'Basic pay, overtime is extra' }, needs: NEEDS, gives: GIVES, bring: BRING, weekly: null, clock: '08:00', deadline: null, phone: PHONES,
  origin: 'government' as const, licence: '', source: PAGE, checked: '2027-01-01',
};
const SMALL = { bn: 'মেডিকেল ১,০০০, প্রশিক্ষণ ৩০৫ আর আঙুলের ছাপ ২০০ টাকা। কিছু কোম্পানি যাওয়ার আগে ফেরত দেয়', en: 'Medical 1,000, orientation 305 and fingerprints 200 taka. Some companies give it back before you leave' };

export const FIRST_JOBS: JobData[] = [
  { ...base, employer: 'Jerash Garments & Fashion Mfg. Co. Ltd.', seats: 500, pay: { amount: 183.61, cur: 'USD', per: 'month' }, cost: 505, costNote: { bn: 'প্রশিক্ষণ ৩০৫ আর আঙুলের ছাপ ২০০ টাকা', en: 'Orientation 305 and fingerprints 200 taka' }, days: ['2027-01-01', '2027-01-08', '2027-01-15', '2027-01-22', '2027-01-29'], place: KOREA_TTC, noticed: '2026-12-28' },
  { ...base, employer: 'Classic Fashion Apparel Industry', seats: 300, ageFrom: null, ageTo: null, pay: { amount: 130, cur: 'JOD', per: 'month' }, cost: null, costNote: { bn: 'মেডিকেল, প্রশিক্ষণ, জীবন বীমা ও আঙুলের ছাপের ফি নিজের। যাওয়ার আগে মেডিকেল, প্রশিক্ষণ ও আঙুলের ছাপের টাকা কোম্পানি ফেরত দেয়', en: 'You pay for the medical, orientation, life insurance and fingerprints. The company returns all but the insurance before you leave' }, needs: { bn: `${NEEDS.bn}\n৫ বছরের কম বয়সী সন্তানের মায়েরা আবেদন করবেন না`, en: `${NEEDS.en}\nMothers of a child under 5 are asked not to apply` }, days: ['2027-01-01', '2027-01-02'], place: KOREA_TTC, noticed: '2026-12-29' },
  { ...base, employer: 'GIA Apparel Industries', seats: 200, ageFrom: null, ageTo: null, pay: { amount: 130, cur: 'JOD', per: 'month' }, cost: null, costNote: { bn: 'মেডিকেল, প্রশিক্ষণ, জীবন বীমা ও আঙুলের ছাপের ফি নিজের। যাওয়ার আগে মেডিকেল, প্রশিক্ষণ ও আঙুলের ছাপের টাকা কোম্পানি ফেরত দেয়', en: 'You pay for the medical, orientation, life insurance and fingerprints. The company returns all but the insurance before you leave' }, needs: { bn: `${NEEDS.bn}\n৫ বছরের কম বয়সী সন্তানের মায়েরা আবেদন করবেন না`, en: `${NEEDS.en}\nMothers of a child under 5 are asked not to apply` }, days: ['2027-01-01', '2027-01-02'], place: KOREA_TTC, noticed: '2026-12-29' },
  { ...base, employer: 'Galaxy Apparel Industry Ltd. Co.', seats: 125, ageTo: 36, pay: { amount: 183.43, cur: 'USD', per: 'month' }, cost: 2005, costNote: { bn: 'মেডিকেল ১,০০০, প্রশিক্ষণ ৩০৫, আঙুলের ছাপ ২০০, স্ট্যাম্প ৫০০ টাকা। জর্ডানে পৌঁছালে কোম্পানি ফেরত দেয়', en: 'Medical 1,000, orientation 305, fingerprints 200 and stamps 500 taka. The company returns it once you have gone' }, days: ['2027-01-01'], place: WOMEN_TTC, noticed: '2026-12-28' },
  { ...base, employer: 'Atlanta Garments', seats: 100, pay: { amount: 130, cur: 'JOD', per: 'month' }, cost: 1505, costNote: SMALL, days: ['2027-01-01'], place: WOMEN_TTC, noticed: '2026-12-27' },
  { ...base, title: { bn: 'সেলাই মেশিন অপারেটর (৫০ নারী, ১৫ পুরুষ)', en: 'Sewing machine operator (50 women, 15 men)' }, employer: 'Friends Apparel', sex: 'any', seats: 65, pay: { amount: 130, cur: 'JOD', per: 'month' }, cost: 1505, costNote: SMALL, needs: { bn: `${NEEDS.bn}\nপুরুষদের এইচএসসি পাস আর ৩ বছরের অভিজ্ঞতা লাগে`, en: `${NEEDS.en}\nMen need HSC and 3 years of experience` }, days: ['2027-01-01'], place: WOMEN_TTC, noticed: '2026-12-27' },
  {
    ...base, employer: 'BOESL: garment factories in Jordan', seats: 5000, pay: { amount: 130, cur: 'JOD', per: 'month' }, cost: 0, costNote: { bn: 'নোটিশে লেখা: বিমান ভাড়াসহ খরচ কোম্পানি দেয়। কাউকে টাকা দেবেন না', en: 'The notice says the company pays, the flight included. Give nobody money' },
    needs: { bn: 'দক্ষ বা অল্প দক্ষ, দুই রকমই চলবে\nসুস্বাস্থ্য\nদিনে ৮ ঘণ্টা, ৩ বছরের চুক্তি', en: 'Skilled and partly skilled women\nGood health\n8 hours a day, a 3-year contract' }, gives: { bn: 'থাকা, খাওয়া ও প্রাথমিক চিকিৎসা\nযাওয়ার বিমান ভাড়া', en: 'Housing, food and basic medical care\nThe flight there' },
    days: [], weekly: 5, clock: '07:00', place: { bn: 'বাংলাদেশ-কোরিয়া টিটিসি ও মহিলা টিটিসি, মিরপুর, ঢাকা', en: "Bangladesh-Korea TTC and Women's TTC, Mirpur, Dhaka" }, noticed: '2026-03-29', source: 'https://boesl.gov.bd/pages/reports/69c8ca2e4e6074befaa640b3',
  },
];
