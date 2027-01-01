import { afterAll, beforeAll, expect, it } from 'vitest';
import { createApp } from '../server/app.js';
import { openDb, type Db } from '../server/db.js';
import { fetchNotices } from '../server/notices.js';
import { FIRST_JOBS } from '../shared/first-jobs.js';
import { addDays, today } from '../shared/dates.js';

const KEY = 'an-owner-key-for-the-tests';
let db: Db;
let app: ReturnType<typeof createApp>;
beforeAll(async () => { process.env.OWNER_KEY = KEY; process.env.CRON_SECRET = 'clock'; db = await openDb(process.env.TEST_DATABASE_URL ?? ''); await db.sql(`update users set role = 'member'`); app = createApp(db); });
afterAll(() => db.close());
const run = Date.now().toString(36);
let n = 0;
async function person(name: string) {
  let cookie = '';
  const ip = `10.9.0.${++n}`;
  const call = async (method: string, path: string, data?: unknown, more: Record<string, string> = {}) => {
    const res = await app.request(`http://localhost/api${path}`, { method, body: data === undefined ? undefined : JSON.stringify(data), headers: { 'content-type': 'application/json', origin: 'http://localhost', cookie, 'x-real-ip': ip, ...more } });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0]!;
    return { status: res.status, body: (await res.json()) as any, cache: res.headers.get('cache-control') };
  };
  const email = `${name.toLowerCase()}.${run}@example.com`;
  await call('POST', '/signup', { name, email, password: 'correct horse' });
  return { email, call };
}
const job = (more = {}) => ({ ...FIRST_JOBS[0]!, employer: `Test ${run}`, days: [addDays(today(), 3)], checked: today(), ...more });

it('opens the office with the key once, and to nobody else', async () => {
  const [a, b] = [await person('Owner'), await person('Visitor')];
  expect((await b.call('GET', '/admin')).status).toBe(404);
  expect((await b.call('POST', '/admin/jobs', { state: 'live', data: job() })).status).toBe(404);
  expect((await a.call('POST', '/admin/claim', { key: 'wrong-key-wrong-key' })).body.error).toBe('bad_key');
  expect((await a.call('POST', '/admin/claim', { key: KEY })).status).toBe(200);
  expect((await b.call('POST', '/admin/claim', { key: KEY })).body.error).toBe('bad_key');
  expect((await a.call('GET', '/mine')).body.user.role).toBe('owner');

  // An editor may keep the jobs, but not choose people or the name of the site.
  expect((await a.call('PUT', '/admin/helpers', { email: b.email, role: 'editor' })).status).toBe(200);
  expect((await b.call('GET', '/admin')).status).toBe(200);
  expect((await b.call('GET', '/admin')).body.helpers).toEqual([]);
  expect((await b.call('PUT', '/admin/helpers', { email: b.email, role: 'owner' })).body.error).toBe('owner_only');
  expect((await b.call('PUT', '/admin/settings', {})).body.error).toBe('owner_only');
  expect((await a.call('PUT', '/admin/helpers', { email: a.email, role: 'member' })).body.error).toBe('last_owner');
  expect((await a.call('PUT', '/admin/helpers', { email: 'nobody@example.com', role: 'editor' })).body.error).toBe('no_such_person');

  // A draft stays inside. Live, it is public; the page that lists it can be kept near the visitor.
  const { id } = (await b.call('POST', '/admin/jobs', { state: 'draft', data: job() })).body;
  const site = async () => (await b.call('GET', '/site')).body.jobs.find((j: { id: string }) => j.id === id);
  expect(await site()).toBeUndefined();
  expect((await b.call('PUT', `/admin/jobs/${id}`, { state: 'live', data: job({ checked: '2026-12-01' }) })).status).toBe(200);
  expect(await site()).toMatchObject({ employer: `Test ${run}`, checked: '2026-12-01' });
  await b.call('POST', `/admin/jobs/${id}/checked`, {});
  expect((await site()).checked).toBe(today());
  expect((await b.call('GET', '/site')).cache).toContain('s-maxage');
  expect((await b.call('GET', '/mine')).cache).toBe('no-store');

  // Anyone can take it into an envelope, and the envelope outlives it.
  const c = await person('Worker');
  const env = { listed: `j:${id}`, name: 'Sewing', country: 'Jordan', place: 'X', level: 'work', link: '', deadline: null, clock: '23:59', note: '', items: [{ kind: 'passport', title: 'Passport' }, { kind: 'certificate', title: 'Sewing certificate' }, { kind: 'visa', title: 'Visa' }] };
  expect((await c.call('POST', '/mine/applications', env)).status).toBe(201);
  expect((await c.call('POST', '/mine/applications', { ...env, listed: 'w:jordan' })).status).toBe(201);
  for (const listed of ['w:nowhere', 'j:not-an-id', `j:${'0'.repeat(8)}-0000-4000-8000-${'0'.repeat(12)}`]) expect((await c.call('POST', '/mine/applications', { ...env, listed })).status).toBe(400);
  const papers = (await c.call('GET', '/mine')).body.papers.map((p: { title: string }) => p.title).sort();
  expect(papers).toEqual(['Passport', 'Sewing certificate']);
  expect((await b.call('DELETE', `/admin/jobs/${id}`)).status).toBe(200);
  expect((await c.call('GET', '/mine')).body.applications).toHaveLength(2);

  // Corrections, settings, reports and the log.
  expect((await b.call('PUT', '/admin/fixes/w:jordan', { note: { bn: 'নতুন', en: '' } })).status).toBe(200);
  expect((await b.call('PUT', '/admin/fixes/nothing', { note: { bn: 'x', en: '' } })).status).toBe(404);
  expect((await a.call('PUT', '/admin/settings', { name: { bn: 'পথ', en: 'Path' }, rates: { SAR: 34 } })).status).toBe(200);
  const s = (await c.call('GET', '/site')).body;
  expect(s.fixes['w:jordan'].note.bn).toBe('নতুন');
  expect(s.settings).toMatchObject({ name: { en: 'Path' }, rates: { SAR: 34 }, email: '' });
  expect((await c.call('POST', '/reports', { about: 'w:jordan', kind: 'scam', text: 'They want cash' })).status).toBe(201);
  const office = (await b.call('GET', '/admin')).body;
  expect(office.reports.some((r: { text: string }) => r.text === 'They want cash')).toBe(true);
  expect(office.log.map((l: { did: string }) => l.did)).toEqual(expect.arrayContaining(['claimed', 'role_editor', 'job_added', 'job_checked', 'job_removed', 'fixed', 'settings']));
  await b.call('DELETE', '/admin/fixes/w:jordan');
  await a.call('PUT', '/admin/settings', {});
});

it('keeps the board from the clock only, and marks what is new', async () => {
  const v = await person('Clock');
  expect((await v.call('GET', '/cron/notices')).status).toBe(404);
  expect((await v.call('GET', '/cron/notices', undefined, { authorization: 'Bearer wrong' })).status).toBe(404);
  const page = (title: string, day: string) => (async () => new Response(`<table><tr><td data-column="title">${title}</td><td data-column="publish_date">${day}</td><td><a href="/pages/reports/t${run}">x</a></td></tr></table>`)) as unknown as typeof fetch;
  expect(await fetchNotices(db, page('One', '২৮-১২-২০২৬'))).toEqual({ seen: 1, added: 1 });
  await db.sql('update notices set handled = true where link like $1', [`%t${run}`]);
  expect(await fetchNotices(db, page('One', '২৮-১২-২০২৬'))).toEqual({ seen: 1, added: 0 });
  const handled = async () => (await db.sql<{ handled: boolean }>('select handled from notices where link like $1', [`%t${run}`]))[0]!.handled;
  expect(await handled()).toBe(true);
  // BOESL puts new companies on the same page with a new date, so it must come back as new.
  await fetchNotices(db, page('One, more', '২৯-১২-২০২৬'));
  expect(await handled()).toBe(false);
  await expect(fetchNotices(db, (async () => new Response('<p>down</p>')) as unknown as typeof fetch)).rejects.toMatchObject({ code: 'board_changed' });
  await expect(fetchNotices(db, (async () => { throw new Error('no'); }) as unknown as typeof fetch)).rejects.toMatchObject({ code: 'board_closed' });
});

it('gives people their CV and everything about them, and takes it all away', async () => {
  const p = await person('Data');
  expect((await p.call('PUT', '/mine/cv', { name: 'Mst. Data', work: [{ role: 'Operator' }] })).status).toBe(200);
  expect((await p.call('GET', '/mine')).body.cv).toMatchObject({ name: 'Mst. Data', work: [{ role: 'Operator', did: '' }] });
  const all = (await p.call('GET', '/mine/export')).body;
  expect(all.user.email).toBe(p.email);
  expect(JSON.stringify(all)).not.toMatch(/password|recovery|token"/);
  await p.call('DELETE', '/mine');
  expect(await db.sql(`select * from cvs where data->>'name' = 'Mst. Data'`)).toEqual([]);
});

it('lets one address report only a few times an hour', async () => {
  const p = await person('Loud');
  const codes = [];
  for (let i = 0; i < 7; i++) codes.push((await p.call('POST', '/reports', { about: 'site', kind: 'other', text: 'hello' })).status);
  expect(codes).toEqual([201, 201, 201, 201, 201, 201, 429]);
});
