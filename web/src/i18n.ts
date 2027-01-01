import { createContext, useContext } from 'react';
import { WORK_WORDS } from './words-work.js';

export type Lang = 'bn' | 'en';

/** Every sentence on the page: Bangla first, then English. */
const WORDS = {
  ...WORK_WORDS,
  app: ['খাম', 'Kham'],
  hero: ['সব টিকিট বসলে তবেই খাম যাবে', 'The envelope goes when every stamp is on it'],
  heroText: ['বৃত্তির প্রতিটা আবেদন একটা খাম, প্রতিটা কাগজ একটা ডাকটিকিট। কোনটা বাকি, কোনটার মেয়াদ শেষ হচ্ছে, কবে পাঠাতে হবে, এক নজরে দেখুন।',
    'Every scholarship application is an envelope, and every paper is a stamp. See what is missing, what is about to expire, and when it has to go.'],
  tryDemo: ['নমুনা টেবিল দেখুন', 'Look at a sample desk'], start: ['নিজের টেবিল সাজান', 'Set up your own'], demoNote: ['অ্যাকাউন্ট লাগবে না। নমুনাটা এক দিন পর মুছে যায়।', 'No account needed. The sample is deleted after a day.'], tapStamp: ['টিকিটে চাপ দিয়ে দেখুন', 'Tap the stamps'], allOn: ['তৈরি! এবার পাঠানো যাবে', 'Ready to post'],
  f1: ['আমি কি আবেদন করতে পারব?', 'Can I apply?'], f1t: ['বয়স, ফল, কাজের অভিজ্ঞতা একবার লিখুন। প্রতিটা শর্ত আলাদা করে মিলিয়ে দেখাবে, সাথে সরকারি পাতার লিংক।', 'Write down your age, results and work once. Each rule is checked separately, with a link to the official page.'],
  f2: ['ভুল দেশের নাম থেকে গেছে?', 'Wrong country left in?'], f2t: ['পুরনো লেখা কপি করলে আগের বৃত্তির নাম থেকে যায়। খাম সেটা ধরে দেয়, সাথে ফাঁকা [ঘর] আর শব্দসীমাও।', "Copy an old letter and the last scholarship's name stays in it. Kham finds it, along with empty [blanks] and the word limit."],
  f3: ['স্যারকে একটা লিংক দিন', 'Send your teacher a link'], f3t: ['তিনি পড়ে লাইনের পাশে মন্তব্য লিখবেন। তাঁর কোনো অ্যাকাউন্ট লাগবে না।', 'They read it and comment on a line, without an account.'],
  login: ['ঢুকুন', 'Sign in'], signup: ['অ্যাকাউন্ট খুলুন', 'Create account'], logout: ['বের হন', 'Sign out'], name: ['নাম', 'Name'], email: ['ইমেইল', 'Email'], password: ['পাসওয়ার্ড', 'Password'], passwordHint: ['কমপক্ষে ৮ অক্ষর', 'At least 8 characters'],
  haveAccount: ['আগে থেকেই অ্যাকাউন্ট আছে', 'I already have an account'], noAccount: ['নতুন অ্যাকাউন্ট খুলব', 'I need an account'], forgot: ['পাসওয়ার্ড ভুলে গেছি', 'I forgot my password'], recover: ['নতুন পাসওয়ার্ড দিন', 'Set a new password'], recoveryCode: ['উদ্ধার কোড', 'Recovery code'], newPassword: ['নতুন পাসওয়ার্ড', 'New password'],
  recoveryTitle: ['কোডটা লিখে রাখুন', 'Write this code down'], recoveryText: ['পাসওয়ার্ড ভুলে গেলে এই কোড ছাড়া ঢোকা যাবে না। এটা আর দেখানো হবে না।', 'If you forget your password this code is the only way back in. It will not be shown again.'], written: ['লিখে রেখেছি', 'I wrote it down'],
  desk: ['টেবিল', 'Desk'], find: ['বৃত্তি', 'Scholarships'], papers: ['কাগজ', 'Papers'], write: ['লেখা', 'Writing'], me: ['আমি', 'Me'], theme: ['রং বদলান', 'Change colours'], language: ['English', 'বাংলা'],
  // desk
  onDesk: ['টেবিলে', 'On the desk'], onWay: ['পাঠানো হয়েছে', 'Posted'], ended: ['শেষ হয়েছে', 'Finished'], newApp: ['নতুন খাম', 'New envelope'], emptyDesk: ['টেবিল খালি। একটা বৃত্তি বা চাকরি বেছে নিন, বা নিজে একটা খাম খুলুন।', 'The desk is empty. Choose a scholarship or a job, or start an envelope yourself.'], calendar: ['তারিখগুলো ক্যালেন্ডারে নিন', 'Put deadlines in my calendar'],
  daysLeft: ['আর {n} দিন', '{n} days left'], lastDay: ['আজই শেষ দিন', 'Last day'], past: ['{n} দিন আগে শেষ', 'Closed {n} days ago'], noDate: ['তারিখ জানা নেই', 'No date yet'], readyOf: ['{n}টার মধ্যে {a}টা তৈরি', '{a} of {n} ready'], untilClock: ['{d}, {c} পর্যন্ত', 'until {d}, {c}'],
  g_preparing: ['তৈরি হচ্ছে', 'Preparing'], g_posted: ['পাঠিয়েছি', 'Posted'], g_interview: ['ইন্টারভিউ', 'Interview'], g_won: ['পেয়েছি', 'Won'], g_lost: ['হয়নি', 'Not this time'], g_dropped: ['বাদ দিয়েছি', 'Dropped'],
  // one application
  back: ['টেবিলে ফিরুন', 'Back to the desk'], inside: ['খামে যা যা যাবে', 'What goes in'], addItem: ['আরেকটা যোগ করুন', 'Add another'], st_todo: ['বাকি', 'To do'], st_waiting: ['অপেক্ষায়', 'Waiting'], st_ready: ['তৈরি', 'Ready'], fromShelf: ['কাগজের তাক থেকে', 'From your papers'], expiresEarly: ['{d} মেয়াদ শেষ, তার আগেই নতুন করুন', 'Runs out on {d}, too early. Renew it'], openText: ['লেখাটা খুলুন', 'Open the text'], whoWrites: ['কে দেবেন', 'From whom'],
  post: ['খাম পাঠিয়ে দিলাম', 'I posted it'], postEarly: ['{n}টা এখনও তৈরি না। তবু পাঠিয়েছেন?', '{n} are not ready yet. Did you post it anyway?'], yesPosted: ['হ্যাঁ, পাঠিয়েছি', 'Yes, I posted it'], stage: ['অবস্থা', 'Stage'], details: ['তথ্য', 'Details'], editApp: ['তথ্য বদলান', 'Edit details'], removeApp: ['খামটা ফেলে দিন', 'Throw it away'], removeAppText: ['আপনার কাগজ আর লেখাগুলো থেকে যাবে।', 'Your papers and texts stay.'], officialPage: ['সরকারি পাতা', 'Official page'],
  appName: ['বৃত্তির নাম', 'Scholarship'], country: ['দেশ', 'Country'], place: ['বিশ্ববিদ্যালয় বা কোর্স', 'University or course'], level: ['কিসের জন্য', 'Level'], l_bachelor: ['অনার্স', "Bachelor's"], l_master: ['মাস্টার্স', "Master's"], l_phd: ['পিএইচডি', 'PhD'], link: ['লিংক', 'Link'], deadline: ['শেষ তারিখ', 'Deadline'], clock: ['সময় (বাংলাদেশ)', 'Time (Bangladesh)'], note: ['মন্তব্য', 'Note'],
  i_form: ['আবেদন ফর্ম', 'Application form'], i_passport: ['পাসপোর্ট', 'Passport'], i_transcript: ['ট্রান্সক্রিপ্ট', 'Transcript'], i_certificate: ['সনদ', 'Certificate'], i_essay: ['মোটিভেশন লেটার', 'Motivation letter'], i_letter: ['সুপারিশপত্র', 'Reference letter'], i_language: ['ভাষার সনদ', 'Language certificate'], i_cv: ['সিভি', 'CV'], i_health: ['মেডিকেল সনদ', 'Medical certificate'], i_photo: ['ছবি', 'Photo'], i_other: ['অন্য কিছু', 'Something else'],
  kind: ['ধরন', 'Kind'], title: ['নাম', 'Name'], whichPaper: ['কোন কাগজ', 'Which paper'], whichText: ['কোন লেখা', 'Which text'], none: ['কোনোটা না', 'None'],
  // finding
  findTitle: ['{n}টা বৃত্তি, বাংলাদেশ থেকে', '{n} scholarships from Bangladesh'], findPublic: ['কবে খোলে, কত টাকা দেয়, কী কী লাগে। সবার জন্য খোলা, অ্যাকাউন্ট লাগে না।', 'When they open, what they pay and what they need. Open to everyone, no account needed.'], search: ['নাম বা দেশ দিয়ে খুঁজুন', 'Search by name or country'], show: ['কোনগুলো', 'Which'], all: ['সব', 'All'], notClosed: ['এখন বা শিগগির', 'Now or soon'], mayFit: ['আমার জন্য', 'For me'], view: ['কীভাবে দেখবেন', 'View'], asList: ['তালিকা', 'List'], asYear: ['সারা বছর', 'Year'], nothing: ['এমন কিছু পাওয়া যায়নি। অন্য বানানে খুঁজুন, বা উপরের স্তরটা বদলান।', 'Nothing like that. Try another spelling, or change the level above.'],
  opens: ['আবেদন শুরু', 'Opens'], opensOn: ['{d} খুলবে', 'Opens {d}'], opensIn: ['{m} মাসে খোলার কথা', 'Expected in {m}'], byCourseNow: ['অনেক কোর্সে এখন চলছে', 'Many courses are open now'], byCourse: ['কোর্সভেদে আলাদা তারিখ', 'Dates differ by course'], closedUntil: ['বন্ধ, আবার {m} মাসে', 'Closed until {m}'], expected: ['তারিখটা চূড়ান্ত নয়', 'Date not confirmed'], expectedNote: ['তারিখটা এখনও চূড়ান্ত নয়, সরকারি পাতায় দেখে নিন।', 'This date is not confirmed yet. Check the official page.'], hourUnknown: ['ঠিক কয়টায় শেষ, পাতায় লেখা নেই। এক দিন আগেই পাঠান।', 'The page does not give the hour. Send it a day early.'],
  deadlineAt: ['বাংলাদেশ সময়ে {d}, {c} পর্যন্ত।', 'Until {d}, {c} in Bangladesh.'], allOfThem: ['সব বৃত্তি', 'All scholarships'], openTaken: ['টেবিলের খামটা খুলুন', 'Open the envelope on your desk'], shareLink: ['বন্ধুকে পাঠান', 'Send to a friend'], joinToCheck: ['অ্যাকাউন্ট খুলে বয়স আর ফল লিখলে প্রতিটা শর্ত আপনার সাথে মিলিয়ে দেখাবে।', 'With an account, each rule is checked against your age and results.'], howTo: ['কীভাবে আবেদন করবেন', 'How to apply'], goodToKnow: ['আগে জেনে রাখুন', 'Good to know'], whatYouGet: ['কী কী পাবেন', 'What you get'], needs: ['যা যা লাগবে', 'What you need'], howToGet: ['কীভাবে পাবেন', 'How to get it'],
  notFromHere: ['বেলজিয়ামের ICP Connect বৃত্তি ২০২৭-২৮ সালে বাংলাদেশ থেকে হয় না, তাই তালিকায় নেই:', 'Belgium’s ICP Connect is not open to Bangladesh for 2027-28, so it is not here:'],
  ru_workYears: ['পাসের পর {n} বছর পূর্ণকালীন কাজ', '{n} years of full-time work after graduating'], ru_gpa: ['সিজিপিএ অন্তত {n} (৪-এ)', 'CGPA of at least {n} out of 4'], hoursN: ['{n} ঘণ্টা', '{n} hours'],
  guide: ['কাগজ জোগাড়', 'Getting papers'], guideText: ['কোন কাগজ বাংলাদেশে কোথায় পাবেন, আর কত আগে শুরু করবেন।', 'Where to get each paper in Bangladesh, and how early to start.'], startBy: ['শুরু করুন {x}', 'Start {x}'],
  // what to do next, people and money
  nextTitle: ['এখন যা করবেন', 'What to do now'], n_finish: ['{f}: {n}টা কাগজ বাকি', '{f}: {n} papers to go'], n_renew: ['{w}: মেয়াদ শেষ হচ্ছে, {f} আবেদনের আগেই নতুন করুন', '{w} runs out. Renew it before {f}'], n_remind: ['সুপারিশপত্রের কথা মনে করান: {w}', 'Remind {w} about the reference'], n_again: ['{w} এখনও উত্তর দেননি। আরেকবার লিখুন', '{w} has not answered. Write once more'], n_later: ['{f}। {w}', '{f}. {w}'], todayWord: ['আজ', 'Today'], byDay: ['{d} পর্যন্ত', 'by {d}'],
  people: ['যাঁদের লিখেছি', 'People I wrote to'], peopleText: ['প্রফেসর বা সুপারভাইজারকে ইমেইল করলে এখানে লিখে রাখুন। ১০ দিনে উত্তর না এলে মনে করিয়ে দেবে।', 'Note each email to a professor or supervisor. After 10 days without an answer you get a reminder.'], addPerson: ['নাম যোগ করুন', 'Add a person'], c_draft: ['লিখব', 'To write'], c_sent: ['পাঠিয়েছি', 'Sent'], c_replied: ['উত্তর এসেছে', 'Answered'], c_agreed: ['রাজি', 'Agreed'], c_declined: ['রাজি নন', 'Declined'], sentOn: ['কবে পাঠিয়েছেন', 'Sent on'], sentAgo: ['{n} দিন আগে পাঠানো', 'Sent {n} days ago'], university: ['বিশ্ববিদ্যালয়', 'University'], topic: ['গবেষণার বিষয় বা নোট', 'Research topic or note'],
  costs: ['খরচ', 'Costs'], costsText: ['পরীক্ষার ফি, সত্যায়ন, কুরিয়ার: সব মিলে কত লাগছে।', 'Test fees, attestation, courier: what it adds up to.'], addCost: ['খরচ যোগ করুন', 'Add a cost'], costWhat: ['কিসের জন্য', 'What for'], taka: ['টাকা', 'Taka'], paid: ['দেওয়া হয়েছে', 'Paid'], costSum: ['মোট {a}, বাকি {b}', '{a} in total, {b} still to pay'], allCosts: ['সব খাম মিলিয়ে খরচ {a}, এখনও বাকি {b}', 'All envelopes cost {a}, with {b} still to pay'], money: ['{n} টাকা', '{n} taka'],
  aboutJob: ['এই কাজের সব তথ্য', 'All about this job'], aboutIt: ['এই বৃত্তির সব তথ্য', 'All about this scholarship'], practise: ['ইন্টারভিউ অনুশীলন', 'Practise the interview'], practiseText: ['একটা প্রশ্ন আসবে, দুই মিনিটে মুখে উত্তর দিন। তারপর পরামর্শটা দেখুন।', 'You get a question. Answer out loud in two minutes, then look at the advice.'], startTalk: ['প্রশ্ন দিন', 'Ask me'], nextAsk: ['পরের প্রশ্ন', 'Next question'], showTip: ['ভালো উত্তরে কী থাকে', 'What a good answer has'], timeUp: ['সময় শেষ', 'Time is up'],
  frontList: ['আবেদন চলছে, বা শিগগির খুলবে', 'Open now, or opening soon'], frontAll: ['{n}টা বৃত্তি দেখুন', 'See all {n} scholarships'],
  checkedFor: ['আপনার তথ্য দিয়ে মিলিয়ে দেখা', 'Checked against your details'], fillMe: ['আগে "আমি" পাতায় নিজের তথ্য দিলে মিলিয়ে দেখা যাবে।', 'Fill in your details under Me to have them checked.'], v_yes: ['লেখা শর্তগুলো মেলে', 'You meet the rules listed'], v_notes: ['নিজে মিলিয়ে নিন', 'Check these yourself'], roundOver: ['এবারের সময় শেষ', 'This round is closed'], v_no: ['একটা শর্ত মেলে না', 'One rule does not fit'], v_unknown: ['আরও তথ্য লাগবে', 'More details needed'],
  rulesNote: ['শর্ত প্রতি বছর বদলায়। আবেদনের আগে সরকারি পাতা একবার পড়ে নিন।', 'Rules change every year. Read the official page before you apply.'], checkedOn: ['{d} তারিখে মিলিয়ে দেখা', 'Read on {d}'], take: ['খাম খুলুন', 'Start an envelope'], taken: ['টেবিলে আছে', 'On your desk'], notListed: ['তালিকায় নেই এমন বৃত্তিও নিজে যোগ করতে পারেন।', 'You can also add one that is not on this list.'],
  ru_under: ['বয়স {n} বছরের কম', 'Under {n} years old'], ru_bornFrom: ['জন্ম {d} বা তার পরে', 'Born on or after {d}'], ru_marks: ['আগের পরীক্ষায় অন্তত {n}%', 'At least {n}% in the last degree'], ru_finished: ['আগের ডিগ্রি শেষ', 'Last degree finished'], ru_work: ['পাসের পর {n} ঘণ্টা কাজ', '{n} hours of work after graduating'], ru_degreeAtMost: ['ডিগ্রি {n} বছরের বেশি পুরনো নয়', 'Degree no older than {n} years'], ru_degreeAtLeast: ['ডিগ্রি শেষের পর {n} বছর পার', 'Graduated at least {n} years ago'], ru_ielts: ['IELTS অন্তত {n}', 'IELTS at least {n}'],
  yours: ['আপনার: {x}', 'Yours: {x}'], notFilled: ['লেখা নেই', 'not filled in'], about: ['প্রায় {n}%', 'about {n}%'], years: ['{n} বছর', '{n} years'],
  // papers
  papersText: ['একবার তৈরি করলে সব খামে কাজে লাগে।', 'Prepare each one once and it counts in every envelope.'], addPaper: ['কাগজ যোগ করুন', 'Add a paper'], editPaper: ['কাগজ', 'Paper'], expires: ['মেয়াদ শেষ', 'Expires on'], expiresHint: ['মেয়াদ না থাকলে ফাঁকা রাখুন', 'Leave empty if it does not expire'], expired: ['মেয়াদ শেষ হয়ে গেছে', 'Expired'], usedIn: ['{n}টা খামে লাগবে', 'Needed in {n} envelopes'], noPapers: ['এখনও কোনো কাগজ নেই। পাসপোর্ট দিয়ে শুরু করুন।', 'No papers yet. Start with your passport.'],
  // writing
  addText: ['নতুন লেখা', 'New text'], noTexts: ['এখনও কোনো লেখা নেই।', 'No texts yet.'], wordsN: ['{n} শব্দ', '{n} words'], lettersN: ['{n} অক্ষর', '{n} letters'], ofLimit: ['{n} / {m} শব্দ', '{n} of {m} words'], ofLimitL: ['{n} / {m} অক্ষর', '{n} of {m} letters'], savedNow: ['সেভ হয়েছে', 'Saved'], savingNow: ['সেভ হচ্ছে…', 'Saving…'], notSaved: ['সেভ হয়নি, আবার চেষ্টা চলছে', 'Not saved yet, trying again'],
  sl_otherName: ['"{x}" অন্য একটা আবেদনের নাম। ভুলে রয়ে গেছে?', '"{x}" belongs to another application. Left over?'], sl_blank: ['{x} এখনও পূরণ হয়নি', '{x} is still empty'], sl_twice: ['"{x}" পরপর দুবার', '"{x}" twice in a row'], sl_long: ['{x} বেশি হয়ে গেছে', '{x} over the limit'], noSlips: ['চোখে পড়ার মতো ভুল পাওয়া যায়নি।', 'No slips found.'], slipsTitle: ['একবার দেখে নিন', 'Worth a look'],
  question: ['প্রশ্নটা কী ছিল', 'The question'], max: ['সীমা', 'Limit'], maxHint: ['সীমা না থাকলে ০', '0 for no limit'], byWords: ['শব্দ', 'words'], byLetters: ['অক্ষর', 'letters'], forApp: ['কোন আবেদনের', 'For which application'], copyFrom: ['কোনটা থেকে কপি', 'Start from a copy of'], fromEmpty: ['ফাঁকা পাতা', 'An empty page'], editText: ['লেখার তথ্য', 'About this text'], removeText: ['লেখাটা মুছুন', 'Delete this text'], removeTextText: ['আগের সব সংস্করণ আর মন্তব্যও মুছে যাবে।', 'All earlier versions and comments go with it.'],
  share: ['কাউকে পড়তে দিন', 'Let someone read it'], shareText: ['লিংক যার কাছে আছে সে পড়তে আর মন্তব্য করতে পারবে, বদলাতে পারবে না।', 'Anyone with the link can read and comment, but not change it.'], makeLink: ['লিংক তৈরি করুন', 'Make a link'], stopLink: ['লিংক বন্ধ করুন', 'Switch the link off'], copy: ['কপি', 'Copy'], copied: ['কপি হয়েছে', 'Copied'], copyText: ['পুরো লেখা কপি', 'Copy the text'],
  comments: ['মন্তব্য', 'Comments'], noComments: ['এখনও কেউ মন্তব্য করেননি।', 'No comments yet.'], commentDone: ['ঠিক করেছি', 'Dealt with'], versions: ['আগের সংস্করণ', 'Earlier versions'], noVersions: ['বড় কোনো বদল হলে আগেরটা এখানে জমা থাকবে।', 'After a big change, the earlier text is kept here.'], restore: ['এটা ফিরিয়ে আনুন', 'Bring this back'],
  clash: ['লেখাটা অন্য কোথাও বদলানো হয়েছে।', 'This text was changed somewhere else.'], clashTheirs: ['ওটা আনুন', 'Load that one'], clashMine: ['এখানেরটা রাখুন', 'Keep this one'],
  // the teacher's page
  readBy: ['{who}-এর লেখা', 'Written by {who}'], readHow: ['যে লাইন নিয়ে বলতে চান সেটা নির্বাচন করুন, তারপর মন্তব্য লিখুন।', 'Select the line you want to talk about, then write your comment.'], yourName: ['আপনার নাম', 'Your name'], about2: ['এই লাইন নিয়ে', 'About this line'], yourComment: ['মন্তব্য', 'Comment'], send: ['পাঠান', 'Send'], thanks: ['মন্তব্য পৌঁছে গেছে। ধন্যবাদ।', 'Your comment arrived. Thank you.'],
  // me
  meText: ['এগুলো শুধু শর্ত মেলাতে লাগে, আর শুধু আপনি দেখেন। যা জানা নেই ফাঁকা রাখুন।', 'Used only to check the rules, and seen only by you. Leave empty what you do not know.'], born: ['জন্মতারিখ', 'Date of birth'], hsc: ['HSC জিপিএ (৫-এ)', 'HSC GPA (out of 5)'], bachelor: ['অনার্স সিজিপিএ (৪-এ)', "Bachelor's CGPA (out of 4)"], bachelorDone: ['অনার্স শেষ (বা হবে)', "Bachelor's finished (or will be)"], master: ['মাস্টার্স সিজিপিএ (৪-এ)', "Master's CGPA (out of 4)"], masterDone: ['মাস্টার্স শেষ (বা হবে)', "Master's finished (or will be)"], workHours: ['অনার্সের পর মোট কাজ (ঘণ্টা)', "Work since the bachelor's (hours)"], workHint: ['পূর্ণকালীন এক বছর প্রায় ১,৪০০ থেকে ১,৮০০ ঘণ্টা', 'A full-time year is about 1,400 to 1,800 hours'], ielts: ['IELTS', 'IELTS'], passportUntil: ['পাসপোর্টের মেয়াদ', 'Passport valid until'],
  percentNote: ['সিজিপিএ থেকে শতাংশ করা হয়েছে সরাসরি ভাগ করে। কর্তৃপক্ষের নিজের হিসাব আলাদা হতে পারে।', 'Percentages come from simple division. The scholarship may convert marks its own way.'], deleteAccount: ['অ্যাকাউন্ট মুছুন', 'Delete account'], deleteAccountText: ['সব খাম, কাগজ আর লেখা চিরতরে মুছে যাবে।', 'All envelopes, papers and texts are gone for good.'],
  add: ['যোগ করুন', 'Add'], save: ['সেভ করুন', 'Save'], saved: ['সেভ হয়েছে', 'Saved'], cancel: ['থাক', 'Cancel'], close: ['বন্ধ করুন', 'Close'], remove: ['মুছুন', 'Delete'], removed: ['মুছে ফেলা হয়েছে', 'Deleted'], edit: ['বদলান', 'Edit'], more: ['বাড়ান', 'More'], less: ['কমান', 'Less'], loading: ['আনছি…', 'Loading…'], retry: ['আবার চেষ্টা করুন', 'Try again'],
  // refusals
  e_invalid: ['ঘরগুলো ঠিকমতো পূরণ হয়নি। আরেকবার দেখুন।', 'Something is not filled in correctly. Check the fields.'], e_email_taken: ['এই ইমেইলে আগেই অ্যাকাউন্ট আছে।', 'This email already has an account.'], e_bad_login: ['ইমেইল বা পাসওয়ার্ড মেলেনি।', 'The email or password does not match.'], e_bad_recovery: ['ইমেইল বা উদ্ধার কোড মেলেনি।', 'The email or recovery code does not match.'],
  e_too_many: ['অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার দেখুন।', 'Too many tries. Wait a while and try again.'], e_signed_out: ['আবার ঢুকতে হবে।', 'You need to sign in again.'], e_not_found: ['এটা পাওয়া যায়নি।', 'This was not found.'], e_no_text: ['লেখাটা পাওয়া যায়নি। লিংকটা হয়তো বন্ধ করা হয়েছে।', 'This text was not found. The link may have been switched off.'], e_changed_elsewhere: ['লেখাটা অন্য কোথাও বদলানো হয়েছে।', 'This text was changed somewhere else.'], e_too_many_comments: ['অনেক মন্তব্য হয়ে গেছে।', 'There are too many comments.'],
  e_offline: ['ইন্টারনেট সংযোগ নেই।', 'No connection.'], e_server: ['সার্ভারে সমস্যা হয়েছে। একটু পর আবার চেষ্টা করুন।', 'The server had a problem. Try again in a moment.'], e_no_database: ['ডাটাবেস এখনও যুক্ত হয়নি।', 'The database is not connected yet.'],
} as const satisfies Record<string, readonly [string, string]>;

export type Word = keyof typeof WORDS;

/** Bangla tells the part of the day first: বিকাল ৪টা, রাত ১০:৩০. */
function bangla(clock: string): string {
  const [h, m] = clock.split(':').map(Number) as [number, number];
  const part = h < 4 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকাল' : h < 20 ? 'সন্ধ্যা' : 'রাত';
  const digits = (n: number, width = 1) => String(n).padStart(width, '0').replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]!);
  return `${part} ${digits(h % 12 || 12)}${m ? `:${digits(m, 2)}` : 'টা'}`;
}

/** Short enough for twelve in a row on a phone. */
const SHORT = ['জানু', 'ফেব', 'মার্চ', 'এপ্রি', 'মে', 'জুন', 'জুলা', 'আগ', 'সেপ্ট', 'অক্টো', 'নভে', 'ডিসে'];

/** `name` is the owner's own name for the site, when there is one. */
export function makeI18n(lang: Lang, name?: { bn: string; en: string }) {
  const locale = lang === 'bn' ? 'bn-BD' : 'en-GB';
  const utc = (day: string) => new Date(`${day.length === 7 ? `${day}-01` : day}T00:00:00Z`);
  const date = (o: Intl.DateTimeFormatOptions) => {
    const f = new Intl.DateTimeFormat(locale, { ...o, timeZone: 'UTC' });
    return (day: string) => f.format(utc(day));
  };
  const num = (n: number, digits = 2) => new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-IN', { maximumFractionDigits: digits }).format(n);
  const t = (word: Word, values: Record<string, string | number> = {}): string =>
    (word === 'app' && (name?.[lang] || name?.bn || name?.en) ? (name[lang] || name.bn || name.en) : WORDS[word][lang === 'bn' ? 0 : 1]).replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''));
  return {
    lang, t, num,
    /** Joins short sentences with the right full stop. */
    join: (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(lang === 'bn' ? '। ' : '. '),
    clock: (c: string) => (lang === 'bn' ? bangla(c) : new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(new Date(`2000-01-01T${c}:00Z`))),
    day: date({ day: 'numeric', month: 'long' }), dayYear: date({ day: 'numeric', month: 'long', year: 'numeric' }), dayShort: date({ day: 'numeric', month: 'short' }),
    weekday: date({ weekday: 'long' }), monthName: (day: string, short = false) => (short && lang === 'bn' ? SHORT[Number(day.slice(5, 7)) - 1]! : date({ month: short ? 'short' : 'long' })(day)), month: date({ month: 'long', year: 'numeric' }),
    moment: (iso: string) => {
      const local = new Date(new Date(iso).getTime() + 6 * 3600_000).toISOString();
      const clock = local.slice(11, 16);
      return lang === 'bn' ? `${date({ day: 'numeric', month: 'short' })(local.slice(0, 10))}, ${bangla(clock)}`
        : new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dhaka' }).format(new Date(iso));
    },
    error: (code: string) => t((`e_${code}` in WORDS ? `e_${code}` : 'e_server') as Word),
  };
}
export type I18n = ReturnType<typeof makeI18n>;
export const I18nContext = createContext<I18n>(makeI18n('bn'));
export const useI18n = () => useContext(I18nContext);
