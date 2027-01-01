/** Questions scholarship panels tend to ask, and what a good answer has in it. */
import type { Text } from './catalogue.js';

const Q = (bn: string, en: string, tipBn: string, tipEn: string): { ask: Text; tip: Text } => ({ ask: { bn, en }, tip: { bn: tipBn, en: tipEn } });
export const QUESTIONS = [
  Q('নিজের সম্পর্কে বলুন।', 'Tell us about yourself.', 'সিভি মুখস্থ নয়। কোন সমস্যা আপনাকে এই বিষয়ে আনল, সেটা দিয়ে শুরু করুন।', 'Do not recite the CV. Start with the problem that brought you to this field.'),
  Q('এই দেশ কেন?', 'Why this country?', 'যে ল্যাব, কোর্স বা শিল্প শুধু ওখানেই আছে, তার নাম বলুন।', 'Name a lab, course or industry you can only find there.'),
  Q('এই কোর্সটাই কেন?', 'Why this course?', 'দুটো মডিউল আর একজন শিক্ষকের কাজ আগে পড়ে যান।', "Read up on two modules and one teacher's work beforehand."),
  Q('দেশে ফিরে কী করবেন?', 'What will you do when you come back?', 'প্রথম বছরের কাজটা নির্দিষ্ট করে বলুন: কোথায়, কাদের সাথে।', 'Be specific about the first year: where, and with whom.'),
  Q('আপনার নেতৃত্বের একটা উদাহরণ দিন।', 'Give an example of your leadership.', 'পরিস্থিতি, আপনি কী করলেন, ফল কী হলো। পদের নাম লাগবে না।', 'The situation, what you did, and what came of it. You do not need a title.'),
  Q('একবার ব্যর্থ হওয়ার কথা বলুন।', 'Tell us about a failure.', 'সত্যিকারের একটা বলুন, আর পরে কী বদলেছেন।', 'Choose a real one, and say what you changed afterwards.'),
  Q('আপনার গবেষণাটা এমনভাবে বোঝান যেন আমি বিষয়টা জানি না।', 'Explain your research as if I knew nothing about it.', 'দুই মিনিট, একটা উদাহরণ, কোনো সংক্ষেপ শব্দ নয়।', 'Two minutes, one example, no abbreviations.'),
  Q('আমরা আপনাকেই কেন নেব?', 'Why should we choose you?', 'অন্যদের সাথে তুলনা নয়। যা করেছেন আর যা করবেন, তার যোগসূত্রটা দেখান।', 'Do not compare yourself to others. Show how what you did leads to what you will do.'),
  Q('আপনার বিষয়ের একটা সাম্প্রতিক খবর বলুন।', 'Tell us something recent in your field.', 'একটা প্রবন্ধ বা খবর আগে থেকে পড়ে রাখুন, সাথে নিজের মত।', 'Have one article ready, with your own view of it.'),
  Q('বাংলাদেশের কোন সমস্যাটা আপনার পড়া দিয়ে কমবে?', 'Which problem in Bangladesh will your studies help with?', 'একটা জায়গা, একদল মানুষ, একটা সংখ্যা।', 'One place, one group of people, one number.'),
  Q('বিদেশে একা থাকা কীভাবে সামলাবেন?', 'How will you cope with living abroad alone?', 'আগে কোথাও মানিয়ে নেওয়ার একটা ঘটনা বলুন।', 'Tell them about a time you settled in somewhere new.'),
  Q('আমাদের কাছে আপনার কোনো প্রশ্ন আছে?', 'Do you have questions for us?', 'দুটো প্রশ্ন নিয়ে যান, যার উত্তর সাইটে নেই।', 'Bring two that the website does not answer.'),
];
