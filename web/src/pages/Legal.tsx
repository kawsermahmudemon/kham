import { CATALOGUE } from '../../../shared/catalogue.js';
import { ROUTES } from '../../../shared/routes.js';
import { useI18n } from '../i18n.js';
import { useSite } from '../site.js';
import { Report } from './Tell.js';

/** What the site is, what it keeps and what it promises. The owner's name and address come from the office. */
export function Legal({ page }: { page: 'about' | 'privacy' | 'terms' }) {
  const { t, lang, num } = useI18n();
  const { owner, email, phone, address } = useSite().site.settings;
  const bn = lang === 'bn';
  const app = t('app');
  const Contact = () => <section><h2>{bn ? 'যোগাযোগ' : 'Contact'}</h2>{(owner || email || phone || address) && <p>{[owner, address].filter(Boolean).join(', ')}{email && <><br /><a href={`mailto:${email}`}>{email}</a></>}{phone && <><br /><a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a></>}</p>}<Report about="site" /></section>;
  const parts: [string, string[]][] = page === 'about' ? (bn ? [
    [`${app} কী করে`, [`${app} দুই রকম মানুষের জন্য: যাঁরা বিদেশে পড়তে যাবেন, আর যাঁরা কাজে যাবেন। ${num(CATALOGUE.length)}টা বৃত্তি আর ${num(ROUTES.length)}টা কাজের পথের শর্ত, খরচ, কাগজ আর তারিখ এক জায়গায় আছে। সব পাতা বিনা পয়সায়, অ্যাকাউন্ট ছাড়াই পড়া যায়।`, 'অ্যাকাউন্ট খুললে প্রতিটা আবেদনের খাম বানিয়ে কোন কাগজ বাকি, কোনটার মেয়াদ শেষ হচ্ছে, সেটা দেখা যায়।']],
    [`${app} কী করে না`, ['এটা রিক্রুটিং এজেন্সি না। কাউকে চাকরি দেয় না, বিদেশ পাঠায় না, আবেদন জমা দেয় না, টাকাও নেয় না।', 'চাকরি আর বৃত্তির আবেদন সব সময় মূল সরকারি বা কোম্পানির জায়গায় করতে হয়। প্রতিটা পাতায় তার লিংক আছে।']],
    ['তথ্য কীভাবে আসে', ['প্রতিটা তথ্যের পাশে উৎস আর যেদিন মিলিয়ে দেখা হয়েছে সেই তারিখ লেখা থাকে। যা নিশ্চিত হওয়া যায়নি, সেখানে সেটাই লেখা আছে।', 'নিয়ম বদলায়। টাকা দেওয়ার বা আবেদন করার আগে মূল পাতাটা নিজে দেখুন।']],
  ] : [
    [`What ${app} does`, [`${app} is for two kinds of people: those going abroad to study and those going to work. It keeps the rules, costs, papers and dates of ${num(CATALOGUE.length)} scholarships and ${num(ROUTES.length)} ways to work in one place. Every page is free to read without an account.`, 'With an account you can pack an envelope for each application and see which paper is missing and which is about to run out.']],
    [`What ${app} does not do`, ['It is not a recruiting agency. It gives nobody a job, sends nobody abroad, hands in no application and takes no money.', 'You always apply at the official place for the job or scholarship. Each page links to it.']],
    ['Where the facts come from', ['Beside each fact is its source and the day it was checked. What could not be confirmed says so.', 'Rules change. Look at the source yourself before you pay or apply.']],
  ]) : page === 'privacy' ? (bn ? [
    ['যা রাখা হয়', ['অ্যাকাউন্ট খুললে: নাম, ইমেইল, পাসওয়ার্ডের একটা সংকেত (আসল পাসওয়ার্ড না), আর আপনি নিজে যা লেখেন: কাগজের তালিকা, আবেদন, লেখা, খরচ, সিভি, বয়স আর পড়াশোনার তথ্য।', 'কাগজের ছবি বা ফাইল আপলোড করার ব্যবস্থাই নেই, তাই পাসপোর্ট বা এনআইডির ছবি এখানে থাকে না। পাসপোর্ট নম্বর কোথাও লিখবেন না, দরকার নেই।', 'ভুল জানালে সেই লেখা, আর চাইলে দেওয়া ফোন বা ইমেইল। বারবার ভুল চেষ্টা ঠেকাতে আইপি ঠিকানা অল্প সময়ের জন্য রাখা হয়।']],
    ['যা করা হয় না', ['তথ্য বিক্রি করা হয় না। বিজ্ঞাপন নেই, অন্য কোনো কোম্পানির ট্র্যাকারও নেই।', 'কোনো এজেন্সি বা কোম্পানিকে আপনার তথ্য দেওয়া হয় না।']],
    ['কোথায় থাকে', ['সাইট আর ডাটাবেস যে হোস্টিং কোম্পানির সার্ভারে চলে, তথ্য সেখানে থাকে, বাংলাদেশের বাইরে হতে পারে। একটাই কুকি আছে, সেটা আপনাকে ঢুকিয়ে রাখে।', 'অ্যাকাউন্ট ছাড়া ব্যবহার করলে প্রশ্নের উত্তর আর সিভি শুধু আপনার ফোনে থাকে। বের হলে মুছে যায়।']],
    ['আপনার অধিকার', ['"আমি" পাতা থেকে নিজের সব তথ্য এক ফাইলে নামাতে পারেন, আর অ্যাকাউন্ট মুছলে সব তথ্য সাথে সাথে মুছে যায়।', 'সাইটের সম্পাদকেরা শুধু মোট সংখ্যা দেখেন, কারও আবেদন বা লেখা দেখেন না।']],
  ] : [
    ['What is kept', ['With an account: your name, email, a scrambled form of your password (never the password), and what you write yourself: papers, applications, texts, costs, CV, age and schooling.', 'There is no way to upload a picture or file, so no image of your passport or NID is kept here. Do not write your passport number anywhere; it is not needed.', 'If you report a mistake: your message, and a phone or email if you choose to give one. An IP address is kept for a short time to stop repeated guessing.']],
    ['What is not done', ['Your data is not sold. There are no advertisements and no trackers of other companies.', 'No agency or company is given your details.']],
    ['Where it is', ['On the servers of the company that hosts the site and its database, which may be outside Bangladesh. There is one cookie, which keeps you signed in.', 'Without an account your answers and CV stay on your own device, and signing out clears them.']],
    ['Your rights', ['Under Me you can download everything about you in one file. Deleting your account deletes all of it at once.', 'The editors see totals only, never what someone applied for or wrote.']],
  ]) : (bn ? [
    ['তথ্য, পরামর্শ না', ['এখানকার তথ্য যত্ন করে তোলা, তবু ভুল থাকতে পারে বা পুরনো হয়ে যেতে পারে। এটা আইনি, আর্থিক বা ভিসার পরামর্শ না। সিদ্ধান্ত নেওয়ার আগে মূল উৎস দেখুন।', 'চাকরি, ভিসা বা বৃত্তি পাওয়ার কোনো নিশ্চয়তা দেওয়া হয় না।']],
    ['টাকা', [`${app} বা এর কোনো সম্পাদক চাকরি, ভিসা বা বৃত্তির জন্য টাকা চাইবেন না। কেউ চাইলে সাথে সাথে জানান।`]],
    ['যা করা যাবে না', ['অন্যের নামে অ্যাকাউন্ট খোলা, মিথ্যা চাকরির খবর দেওয়া, সাইটে ঢোকার ব্যবস্থা ভাঙার চেষ্টা, বা এখানকার তথ্য দেখিয়ে কারও কাছ থেকে টাকা নেওয়া।']],
    ['আইন', ['লাইসেন্স ছাড়া বিদেশে কর্মী পাঠানো বা তার জন্য টাকা নেওয়া বৈদেশিক কর্মসংস্থান ও অভিবাসী আইন ২০১৩-তে অপরাধ। এই সাইট সেই কাজ করে না।']],
    ['বদল', ['নিয়ম বদলালে এই পাতায় লেখা হবে। ব্যবহার করতে না চাইলে "আমি" পাতা থেকে অ্যাকাউন্ট মুছে দিতে পারেন।']],
  ] : [
    ['Information, not advice', ['The facts here are gathered with care but can be wrong or out of date. They are not legal, financial or visa advice. Look at the source before you decide.', 'Nobody is promised a job, a visa or a scholarship.']],
    ['Money', [`Neither ${app} nor its editors will ever ask you for money for a job, a visa or a scholarship. If someone does, report it at once.`]],
    ['What is not allowed', ["Opening an account in someone else's name, posting false jobs, trying to break into the site, or using what is written here to take money from people."]],
    ['The law', ['Sending workers abroad, or taking money for it, without a licence is a crime under the Overseas Employment and Migrants Act 2013. This site does not do that.']],
    ['Changes', ['If these terms change, this page will say so. If you no longer agree, you can delete your account under Me.']],
  ]);
  return <div className="narrow legal"><h1>{t(page === 'about' ? 'aboutSite' : page)}</h1>{parts.map(([h, ps]) => <section key={h}><h2>{h}</h2>{ps.map((x) => <p key={x}>{x}</p>)}</section>)}<Contact /></div>;
}
