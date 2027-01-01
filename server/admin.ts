/** The office behind the site. Editors keep vacancies and lists true; the owner also decides who may do so and what the site is called. */
import { Hono, type Context } from 'hono';
import { z } from 'zod';
import { CATALOGUE } from '../shared/catalogue.js';
import { today } from '../shared/dates.js';
import { JOB_STATES, lastDay, type Job, type JobData } from '../shared/jobs.js';
import { routeById } from '../shared/routes.js';
import { FixBody, JobBody, SettingsBody } from '../shared/schemas.js';
import { NO_SETTINGS, type Fix, type Notice, type ReportKind, type Settings } from '../shared/site.js';
import { address, limit, type Role, type User } from './auth.js';
import type { Db, Sql } from './db.js';
import { body, Refusal } from './http.js';
import { fetchNotices } from './notices.js';
import { same } from './site.js';

export interface Report { id: string; about: string; kind: ReportKind; text: string; contact: string; done: boolean; at: string }
export interface Helper { name: string; email: string; role: Role }
export interface LogLine { at: string; who: string; did: string; about: string }
export interface Office { jobs: Job[]; notices: Notice[]; reports: Report[]; fixes: Record<string, Fix>; settings: Settings; helpers: Helper[]; log: LogLine[]; counts: { people: number; week: number; study: number; work: number } }

interface Vars { user: User }
type Guard = (c: Context, next: () => Promise<void>) => Promise<void>;

export function admin<V extends { user: User }>(app: Hono<{ Variables: V }>, db: Db, signedIn: Guard) {
  const office = new Hono<{ Variables: Vars }>();
  office.use(signedIn);

  /**
   * The first owner proves it with OWNER_KEY from the server's settings. Once there is an owner the key opens nothing,
   * so it does no harm if it is seen later.
   */
  office.post('/claim', async (c) => {
    await limit(db, `claim/${address(c)}`, 5, 60);
    const b = await body(c, z.object({ key: z.string().trim().max(200) }));
    const key = process.env.OWNER_KEY;
    const me = c.get('user');
    if (me.demo || !key || key.length < 16 || !same(b.key, key)) throw new Refusal(403, 'bad_key');
    await db.tx(async (sql) => {
      await sql('select pg_advisory_xact_lock(727005)');
      if ((await sql(`select id from users where role = 'owner' limit 1`))[0]) throw new Refusal(403, 'bad_key');
      await sql(`update users set role = 'owner' where id = $1`, [me.id]);
      await note(sql, me, 'claimed', me.email);
    });
    return c.json({ ok: true });
  });

  office.use(async (c, next) => {
    // To everyone else the office does not exist.
    if (c.get('user').role === 'member' || c.get('user').demo) throw new Refusal(404, 'not_found');
    await next();
  });
  const owner = (c: Context<{ Variables: Vars }>) => { if (c.get('user').role !== 'owner') throw new Refusal(403, 'owner_only'); };
  const note = (sql: Sql, who: User, did: string, about = '') => sql('insert into log (who, did, about) values ($1, $2, $3)', [who.name, did, about.slice(0, 200)]);
  const id = (c: Context) => { const x = c.req.param('id') ?? ''; if (!z.uuid().safeParse(x).success) throw new Refusal(404, 'not_found'); return x; };
  const found = <T>(rows: T[]): T => { if (!rows[0]) throw new Refusal(404, 'not_found'); return rows[0]; };

  office.get('/', async (c) => {
    const [jobs, notices, reports, fixes, settings, helpers, log, counts] = await Promise.all([
      db.sql<{ id: string; state: Job['state']; data: JobData }>('select id, state, data from jobs order by created_at desc limit 1000'),
      db.sql<Notice>('select link, title, day, handled from notices order by day desc, found_at desc limit 60'),
      db.sql<Report>('select id, about, kind, text, contact, done, at from reports order by done, at desc limit 300'),
      db.sql<{ about: string; data: Fix }>('select about, data from fixes'),
      db.sql<{ data: Settings }>('select data from settings'),
      db.sql<Helper>(`select name, email, role from users where role <> 'member' order by role desc, name`),
      db.sql<LogLine>('select at, who, did, about from log order by id desc limit 100'),
      db.sql<Office['counts']>(`select (select count(*)::int from users where not demo) as people, (select count(*)::int from users where not demo and created_at > now() - interval '7 days') as week,
        (select count(*)::int from applications a join users u on u.id = a.user_id where not u.demo and a.level <> 'work') as study, (select count(*)::int from applications a join users u on u.id = a.user_id where not u.demo and a.level = 'work') as work`),
    ]);
    const out: Office = { jobs: jobs.map((j) => ({ ...j.data, id: j.id, state: j.state })), notices, reports, fixes: Object.fromEntries(fixes.map((f) => [f.about, f.data])), settings: { ...NO_SETTINGS, ...settings[0]?.data }, helpers: c.get('user').role === 'owner' ? helpers : [], log, counts: counts[0]! };
    return c.json(out);
  });

  const called = (j: JobData) => `${j.employer}, ${j.country.en || j.country.bn}`;
  const Job = z.object({ state: z.enum(JOB_STATES), data: JobBody });
  office.post('/jobs', async (c) => {
    const b = await body(c, Job);
    const [row] = await db.sql<{ id: string }>('insert into jobs (state, data, last_day) values ($1, $2, $3) returning id', [b.state, JSON.stringify(b.data), lastDay(b.data)]);
    await note(db.sql, c.get('user'), 'job_added', called(b.data));
    return c.json(row, 201);
  });
  office.put('/jobs/:id', async (c) => {
    const b = await body(c, Job);
    found(await db.sql('update jobs set state = $2, data = $3, last_day = $4, updated_at = now() where id = $1 returning id', [id(c), b.state, JSON.stringify(b.data), lastDay(b.data)]));
    await note(db.sql, c.get('user'), b.state === 'closed' ? 'job_closed' : 'job_changed', called(b.data));
    return c.json({ ok: true });
  });
  /** "I looked at the source today and it still says so." */
  office.post('/jobs/:id/checked', async (c) => {
    const row = found(await db.sql<{ data: JobData }>(`update jobs set data = jsonb_set(data, '{checked}', to_jsonb($2::text)), updated_at = now() where id = $1 returning data`, [id(c), today()]));
    await note(db.sql, c.get('user'), 'job_checked', called(row.data));
    return c.json({ ok: true });
  });
  office.delete('/jobs/:id', async (c) => {
    const row = found(await db.sql<{ data: JobData }>('delete from jobs where id = $1 returning data', [id(c)]));
    await note(db.sql, c.get('user'), 'job_removed', called(row.data));
    return c.json({ ok: true });
  });

  office.post('/notices', async (c) => { await limit(db, 'board', 12, 60); return c.json(await fetchNotices(db)); });
  office.put('/notices', async (c) => {
    const b = await body(c, z.object({ link: z.string().max(600), handled: z.boolean() }));
    found(await db.sql('update notices set handled = $2 where link = $1 returning link', [b.link, b.handled]));
    return c.json({ ok: true });
  });
  office.put('/reports/:id', async (c) => {
    const b = await body(c, z.object({ done: z.boolean() }));
    found(await db.sql('update reports set done = $2 where id = $1 returning id', [id(c), b.done]));
    return c.json({ ok: true });
  });
  office.delete('/reports/:id', async (c) => {
    found(await db.sql('delete from reports where id = $1 returning id', [id(c)]));
    await note(db.sql, c.get('user'), 'report_removed');
    return c.json({ ok: true });
  });

  const about = (c: Context) => { const x = c.req.param('about') ?? ''; if (!(x.startsWith('w:') ? routeById(x.slice(2)) : CATALOGUE.some((s) => s.id === x))) throw new Refusal(404, 'not_found'); return x; };
  office.put('/fixes/:about', async (c) => {
    const b = await body(c, FixBody);
    await db.sql('insert into fixes (about, data) values ($1, $2) on conflict (about) do update set data = excluded.data, updated_at = now()', [about(c), JSON.stringify(b)]);
    await note(db.sql, c.get('user'), 'fixed', about(c));
    return c.json({ ok: true });
  });
  office.delete('/fixes/:about', async (c) => {
    await db.sql('delete from fixes where about = $1', [about(c)]);
    await note(db.sql, c.get('user'), 'unfixed', about(c));
    return c.json({ ok: true });
  });

  office.put('/settings', async (c) => {
    owner(c);
    const b = await body(c, SettingsBody);
    await db.sql('insert into settings (data) values ($1) on conflict (one) do update set data = excluded.data', [JSON.stringify(b)]);
    await note(db.sql, c.get('user'), 'settings');
    return c.json({ ok: true });
  });
  office.put('/helpers', async (c) => {
    owner(c);
    const b = await body(c, z.object({ email: z.string().trim().toLowerCase().max(200), role: z.enum(['member', 'editor', 'owner']) }));
    await db.tx(async (sql) => {
      await sql('select pg_advisory_xact_lock(727005)');
      const u = (await sql<{ id: string; role: Role }>('select id, role from users where email = $1 and not demo', [b.email]))[0];
      if (!u) throw new Refusal(404, 'no_such_person');
      const [n] = await sql<{ n: number }>(`select count(*)::int as n from users where role = 'owner'`);
      if (u.role === 'owner' && b.role !== 'owner' && n!.n === 1) throw new Refusal(409, 'last_owner');
      await sql('update users set role = $2 where id = $1', [u.id, b.role]);
      await note(sql, c.get('user'), `role_${b.role}`, b.email);
    });
    return c.json({ ok: true });
  });

  app.route('/admin', office);
}
