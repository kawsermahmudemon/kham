/** What everyone may see: vacancies, the government's latest notices and the owner's settings. And a place to report a mistake. */
import { timingSafeEqual } from 'node:crypto';
import type { Hono } from 'hono';
import { z } from 'zod';
import { addDays, today } from '../shared/dates.js';
import type { Job } from '../shared/jobs.js';
import { NO_SETTINGS, REPORTS, type Fix, type Settings, type Site } from '../shared/site.js';
import { address, limit, type User } from './auth.js';
import type { Db } from './db.js';
import { body, Refusal } from './http.js';
import { fetchNotices } from './notices.js';

export const same = (a: string, b: string) => { const [x, y] = [Buffer.from(a), Buffer.from(b)]; return x.length === y.length && timingSafeEqual(x, y); };
/** Finished vacancies stay readable this long, so a shared link does not go dead the next day. */
const KEEP = 45;

export function site<V extends { user: User }>(app: Hono<{ Variables: V }>, db: Db) {
  app.get('/site', async (c) => {
    const [settings, jobs, notices, fixes] = await Promise.all([
      db.sql<{ data: Settings }>('select data from settings'),
      db.sql<{ id: string; state: Job['state']; data: Job }>(`select id, state, data from jobs where state <> 'draft' and (last_day is null or last_day >= $1) order by created_at desc limit 400`, [addDays(today(), -KEEP)]),
      db.sql<Site['notices'][number]>('select link, title, day, handled from notices order by day desc, found_at desc limit 12'),
      db.sql<{ about: string; data: Fix }>('select about, data from fixes'),
    ]);
    const out: Site = { settings: { ...NO_SETTINGS, ...settings[0]?.data }, jobs: jobs.map((j) => ({ ...j.data, id: j.id, state: j.state })), notices, fixes: Object.fromEntries(fixes.map((f) => [f.about, f.data])) };
    // The same for everyone, so a copy near the visitor can answer. An editor's change shows in a minute or two.
    c.header('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=60');
    return c.json(out);
  });

  app.post('/reports', async (c) => {
    await limit(db, `report/${address(c)}`, 6, 60);
    const b = await body(c, z.object({ about: z.string().trim().max(80), kind: z.enum(REPORTS), text: z.string().trim().min(3).max(2000), contact: z.string().trim().max(120).default('') }));
    const [n] = await db.sql<{ n: number }>('select count(*)::int as n from reports where not done');
    if (n!.n >= 2000) throw new Refusal(429, 'too_many');
    await db.sql('insert into reports (about, kind, text, contact) values ($1, $2, $3, $4)', [b.about, b.kind, b.text, b.contact]);
    return c.json({ ok: true }, 201);
  });

  // Called once a day by the host's clock. Vercel sends CRON_SECRET by itself when it is set.
  app.get('/cron/notices', async (c) => {
    const secret = process.env.CRON_SECRET;
    if (!secret || !same(c.req.header('authorization') ?? '', `Bearer ${secret}`)) throw new Refusal(404, 'not_found');
    return c.json(await fetchNotices(db));
  });
}
