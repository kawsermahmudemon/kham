/**
 * How to get each paper in Bangladesh. Links go to the government's own sites. Fees and rules with a date were read there
 * on that day; everything else is how students usually go about it.
 */
import type { ItemKind } from './check.js';
import type { Text } from './catalogue.js';

export interface Guide { id: string; kind: ItemKind; title: Text; /** How long before the deadline to start. */ start: Text; steps: Text[]; watch: Text; link?: { title: Text; href: string } }
const T = (bn: string, en: string): Text => ({ bn, en });

export const GUIDE: Guide[] = [
  {
    id: 'passport', kind: 'passport', title: T('ই-পাসপোর্ট', 'E-passport'), start: T('অন্তত ২ মাস আগে', 'At least 2 months before'),
    steps: [T('epassport.gov.bd-তে অনলাইন ফর্ম পূরণ করে ফি দিন', 'Fill in the form at epassport.gov.bd and pay the fee'), T('ছবি আর আঙুলের ছাপ দিতে পাসপোর্ট অফিসে যান', 'Go to the passport office for a photo and fingerprints'), T('তৈরি হলে এসএমএস আসে, তখন তুলে নিন', 'Collect it when the text message says it is ready')],
    watch: T('নামের বানান সনদ আর এনআইডির সাথে হুবহু মেলান। পরে বদলানো কঠিন। তথ্য ঠিক করে দেওয়ার কথা বলে কেউ টাকা চাইলে দেবেন না', 'Your name must match your certificates and NID letter for letter. It is hard to change later. Pay nobody who offers to fix your details'),
    link: { title: T('ই-পাসপোর্ট পোর্টাল', 'E-passport portal'), href: 'https://www.epassport.gov.bd/' },
  },
  {
    id: 'transcript', kind: 'transcript', title: T('ট্রান্সক্রিপ্ট ও সনদ', 'Transcript and certificate'), start: T('অন্তত ২ মাস আগে', 'At least 2 months before'),
    steps: [T('বিশ্ববিদ্যালয়ের পরীক্ষা নিয়ন্ত্রকের দপ্তরে আবেদন করুন', "Apply at your university's controller of examinations"), T('একসাথে কয়েক কপি তুলুন, খামে সিল করা কপিও', 'Ask for several copies at once, some in sealed envelopes'), T('গ্রেডিং স্কেল লেখা আছে কি না দেখে নিন', 'Check that the grading scale is printed on it')],
    watch: T('প্রভিশনাল সনদ সবাই নেয় না। মূল সনদ তুলতে কত দিন লাগে আগে জেনে নিন', 'Not everyone accepts a provisional certificate. Ask how long the original takes'),
  },
  {
    id: 'apostille', kind: 'certificate', title: T('অ্যাপোস্টিল', 'Apostille'), start: T('অন্তত ২ মাস আগে', 'At least 2 months before'),
    steps: [T('mygov.bd-তে "বিদেশগামী নাগরিকদের সার্টিফিকেট সত্যায়ন" সেবায় আবেদন করুন', 'On mygov.bd, apply under the service for attesting certificates of people going abroad'), T('আগে শিক্ষা বোর্ড বা বিশ্ববিদ্যালয়, তারপর মন্ত্রণালয়, শেষে পররাষ্ট্র মন্ত্রণালয় যাচাই করে', 'Your board or university checks it first, then its ministry, then the Ministry of Foreign Affairs'), T('ই-অ্যাপোস্টিল নামিয়ে মূল কাগজের স্ক্যানের সাথে একসাথে জমা দিন', 'Download the e-apostille and hand it in together with a scan of the paper')],
    watch: T('একমাত্র সাইট mygov.bd। এর জন্য অন্য কোনো সাইট বা দালাল লাগে না', 'mygov.bd is the only site for this. You do not need another site or an agent'),
    link: { title: T('মাইগভ', 'myGov'), href: 'https://www.mygov.bd/services?category=sector&data=service-sector-67' },
  },
  {
    id: 'language', kind: 'language', title: T('IELTS বা অন্য ভাষার পরীক্ষা', 'IELTS or another language test'), start: T('অন্তত ৩ মাস আগে', 'At least 3 months before'),
    steps: [T('কোর্সের পাতায় দেখুন কোন পরীক্ষা আর কত স্কোর নেয়', 'See on the course page which test and score it accepts'), T('পাসপোর্ট দিয়ে নিবন্ধন করুন', 'Register with your passport'), T('কম পেলে আবার দেওয়ার সময় হাতে রাখুন', 'Leave time to sit it again')],
    watch: T('ফলের মেয়াদ সাধারণত দুই বছর। "কাগজ" পাতায় তারিখটা দিলে খাম মনে করিয়ে দেবে', 'A result usually counts for two years. Enter the date under Papers and Kham will remind you'),
  },
  {
    id: 'letter', kind: 'letter', title: T('সুপারিশপত্র', 'Reference letter'), start: T('অন্তত ৬ সপ্তাহ আগে', 'At least 6 weeks before'),
    steps: [T('যিনি আপনার কাজ সত্যিই দেখেছেন তাঁকে বলুন। বড় পদ জরুরি না', 'Ask someone who has really seen your work. A high title matters less'), T('সিভি, খসড়া লেখা আর শেষ তারিখ একসাথে দিন', 'Send your CV, your draft and the deadline together'), T('দুই সপ্তাহ আগে একবার ভদ্রভাবে মনে করিয়ে দিন', 'Send one polite reminder two weeks before')],
    watch: T('অনেক বৃত্তিতে প্যাডে লেখা, সই আর অফিশিয়াল ইমেইল লাগে। জিমেইল থেকে পাঠালে বাদ পড়তে পারে', 'Many scholarships want letterhead, a signature and an official email address. One from Gmail may not count'),
  },
  {
    id: 'police', kind: 'other', title: T('পুলিশ ক্লিয়ারেন্স', 'Police clearance'), start: T('অন্তত ১ মাস আগে', 'At least 1 month before'),
    steps: [T('pcc.police.gov.bd-তে নিবন্ধন করে আবেদন করুন', 'Register and apply at pcc.police.gov.bd'), T('গেজেটেড কর্মকর্তার সত্যায়িত পাসপোর্টের তথ্য পাতা আপলোড করুন', 'Upload the information page of your passport, attested by a gazetted officer'), T('এ-চালানে ফি দিন: ভ্যাটসহ ১,৭২৫ টাকা (১ জানুয়ারি ২০২৭)', 'Pay by A-Challan: 1,725 taka with VAT (1 January 2027)')],
    watch: T('পাসপোর্টের মেয়াদ অন্তত ৩ মাস থাকতে হবে। চীনের মতো কিছু বৃত্তি ৬ মাসের বেশি পুরনো ক্লিয়ারেন্স নেয় না', 'Your passport must be valid for at least 3 more months. Some scholarships, China for one, refuse a clearance older than 6 months'),
    link: { title: T('পুলিশ ক্লিয়ারেন্স', 'Police clearance'), href: 'https://pcc.police.gov.bd/' },
  },
  {
    id: 'health', kind: 'health', title: T('মেডিকেল সনদ', 'Medical certificate'), start: T('১ মাস আগে', '1 month before'),
    steps: [T('বৃত্তির নিজের ফর্ম আছে কি না দেখুন, থাকলে সেটাই ছাপুন', 'See whether the scholarship has its own form, and print that one'), T('ফর্মে লেখা প্রতিটা পরীক্ষা করান', 'Have every test on the form done'), T('ডাক্তারের সই, হাসপাতালের সিল আর ছবির ওপর সিল মিলিয়ে নিন', "Check for the doctor's signature, the hospital's stamp, and a stamp across the photo")],
    watch: T('খুব আগে করাবেন না। অনেক জায়গায় ৬ মাসের পুরনো রিপোর্ট চলে না', 'Do not do it too early. Many places refuse a report older than 6 months'),
  },
  {
    id: 'cv', kind: 'cv', title: T('সিভি', 'CV'), start: T('১ মাস আগে', '1 month before'),
    steps: [T('কোন ফর্ম চায় দেখুন: জার্মানি Europass চায়, সুইডেনের নিজের ফর্ম আছে', 'See which form they want: Germany asks for Europass, Sweden has its own'), T('প্রতিটা কাজে কী বদলেছে, সংখ্যা দিয়ে লিখুন', 'For each job, write what changed, with numbers'), T('তারিখগুলো সনদ আর চাকরির প্রত্যয়নপত্রের সাথে মেলান', 'Match the dates with your certificates and employment letters')],
    watch: T('যা প্রমাণ করা যাবে না তা লিখবেন না। ইন্টারভিউতে ওটাই জিজ্ঞেস করে', 'Leave out what you cannot show. That is what the interview asks about'),
  },
];
/** The guide for one item in an envelope, or null. */
export const guideFor = (kind: ItemKind, title: string): Guide | null =>
  /পুলিশ|police/i.test(title) ? GUIDE.find((g) => g.id === 'police')! : /অ্যাপোস্টিল|apostille/i.test(title) ? GUIDE.find((g) => g.id === 'apostille')!
    : kind === 'certificate' ? GUIDE.find((g) => g.id === 'transcript')! : kind === 'other' ? null : GUIDE.find((g) => g.kind === kind) ?? null;
