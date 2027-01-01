/** Reads the titles of the newest notices on BOESL's public notice board. Only the title, day and link are kept; the notice stays there. */
import { isDay } from '../shared/dates.js';
import { readWithChain } from './chain.js';
import type { Db } from './db.js';
import { Refusal } from './http.js';

const BOARD = 'https://boesl.gov.bd/pages/notices';
const BN = '০১২৩৪৫৬৭৮৯';
const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const plain = (html: string) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, ' ')
  .replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, dec?: string, hex?: string, name?: string) => (dec ? String.fromCodePoint(Number(dec)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : NAMED[name!.toLowerCase()] ?? all)).replace(/\s+/g, ' ').trim();

export function readBoard(html: string): { link: string; title: string; day: string }[] {
  const out: { link: string; title: string; day: string }[] = [];
  for (const [row] of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<tr\b[\s\S]*?<\/tr>/g)) {
    const cell = (name: string) => plain(new RegExp(`<td[^>]*data-column="${name}"[^>]*>([\\s\\S]*?)</td>`).exec(row)?.[1] ?? '');
    const [d, m, y] = cell('publish_date').replace(/[০-৯]/g, (x) => String(BN.indexOf(x))).split('-');
    const day = `${y}-${m}-${d}`;
    // The report page holds the files. Older notices have only their own page.
    const path = /href="(\/pages\/reports\/[\w-]+)"/.exec(row)?.[1] ?? /href="(\/pages\/notices\/[^"\s]+)"/.exec(row)?.[1];
    const title = cell('title').slice(0, 300);
    if (title && path && isDay(day)) out.push({ link: new URL(path, BOARD).href, title, day });
  }
  return out;
}

export async function fetchNotices(db: Db, get: typeof fetch = fetch): Promise<{ seen: number; added: number }> {
  const headers = { 'user-agent': 'Kham (reads this page once a day)', accept: 'text/html' };
  const causeOf = (e: unknown) => (e as { cause?: { code?: string } }).cause?.code ?? '';
  let html: string;
  try {
    html = await get(BOARD, { headers, signal: AbortSignal.timeout(20_000) })
      .then((res) => { if (!res.ok) throw new Error(`${res.status}`); return res.text(); })
      .catch((e: unknown) => { if (causeOf(e) !== 'UNABLE_TO_VERIFY_LEAF_SIGNATURE') throw e; return readWithChain(BOARD, headers); });
  } catch (e) {
    console.error('The notice board did not open:', (e as Error).message, causeOf(e));
    throw new Refusal(502, 'board_closed');
  }
  const list = readBoard(html);
  if (!list.length) { console.error('The notice board has changed its form.'); throw new Refusal(502, 'board_changed'); }
  let added = 0;
  for (const n of list) {
    const rows = await db.sql<{ fresh: boolean }>(
      `insert into notices (link, title, day) values ($1, $2, $3)
       on conflict (link) do update set title = excluded.title, day = excluded.day, handled = notices.handled and notices.day = excluded.day
       returning (xmax = 0) as fresh`, [n.link, n.title, n.day]);
    if (rows[0]?.fresh) added++;
  }
  await db.sql('delete from notices where link not in (select link from notices order by day desc limit 300)');
  return { seen: list.length, added };
}
