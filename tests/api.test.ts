import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { addDays, today } from '../shared/dates.js';
import { NO_PROFILE } from '../shared/check.js';
import { createApp } from '../server/app.js';
import { openDb, type Db } from '../server/db.js';
import { FIRST_JOBS } from '../shared/first-jobs.js';

let db: Db;
let app: ReturnType<typeof createApp>;
beforeAll(async () => { db = await openDb(process.env.TEST_DATABASE_URL ?? ''); app = createApp(db); });
afterAll(() => db.close());

let n = 0;
const run = Date.now().toString(36);
const now = today();
function browser() {
  let cookie = '';
  const ip = `10.2.0.${++n}`;
  const call = async (method: string, path: string, data?: unknown) => {
    const res = await app.request(`http://localhost/api${path}`, {
      method, body: data === undefined ? undefined : JSON.stringify(data),
      headers: { 'content-type': 'application/json', origin: 'http://localhost', cookie, 'x-real-ip': ip },
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0]!;
    return { status: res.status, body: (await res.json()) as any };
  };
  return { get: (p: string) => call('GET', p), post: (p: string, d: unknown = {}) => call('POST', p, d), put: (p: string, d: unknown) => call('PUT', p, d), patch: (p: string, d: unknown) => call('PATCH', p, d), del: (p: string) => call('DELETE', p) };
}
async function student() {
  const b = browser();
  expect((await b.post('/signup', { name: 'Mahin', email: `mahin${n}.${run}@example.com`, password: 'correct horse' })).status).toBe(201);
  return { ...b, look: async () => (await b.get('/mine')).body };
}
const application = (more = {}) => ({ listed: null, name: 'DAAD', country: 'Germany', place: 'TU Dresden', level: 'master', link: '', deadline: addDays(now, 30), clock: '23:59', note: '', items: [] as { kind: string; title: string }[], ...more });
const essay = (more = {}) => ({ applicationId: null, title: 'SOP', question: '', max: 500, maxBy: 'words', copyOf: null, ...more });

describe('applications', () => {
  it('share one passport and get their own text', async () => {
    const s = await student();
    const items = [{ kind: 'passport', title: 'Passport' }, { kind: 'essay', title: 'Letter' }, { kind: 'letter', title: 'Reference' }, { kind: 'letter', title: 'Reference 2' }];
    await s.post('/mine/applications', application({ items }));
    await s.post('/mine/applications', application({ name: 'Chevening', items }));
    const d = await s.look();
    expect(d.papers).toHaveLength(1);
    expect(d.items.filter((i: any) => i.kind === 'passport').map((i: any) => i.paperId)).toEqual([d.papers[0].id, d.papers[0].id]);
    expect(d.essays).toHaveLength(2);
    expect(d.items.filter((i: any) => i.kind === 'letter').every((i: any) => i.paperId === null)).toBe(true);
  });
  it('remember the day they were posted, and forget it when taken back', async () => {
    const s = await student();
    const { body: { id } } = await s.post('/mine/applications', application());
    const { listed, items, ...base } = application();
    const stage = async (x: string) => { await s.put(`/mine/applications/${id}`, { ...base, stage: x }); return (await s.look()).applications[0].postedOn; };
    expect(await stage('posted')).toBe(now);
    expect(await stage('interview')).toBe(now);
    expect(await stage('preparing')).toBe(null);
  });
  it('refuse a link that is not a web address and a scholarship that does not exist', async () => {
    const s = await student();
    expect((await s.post('/mine/applications', application({ link: 'javascript:alert(1)' }))).status).toBe(400);
    expect((await s.post('/mine/applications', application({ listed: 'made-up' }))).status).toBe(400);
  });
  it('leave papers and texts behind when they are deleted', async () => {
    const s = await student();
    const { body: { id } } = await s.post('/mine/applications', application({ items: [{ kind: 'passport', title: 'P' }, { kind: 'essay', title: 'L' }] }));
    await s.del(`/mine/applications/${id}`);
    const d = await s.look();
    expect([d.applications.length, d.items.length, d.papers.length, d.essays.length, d.essays[0].applicationId]).toEqual([0, 0, 1, 1, null]);
  });
});

describe('texts', () => {
  const write = async () => {
    const s = await student();
    const { body: { id } } = await s.post('/mine/essays', essay());
    return { s, id, save: (body: string, rev: number) => s.put(`/mine/essays/${id}/body`, { body, rev }) };
  };
  it('are never overwritten by an old tab', async () => {
    const { save } = await write();
    expect((await save('from the laptop', 1)).body.rev).toBe(2);
    expect((await save('from the phone', 1)).body.error).toBe('changed_elsewhere');
    expect((await save('from the laptop', 1)).body.rev).toBe(2);
  });
  it('keep what was there before a large cut or a long pause', async () => {
    const { s, id, save } = await write();
    await save('a long first draft that took all evening to write', 1);
    await save('a long first draft that took all evening to write!', 2);
    expect((await s.get(`/mine/essays/${id}`)).body.versions).toHaveLength(0);
    await save('oops', 3);
    await db.sql(`update essays set updated_at = now() - interval '11 minutes' where id = $1`, [id]);
    await save('oops, again', 4);
    expect((await s.get(`/mine/essays/${id}`)).body.versions.map((v: any) => v.body)).toEqual(['oops', 'a long first draft that took all evening to write!']);
  });
  it('can be read and commented on with a link, until the link is switched off', async () => {
    const { s, id, save } = await write();
    await save('I want to study weaving.', 1);
    const { token } = (await s.post(`/mine/essays/${id}/share`, { on: true })).body;
    const teacher = browser();
    const seen = (await teacher.get(`/read/${token}`)).body;
    expect(seen).toMatchObject({ body: 'I want to study weaving.', writer: 'Mahin' });
    expect(seen.id).toBeUndefined();
    expect((await teacher.post(`/read/${token}`, { who: 'Rehana', quote: 'weaving', text: 'Why?' })).status).toBe(201);
    const [c] = (await s.get(`/mine/essays/${id}`)).body.comments;
    expect((await s.look()).essays[0].open).toBe(1);
    await s.patch(`/mine/comments/${c.id}`, { done: true });
    expect((await s.look()).essays[0].open).toBe(0);
    await s.post(`/mine/essays/${id}/share`, { on: false });
    expect((await teacher.get(`/read/${token}`)).body.error).toBe('no_text');
  });
  it('can start from a copy', async () => {
    const { s, id, save } = await write();
    await save('My story', 1);
    await s.post('/mine/essays', essay({ title: 'Second', copyOf: id }));
    expect((await s.look()).essays.find((e: any) => e.title === 'Second').body).toBe('My story');
  });
});

describe('people and costs', () => {
  const person = (more = {}) => ({ name: 'Weber', place: 'TU Dresden', email: 'w@example.org', note: '', state: 'sent', sentOn: now, ...more });
  it('belong to one application and go with it', async () => {
    const s = await student();
    const id = (await s.post('/mine/applications', application())).body.id;
    const p = (await s.post(`/mine/applications/${id}/contacts`, person())).body.id;
    const k = (await s.post(`/mine/applications/${id}/costs`, { title: 'IELTS', taka: 25000, paid: false })).body.id;
    expect((await s.put(`/mine/contacts/${p}`, person({ state: 'agreed' }))).status).toBe(200);
    expect((await s.put(`/mine/costs/${k}`, { title: 'IELTS', taka: 26000, paid: true })).status).toBe(200);
    const d = await s.look();
    expect(d.contacts).toMatchObject([{ applicationId: id, state: 'agreed', sentOn: now }]);
    expect(d.costs).toMatchObject([{ applicationId: id, taka: 26000, paid: true }]);
    const other = await student();
    for (const [path, data] of [[`contacts/${p}`, person()], [`costs/${k}`, { title: 'x', taka: 1, paid: true }]] as const) {
      expect((await other.put(`/mine/${path}`, data)).status).toBe(404);
      expect((await other.del(`/mine/${path}`)).status).toBe(404);
    }
    expect((await other.post(`/mine/applications/${id}/contacts`, person())).status).toBe(404);
    expect((await other.post(`/mine/applications/${id}/costs`, { title: 'x', taka: 1, paid: true })).status).toBe(404);
    await s.del(`/mine/costs/${k}`);
    expect((await s.look()).costs).toEqual([]);
    await s.del(`/mine/applications/${id}`);
    expect((await s.look()).contacts).toEqual([]);
  });
  it('refuse a broken email, a negative cost and half a taka', async () => {
    const s = await student();
    const id = (await s.post('/mine/applications', application())).body.id;
    expect((await s.post(`/mine/applications/${id}/contacts`, person({ email: 'weber' }))).status).toBe(400);
    for (const taka of [-1, 1.5]) expect((await s.post(`/mine/applications/${id}/costs`, { title: 'x', taka, paid: false })).status).toBe(400);
  });
});

it('adds the new tables to a desk from before, and keeps what is on it', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'kham-'));
  const old = await openDb('', folder);
  await old.sql('drop table contacts'); await old.sql('drop table costs'); 
  for (const q of ['drop table jobs', 'drop table notices', 'drop table reports', 'drop table fixes', 'drop table settings', 'drop table log', 'drop table cvs', 'alter table users drop column role',
    'alter table applications drop constraint applications_level_check', `alter table applications add constraint applications_level_check check (level in ('bachelor', 'master', 'phd'))`, 'update schema_version set version = 1']) await old.sql(q);
  await old.sql(`insert into users (name, email, password, recovery) values ('Old', 'old@example.com', 'x', 'x')`);
  await old.close();
  const fresh = await openDb('', folder);
  expect(await fresh.sql('select name from users')).toEqual([{ name: 'Old' }]);
  expect(await fresh.sql('select * from contacts')).toEqual([]);
  expect((await fresh.sql<{ version: number }>('select version from schema_version'))[0]!.version).toBe(3);
  expect((await fresh.sql<{ n: number }>('select count(*)::int as n from jobs'))[0]!.n).toBe(FIRST_JOBS.length);
  await fresh.close();
  rmSync(folder, { recursive: true });
});

it('keeps students apart', async () => {
  const [a, b] = [await student(), await student()];
  const app1 = (await a.post('/mine/applications', application({ items: [{ kind: 'passport', title: 'P' }] }))).body.id;
  const text = (await a.post('/mine/essays', essay())).body.id;
  const d = await a.look();
  expect((await b.look()).applications).toEqual([]);
  expect((await b.del(`/mine/applications/${app1}`)).status).toBe(404);
  expect((await b.put(`/mine/essays/${text}/body`, { body: 'x', rev: 1 })).status).toBe(404);
  expect((await b.get(`/mine/essays/${text}`)).status).toBe(404);
  expect((await b.post('/mine/essays', essay({ copyOf: text }))).status).toBe(404);
  expect((await b.post('/mine/essays', essay({ applicationId: app1 }))).status).toBe(404);
  expect((await b.del(`/mine/items/${d.items[0].id}`)).status).toBe(404);
  const own = (await b.post('/mine/applications', application())).body.id;
  expect((await b.post(`/mine/applications/${own}/items`, { kind: 'passport', title: 'P', state: 'todo', who: '', paperId: d.papers[0].id, essayId: null })).status).toBe(404);
  expect((await browser().get('/mine')).status).toBe(401);
});

it('keeps a profile and deletes everything on request', async () => {
  const s = await student();
  expect((await s.put('/mine/profile', { ...NO_PROFILE, bachelor: 4.2 })).status).toBe(400);
  await s.put('/mine/profile', { ...NO_PROFILE, bachelor: 3.5 });
  expect((await s.look()).profile.bachelor).toBe(3.5);
  expect((await s.del('/mine')).status).toBe(200);
  expect((await s.get('/mine')).status).toBe(401);
});

it('opens a full sample desk', async () => {
  const b = browser();
  expect((await b.post('/demo')).status).toBe(201);
  const d = (await b.get('/mine')).body;
  expect(d.applications).toHaveLength(4);
  expect(d.papers).toHaveLength(7);
  expect([d.contacts.length, d.costs.length]).toEqual([2, 3]);
});
