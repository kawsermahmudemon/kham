/**
 * After the build: a small HTML page for every scholarship and every way to work, so that search engines and WhatsApp see
 * a real title and text, and a slow phone shows something before the program has loaded. Also the sitemap and robots.txt.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { CATALOGUE } from '../shared/catalogue.js';
import { ROUTES } from '../shared/routes.js';
import { GOING, SIGNS } from '../shared/work.js';

const DIST = new URL('../dist/', import.meta.url);
const host = process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:8787');
const origin = new URL(host).origin;
const shell = readFileSync(new URL('index.html', DIST), 'utf8');
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function page(path: string, title: string, about: string, parts: [string, string[]][]) {
  const list = parts.map(([h, xs]) => `<section><h2>${esc(h)}</h2>${xs.map((x) => `<p>${esc(x)}</p>`).join('')}</section>`).join('');
  const html = shell
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(title)}: খাম</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, a: string) => a + esc(about))
    .replace(/(<meta property="og:title" content=")[^"]*/, (_, a: string) => a + esc(title))
    .replace(/(<meta property="og:description" content=")[^"]*/, (_, a: string) => a + esc(about))
    .replace('</head>', () => `<link rel="canonical" href="${origin}${path}" /><meta property="og:url" content="${origin}${path}" /></head>`)
    .replaceAll('__ORIGIN__', origin)
    .replace('<div id="root"></div>', () => `<div id="root"><main class="page"><h1>${esc(title)}</h1><p>${esc(about)}</p>${list}</main></div>`);
  if (!html.includes(`<h1>${esc(title)}</h1>`)) throw new Error('index.html has changed its form');
  mkdirSync(new URL(`.${path}/`, DIST), { recursive: true });
  writeFileSync(new URL(`.${path}/index.html`, DIST), html);
  return path;
}

const paths = [
  ...CATALOGUE.map((c) => page(`/s/${c.id}`, `${c.name}, ${c.country.bn}`, `${c.money.bn}। ${c.when.bn}`, [['কী কী পাবেন', c.pays.map((x) => x.bn)], ['কীভাবে আবেদন করবেন', c.steps.map((x) => x.bn)]])),
  ...ROUTES.map((r) => page(`/w/${r.id}`, r.name.bn, `${r.cost.text.bn}। ${r.payText.bn}। ${r.now.bn}`, [['কারা যেতে পারবেন', [r.talkText.bn, ...r.needs.map((x) => x.bn)]], ['কীভাবে যাবেন', r.steps.map((x) => x.bn)], ['সাবধান', r.watch.map((x) => x.bn)]])),
  page('/find', 'বাংলাদেশ থেকে বিদেশে বৃত্তি', 'কবে খোলে, কত টাকা দেয়, কী কী লাগে। সবার জন্য খোলা, অ্যাকাউন্ট লাগে না।', [['বৃত্তি', CATALOGUE.map((c) => `${c.name}, ${c.country.bn}`)]]),
  page('/work', 'কোন দেশে কাজে যাবেন', 'খরচ, বেতন, ভাষা আর যোগ্যতা মিলিয়ে বিদেশে কাজের পথ। সরকারি আর কম খরচের পথ আগে।', [['দেশ', ROUTES.map((r) => r.name.bn)]]),
  page('/jobs', 'বিদেশে চাকরি, সরকারি বিজ্ঞপ্তি থেকে', 'বোয়েসেলের বিজ্ঞপ্তি থেকে বিদেশে চাকরি: বেতন, খরচ, সাক্ষাৎকারের তারিখ আর কী কী আনতে হবে।', []),
  page('/going', 'বিদেশে কাজে যাওয়ার ধাপ', 'পাসপোর্ট থেকে বিমান পর্যন্ত কোনটার পর কোনটা: বিএমইটি নিবন্ধন, ঋণ, বীমা আর স্মার্ট কার্ড।', GOING.map((g) => [g.title.bn, [g.text.bn]])),
  page('/safe', 'দালাল ঠিক বলছে তো?', 'বিদেশ যাওয়ার টাকা দেওয়ার আগে সাতটা প্রশ্ন, এজেন্সির লাইসেন্স যাচাই আর অভিযোগের নম্বর।', [['প্রশ্ন', SIGNS.map((s) => s.ask.bn)]]),
  page('/cost', 'বিদেশ যাওয়ার খরচ কত মাসে উঠবে', 'খরচ, ঋণ, সুদ আর বেতন লিখে দেখুন কত মাসে টাকা উঠবে আর সরকারি সীমার চেয়ে বেশি চাইছে কি না।', []),
  page('/cv', 'ইংরেজি সিভি বানান', 'বিদেশি মালিকের জন্য এক পাতার ইংরেজি সিভি। বিনা পয়সায়, ছাপা বা PDF।', []),
];
writeFileSync(new URL('index.html', DIST), shell.replaceAll('__ORIGIN__', origin));
writeFileSync(new URL('robots.txt', DIST), `User-agent: *\nDisallow: /api/\nDisallow: /office\nDisallow: /read/\nSitemap: ${origin}/sitemap.xml\n`);
writeFileSync(new URL('sitemap.xml', DIST), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...paths].map((p) => `<url><loc>${origin}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`${paths.length} pages for ${origin}`);
