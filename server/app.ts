import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { csrf } from 'hono/csrf';
import { secureHeaders } from 'hono/secure-headers';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { CATALOGUE } from '../shared/catalogue.js';
import { NO_CV, type Cv } from '../shared/cv.js';
import { CvBody } from '../shared/schemas.js';
import { routeById } from '../shared/routes.js';
import { AIMS, CONTACT_STATES, ITEM_KINDS, NO_PROFILE, STAGES, STATES, type ContactState, type Aim, type ItemKind, type Profile, type Stage, type State } from '../shared/check.js';
import { isDay, today } from '../shared/dates.js';
import { accounts } from './accounts.js';
import { admin } from './admin.js';
import { address, limit, signOut, type User } from './auth.js';
import type { Db, Sql } from './db.js';
import { body, Refusal } from './http.js';
import { site } from './site.js';

export interface Paper { id: string; kind: ItemKind; title: string; state: State; expires: string | null; note: string }
export interface Application { id: string; listed: string | null; name: string; country: string; place: string; level: Aim; link: string; deadline: string | null; clock: string; stage: Stage; postedOn: string | null; note: string }
export interface Item { id: string; applicationId: string; kind: ItemKind; title: string; state: State; who: string; paperId: string | null; essayId: string | null; ord: number }
export interface Essay { id: string; applicationId: string | null; title: string; question: string; max: number; maxBy: 'words' | 'letters'; body: string; rev: number; token: string | null; updatedAt: string; open: number }
export interface Contact { id: string; applicationId: string; name: string; place: string; email: string; note: string; state: ContactState; sentOn: string | null }
export interface Cost { id: string; applicationId: string; title: string; taka: number; paid: boolean }
export interface Version { id: number; body: string; at: string }
export interface Comment { id: string; who: string; quote: string; text: string; done: boolean; at: string }

const text = (max: number) => z.string().trim().max(max);
const need = (max: number) => text(max).min(1);
const day = z.string().refine(isDay);
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
/** Only a web address may become a link on the page. */
const link = text(500).refine((s) => s === '' || /^https?:\/\/[^\s]+$/i.test(s));
const score = (top: number) => z.number().min(0).max(top).nullable();

const ProfileBody = z.object({
  born: day.nullable(), hsc: score(5), bachelor: score(4), bachelorDone: day.nullable(), master: score(4), masterDone: day.nullable(),
  workHours: z.number().int().min(0).max(200_000).nullable(), ielts: score(9), passportUntil: day.nullable(),
  sex: z.enum(['f', 'm']).nullable().default(null), school: z.union([z.literal(0), z.literal(10), z.literal(12), z.literal(16)]).nullable().default(null),
  money: z.number().int().min(0).max(100_000_000).nullable().default(null), talk: z.enum(['none', 'learn', 'have']).nullable().default(null),
});
const PaperBody = z.object({ kind: z.enum(ITEM_KINDS), title: need(100), state: z.enum(STATES), expires: day.nullable(), note: text(300) });
const AppBody = z.object({
  name: need(120), country: text(80), place: text(160), level: z.enum(AIMS), link, deadline: day.nullable(), clock, stage: z.enum(STAGES), note: text(2000),
});
const NewApp = AppBody.omit({ stage: true }).extend({ listed: text(60).nullable(), items: z.array(z.object({ kind: z.enum(ITEM_KINDS), title: need(100) })).max(40) });
const ItemBody = z.object({ kind: z.enum(ITEM_KINDS), title: need(100), state: z.enum(STATES), who: text(100), paperId: z.uuid().nullable(), essayId: z.uuid().nullable() });
const EssayBody = z.object({ applicationId: z.uuid().nullable(), title: need(120), question: text(1000), max: z.number().int().min(0).max(100_000), maxBy: z.enum(['words', 'letters']) });

const ContactBody = z.object({ name: need(100), place: text(160), email: z.union([z.literal(''), z.email().max(200)]), note: text(1000), state: z.enum(CONTACT_STATES), sentOn: day.nullable() });
const CostBody = z.object({ title: need(100), taka: z.number().int().min(0).max(100_000_000), paid: z.boolean() });

interface Vars { user: User }
type Ctx = Context<{ Variables: Vars }>;
const PAPER = 'id, kind, title, state, expires, note';
const APP = 'id, listed, name, country, place, level, link, deadline, clock, stage, posted_on as "postedOn", note';
const ITEM = 'i.id, i.application_id as "applicationId", i.kind, i.title, i.state, i.who, i.paper_id as "paperId", i.essay_id as "essayId", i.ord';
const ESSAY = `id, application_id as "applicationId", title, question, max, max_by as "maxBy", body, rev, token, updated_at as "updatedAt",
  (select count(*)::int from comments c where c.essay_id = essays.id and not c.done) as open`;
const CONTACT = 'x.id, x.application_id as "applicationId", x.name, x.place, x.email, x.note, x.state, x.sent_on as "sentOn"';
const COST = 'x.id, x.application_id as "applicationId", x.title, x.taka, x.paid';
const KEEP_VERSIONS = 60;

export function createApp(db: Db) {
  const app = new Hono<{ Variables: Vars }>().basePath('/api');
  app.use(secureHeaders());
  app.use(csrf());
  app.use(bodyLimit({ maxSize: 512 * 1024, onError: (c) => c.json({ error: 'invalid' }, 413) }));
  app.use(async (c, next) => { await next(); if (!c.res.headers.has('Cache-Control')) c.header('Cache-Control', 'no-store'); });
  app.onError((e, c) => {
    if (e instanceof Refusal) return c.json({ error: e.code }, e.status);
    if ('getResponse' in e) return (e as unknown as { getResponse(): Response }).getResponse();
    console.error(e);
    return c.json({ error: 'server' }, 500);
  });
  app.notFound((c) => c.json({ error: 'not_found' }, 404));
  app.get('/health', async (c) => { await db.sql('select 1'); return c.json({ ok: true }); });
  const signedIn = accounts(app, db);
  site(app, db);
  admin(app, db, signedIn);

  const param = (c: Context, name = 'id'): string => {
    const id = c.req.param(name) ?? '';
    if (!z.uuid().safeParse(id).success) throw new Refusal(404, 'not_found');
    return id;
  };
  const found = <T>(rows: T[]): T => { if (!rows[0]) throw new Refusal(404, 'not_found'); return rows[0]; };

  // A teacher reading a text: no account ------------------------------------------------------------

  const shared = async (c: Context) => {
    await limit(db, `read/${address(c)}`, 200, 10);
    const [e] = await db.sql<Essay & { writer: string; application: string | null }>(
      `select e.id, e.title, e.question, e.max, e.max_by as "maxBy", e.body, e.updated_at as "updatedAt", u.name as writer, a.name as application
       from essays e join users u on u.id = e.user_id left join applications a on a.id = e.application_id where e.token = $1`, [c.req.param('token') ?? '']);
    if (!e) throw new Refusal(404, 'no_text');
    return e;
  };
  const commentsOn = (essayId: string) => db.sql<Comment>('select id, who, quote, text, done, at from comments where essay_id = $1 order by at', [essayId]);
  app.get('/read/:token', async (c) => {
    const { id, ...e } = await shared(c);
    return c.json({ ...e, comments: await commentsOn(id) });
  });
  app.post('/read/:token', async (c) => {
    const e = await shared(c);
    const b = await body(c, z.object({ who: need(60), quote: text(400), text: need(2000) }));
    await limit(db, `comment/${address(c)}`, 60, 60);
    const [n] = await db.sql<{ n: number }>('select count(*)::int as n from comments where essay_id = $1', [e.id]);
    if (n!.n >= 500) throw new Refusal(409, 'too_many_comments');
    await db.sql('insert into comments (essay_id, who, quote, text) values ($1, $2, $3, $4)', [e.id, b.who, b.quote, b.text]);
    return c.json({ ok: true }, 201);
  });

  // The desk --------------------------------------------------------------------------------------------

  const mine = new Hono<{ Variables: Vars }>();
  mine.use(signedIn);
  const me = (c: Ctx) => c.get('user').id;

  mine.get('/', async (c) => {
    const [profile, papers, applications, items, essays, contacts, costs, cv] = await Promise.all([
      db.sql<{ data: Profile }>('select data from profiles where user_id = $1', [me(c)]),
      db.sql<Paper>(`select ${PAPER} from papers where user_id = $1 order by created_at`, [me(c)]),
      db.sql<Application>(`select ${APP} from applications where user_id = $1 order by deadline nulls last, created_at`, [me(c)]),
      db.sql<Item>(`select ${ITEM} from items i join applications a on a.id = i.application_id where a.user_id = $1 order by i.ord, i.id`, [me(c)]),
      db.sql<Essay>(`select ${ESSAY} from essays where user_id = $1 order by updated_at desc`, [me(c)]),
      db.sql<Contact>(`select ${CONTACT} from contacts x join applications a on a.id = x.application_id where a.user_id = $1 order by x.created_at`, [me(c)]),
      db.sql<Cost>(`select ${COST} from costs x join applications a on a.id = x.application_id where a.user_id = $1 order by x.created_at`, [me(c)]),
      db.sql<{ data: Cv }>('select data from cvs where user_id = $1', [me(c)]),
    ]);
    return c.json({ user: c.get('user'), today: today(), profile: { ...NO_PROFILE, ...profile[0]?.data }, papers, applications, items, essays, contacts, costs, cv: { ...NO_CV, ...cv[0]?.data } });
  });
  /** Everything about the person in one file, for themselves. */
  mine.get('/export', async (c) => {
    const all = (q: string) => db.sql(q, [me(c)]);
    const [user, profile, cv, papers, applications, items, essays, versions, comments, contacts, costs] = await Promise.all([
      all('select name, email, created_at from users where id = $1'), all('select data from profiles where user_id = $1'), all('select data from cvs where user_id = $1'), all('select * from papers where user_id = $1'), all('select * from applications where user_id = $1'),
      all('select i.* from items i join applications a on a.id = i.application_id where a.user_id = $1'), all('select * from essays where user_id = $1'), all('select v.* from versions v join essays e on e.id = v.essay_id where e.user_id = $1'),
      all('select c.* from comments c join essays e on e.id = c.essay_id where e.user_id = $1'), all('select x.* from contacts x join applications a on a.id = x.application_id where a.user_id = $1'), all('select x.* from costs x join applications a on a.id = x.application_id where a.user_id = $1'),
    ]);
    return c.json({ madeOn: today(), user: user[0], profile: profile[0]?.data ?? null, cv: cv[0]?.data ?? null, papers, applications, items, essays, versions, comments, contacts, costs });
  });
  mine.put('/cv', async (c) => {
    const b = await body(c, CvBody);
    await db.sql('insert into cvs values ($1, $2) on conflict (user_id) do update set data = excluded.data', [me(c), JSON.stringify(b)]);
    return c.json({ ok: true });
  });
  mine.delete('/', async (c) => {
    await db.sql('delete from users where id = $1', [me(c)]);
    await signOut(c, db.sql);
    return c.json({ ok: true });
  });
  mine.put('/profile', async (c) => {
    const b = await body(c, ProfileBody);
    await db.sql('insert into profiles values ($1, $2) on conflict (user_id) do update set data = excluded.data', [me(c), JSON.stringify(b)]);
    return c.json({ ok: true });
  });

  mine.post('/papers', async (c) => {
    const b = await body(c, PaperBody);
    return c.json((await db.sql('insert into papers (user_id, kind, title, state, expires, note) values ($1, $2, $3, $4, $5, $6) returning id', [me(c), b.kind, b.title, b.state, b.expires, b.note]))[0], 201);
  });
  mine.put('/papers/:id', async (c) => {
    const b = await body(c, PaperBody);
    found(await db.sql('update papers set kind = $3, title = $4, state = $5, expires = $6, note = $7 where user_id = $1 and id = $2 returning id', [me(c), param(c), b.kind, b.title, b.state, b.expires, b.note]));
    return c.json({ ok: true });
  });
  mine.delete('/papers/:id', async (c) => {
    found(await db.sql('delete from papers where user_id = $1 and id = $2 returning id', [me(c), param(c)]));
    return c.json({ ok: true });
  });

  /** These papers are the same for every application, so a new one takes them from the shelf by itself. */
  const SHELF = new Set<ItemKind>(['passport', 'transcript', 'certificate', 'language', 'cv', 'health', 'photo']);
  mine.post('/applications', async (c) => {
    const b = await body(c, NewApp);
    if (b.listed) {
      // A scholarship, a way to work abroad (w:) or a vacancy (j:).
      const [, kind, key] = /^(?:(w|j):)?(.+)$/.exec(b.listed)!;
      const known = kind === 'w' ? routeById(key) : kind === 'j' ? z.uuid().safeParse(key).success && (await db.sql(`select id from jobs where id = $1 and state <> 'draft'`, [key]))[0] : CATALOGUE.some((x) => x.id === key);
      if (!known) throw new Refusal(400, 'invalid');
    }
    const id = await db.tx(async (sql) => {
      const [a] = await sql<{ id: string }>('insert into applications (user_id, listed, name, country, place, level, link, deadline, clock, note) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id',
        [me(c), b.listed, b.name, b.country, b.place, b.level, b.link, b.deadline, b.clock, b.note]);
      const papers = await sql<Paper>(`select ${PAPER} from papers where user_id = $1 order by created_at`, [me(c)]);
      const taken = new Set<string>();
      // A certificate for sewing is not the one from the university, so for work the names must agree.
      const byTitle = (kind: ItemKind) => b.level === 'work' && kind === 'certificate';
      for (const [ord, i] of b.items.entries()) {
        let paperId: string | null = null;
        let essayId: string | null = null;
        if (SHELF.has(i.kind)) {
          paperId = papers.find((p) => p.kind === i.kind && !taken.has(p.id) && (!byTitle(i.kind) || p.title === i.title))?.id
            ?? (await sql<{ id: string }>('insert into papers (user_id, kind, title) values ($1, $2, $3) returning id', [me(c), i.kind, i.title]))[0]!.id;
          taken.add(paperId);
        }
        if (i.kind === 'essay') essayId = (await sql<{ id: string }>('insert into essays (user_id, application_id, title) values ($1, $2, $3) returning id', [me(c), a!.id, i.title]))[0]!.id;
        await sql('insert into items (application_id, kind, title, paper_id, essay_id, ord) values ($1, $2, $3, $4, $5, $6)', [a!.id, i.kind, i.title, paperId, essayId, ord]);
      }
      return a!.id;
    });
    return c.json({ id }, 201);
  });
  mine.put('/applications/:id', async (c) => {
    const b = await body(c, AppBody);
    found(await db.sql(
      `update applications set name = $3, country = $4, place = $5, level = $6, link = $7, deadline = $8, clock = $9, note = $10,
         posted_on = case when $11 in ('preparing', 'dropped') then null else coalesce(posted_on, $12) end, stage = $11 where user_id = $1 and id = $2 returning id`,
      [me(c), param(c), b.name, b.country, b.place, b.level, b.link, b.deadline, b.clock, b.note, b.stage, today()]));
    return c.json({ ok: true });
  });
  mine.delete('/applications/:id', async (c) => {
    found(await db.sql('delete from applications where user_id = $1 and id = $2 returning id', [me(c), param(c)]));
    return c.json({ ok: true });
  });

  const own = async (sql: Sql, userId: string, b: { paperId?: string | null; essayId?: string | null; applicationId?: string | null }) => {
    if (b.paperId) found(await sql('select id from papers where user_id = $1 and id = $2', [userId, b.paperId]));
    if (b.essayId) found(await sql('select id from essays where user_id = $1 and id = $2', [userId, b.essayId]));
    if (b.applicationId) found(await sql('select id from applications where user_id = $1 and id = $2', [userId, b.applicationId]));
  };
  mine.post('/applications/:id/items', async (c) => {
    const b = await body(c, ItemBody);
    await own(db.sql, me(c), { ...b, applicationId: param(c) });
    const [x] = await db.sql(
      `insert into items (application_id, kind, title, state, who, paper_id, essay_id, ord)
       values ($1, $2, $3, $4, $5, $6, $7, (select coalesce(max(ord), 0) + 1 from items where application_id = $1)) returning id`, [param(c), b.kind, b.title, b.state, b.who, b.paperId, b.essayId]);
    return c.json(x, 201);
  });
  mine.put('/items/:id', async (c) => {
    const b = await body(c, ItemBody);
    await own(db.sql, me(c), b);
    found(await db.sql(
      `update items i set kind = $3, title = $4, state = $5, who = $6, paper_id = $7, essay_id = $8 from applications a
       where a.id = i.application_id and a.user_id = $1 and i.id = $2 returning i.id`, [me(c), param(c), b.kind, b.title, b.state, b.who, b.paperId, b.essayId]));
    return c.json({ ok: true });
  });
  mine.delete('/items/:id', async (c) => {
    found(await db.sql('delete from items i using applications a where a.id = i.application_id and a.user_id = $1 and i.id = $2 returning i.id', [me(c), param(c)]));
    return c.json({ ok: true });
  });

  // People written to, and money spent, for one application.
  mine.post('/applications/:id/contacts', async (c) => {
    const b = await body(c, ContactBody);
    await own(db.sql, me(c), { applicationId: param(c) });
    return c.json((await db.sql('insert into contacts (application_id, name, place, email, note, state, sent_on) values ($1, $2, $3, $4, $5, $6, $7) returning id', [param(c), b.name, b.place, b.email, b.note, b.state, b.sentOn]))[0], 201);
  });
  mine.put('/contacts/:id', async (c) => {
    const b = await body(c, ContactBody);
    found(await db.sql(
      `update contacts x set name = $3, place = $4, email = $5, note = $6, state = $7, sent_on = $8 from applications a
       where a.id = x.application_id and a.user_id = $1 and x.id = $2 returning x.id`, [me(c), param(c), b.name, b.place, b.email, b.note, b.state, b.sentOn]));
    return c.json({ ok: true });
  });
  mine.post('/applications/:id/costs', async (c) => {
    const b = await body(c, CostBody);
    await own(db.sql, me(c), { applicationId: param(c) });
    return c.json((await db.sql('insert into costs (application_id, title, taka, paid) values ($1, $2, $3, $4) returning id', [param(c), b.title, b.taka, b.paid]))[0], 201);
  });
  mine.put('/costs/:id', async (c) => {
    const b = await body(c, CostBody);
    found(await db.sql('update costs x set title = $3, taka = $4, paid = $5 from applications a where a.id = x.application_id and a.user_id = $1 and x.id = $2 returning x.id', [me(c), param(c), b.title, b.taka, b.paid]));
    return c.json({ ok: true });
  });
  for (const table of ['contacts', 'costs'] as const) mine.delete(`/${table}/:id`, async (c) => {
    found(await db.sql(`delete from ${table} x using applications a where a.id = x.application_id and a.user_id = $1 and x.id = $2 returning x.id`, [me(c), param(c)]));
    return c.json({ ok: true });
  });

  mine.post('/essays', async (c) => {
    const b = await body(c, EssayBody.extend({ copyOf: z.uuid().nullable() }));
    await own(db.sql, me(c), b);
    const from = b.copyOf ? found(await db.sql<{ body: string }>('select body from essays where user_id = $1 and id = $2', [me(c), b.copyOf])).body : '';
    return c.json((await db.sql('insert into essays (user_id, application_id, title, question, max, max_by, body) values ($1, $2, $3, $4, $5, $6, $7) returning id', [me(c), b.applicationId, b.title, b.question, b.max, b.maxBy, from]))[0], 201);
  });
  mine.put('/essays/:id', async (c) => {
    const b = await body(c, EssayBody);
    await own(db.sql, me(c), b);
    found(await db.sql('update essays set application_id = $3, title = $4, question = $5, max = $6, max_by = $7 where user_id = $1 and id = $2 returning id', [me(c), param(c), b.applicationId, b.title, b.question, b.max, b.maxBy]));
    return c.json({ ok: true });
  });
  mine.delete('/essays/:id', async (c) => {
    found(await db.sql('delete from essays where user_id = $1 and id = $2 returning id', [me(c), param(c)]));
    return c.json({ ok: true });
  });
  /**
   * Saves while the person types. `rev` is the text they started from: when another tab or phone saved in between,
   * nothing is overwritten. The text from before a pause of ten minutes, or before a large cut, is kept as a version.
   */
  mine.put('/essays/:id/body', async (c) => {
    const b = await body(c, z.object({ body: z.string().max(100_000), rev: z.number().int(), keepOld: z.boolean().default(false) }));
    return c.json(await db.tx(async (sql) => {
      const e = found(await sql<{ body: string; rev: number; updatedAt: string }>('select body, rev, updated_at as "updatedAt" from essays where user_id = $1 and id = $2 for update', [me(c), param(c)]));
      if (e.body === b.body) return { rev: e.rev };
      if (e.rev !== b.rev) throw new Refusal(409, 'changed_elsewhere');
      const paused = Date.now() - new Date(e.updatedAt).getTime() > 10 * 60_000;
      if (e.body.trim() && (b.keepOld || paused || b.body.length < e.body.length * 0.7)) {
        await sql('insert into versions (essay_id, body) values ($1, $2)', [param(c), e.body]);
        await sql(`delete from versions where essay_id = $1 and id not in (select id from versions where essay_id = $1 order by id desc limit ${KEEP_VERSIONS})`, [param(c)]);
      }
      await sql('update essays set body = $2, rev = rev + 1, updated_at = now() where id = $1', [param(c), b.body]);
      return { rev: e.rev + 1 };
    }));
  });
  mine.get('/essays/:id', async (c) => {
    found(await db.sql('select id from essays where user_id = $1 and id = $2', [me(c), param(c)]));
    return c.json({ versions: await db.sql<Version>('select id, body, at from versions where essay_id = $1 order by id desc', [param(c)]), comments: await commentsOn(param(c)) });
  });
  mine.post('/essays/:id/share', async (c) => {
    const b = await body(c, z.object({ on: z.boolean() }));
    const token = b.on ? randomBytes(15).toString('base64url') : null;
    found(await db.sql('update essays set token = $3 where user_id = $1 and id = $2 returning id', [me(c), param(c), token]));
    return c.json({ token });
  });
  mine.patch('/comments/:id', async (c) => {
    const b = await body(c, z.object({ done: z.boolean() }));
    found(await db.sql('update comments c set done = $3 from essays e where e.id = c.essay_id and e.user_id = $1 and c.id = $2 returning c.id', [me(c), param(c), b.done]));
    return c.json({ ok: true });
  });

  app.route('/mine', mine);
  return app;
}
