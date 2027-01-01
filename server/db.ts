/**
 * One small interface over two databases: a real PostgreSQL server when DATABASE_URL is set, and
 * PGlite (PostgreSQL compiled to WebAssembly) in a local folder when it is not. Both run the same SQL.
 */
import { mkdirSync } from 'node:fs';
import { FIRST_JOBS } from '../shared/first-jobs.js';
import { lastDay } from '../shared/jobs.js';

export type Row = Record<string, unknown>;
export interface Sql {
  <T = Row>(text: string, params?: unknown[]): Promise<T[]>;
}
export interface Db {
  sql: Sql;
  tx<T>(run: (sql: Sql) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

const MIGRATIONS: string[][] = [
  [
    `create table users (
      id uuid primary key default gen_random_uuid(),
      name text not null,
      email text not null unique,
      password text not null,
      recovery text not null,
      demo boolean not null default false,
      created_at timestamptz not null default now())`,
    `create table sessions (
      token text primary key,
      user_id uuid not null references users on delete cascade,
      expires_at timestamptz not null)`,
    `create table attempts (
      key text not null, slot bigint not null, count int not null default 1,
      primary key (key, slot))`,
    `create table profiles (
      user_id uuid primary key references users on delete cascade,
      data jsonb not null)`,
    `create table papers (
      id uuid primary key default gen_random_uuid(),
      user_id uuid not null references users on delete cascade,
      kind text not null,
      title text not null,
      state text not null default 'todo' check (state in ('todo', 'waiting', 'ready')),
      expires text,
      note text not null default '',
      created_at timestamptz not null default now())`,
    `create table applications (
      id uuid primary key default gen_random_uuid(),
      user_id uuid not null references users on delete cascade,
      listed text,
      name text not null,
      country text not null default '',
      place text not null default '',
      level text not null check (level in ('bachelor', 'master', 'phd')),
      link text not null default '',
      deadline text,
      clock text not null default '23:59',
      stage text not null default 'preparing' check (stage in ('preparing', 'posted', 'interview', 'won', 'lost', 'dropped')),
      posted_on text,
      note text not null default '',
      created_at timestamptz not null default now())`,
    `create index applications_of on applications (user_id)`,
    `create table essays (
      id uuid primary key default gen_random_uuid(),
      user_id uuid not null references users on delete cascade,
      application_id uuid references applications on delete set null,
      title text not null,
      question text not null default '',
      max int not null default 0 check (max >= 0),
      max_by text not null default 'words' check (max_by in ('words', 'letters')),
      body text not null default '',
      rev int not null default 1,
      token text unique,
      updated_at timestamptz not null default now())`,
    `create index essays_of on essays (user_id)`,
    `create table items (
      id uuid primary key default gen_random_uuid(),
      application_id uuid not null references applications on delete cascade,
      kind text not null,
      title text not null,
      state text not null default 'todo' check (state in ('todo', 'waiting', 'ready')),
      who text not null default '',
      paper_id uuid references papers on delete set null,
      essay_id uuid references essays on delete set null,
      ord int not null default 0)`,
    `create index items_of on items (application_id)`,
    `create table versions (
      id bigint generated always as identity primary key,
      essay_id uuid not null references essays on delete cascade,
      body text not null,
      at timestamptz not null default now())`,
    `create index versions_of on versions (essay_id, id desc)`,
    `create table comments (
      id uuid primary key default gen_random_uuid(),
      essay_id uuid not null references essays on delete cascade,
      who text not null,
      quote text not null default '',
      text text not null,
      done boolean not null default false,
      at timestamptz not null default now())`,
  ],
  [
    `create table contacts (
      id uuid primary key default gen_random_uuid(),
      application_id uuid not null references applications on delete cascade,
      name text not null,
      place text not null default '',
      email text not null default '',
      note text not null default '',
      state text not null default 'draft' check (state in ('draft', 'sent', 'replied', 'agreed', 'declined')),
      sent_on text,
      created_at timestamptz not null default now())`,
    `create index contacts_of on contacts (application_id)`,
    `create table costs (
      id uuid primary key default gen_random_uuid(),
      application_id uuid not null references applications on delete cascade,
      title text not null,
      taka int not null check (taka >= 0),
      paid boolean not null default false,
      created_at timestamptz not null default now())`,
    `create index costs_of on costs (application_id)`,
  ],
  [
    `alter table applications drop constraint applications_level_check`,
    `alter table applications add constraint applications_level_check check (level in ('bachelor', 'master', 'phd', 'work'))`,
    `alter table users add column role text not null default 'member' check (role in ('member', 'editor', 'owner'))`,
    `create table jobs (
      id uuid primary key default gen_random_uuid(),
      state text not null default 'draft' check (state in ('draft', 'live', 'closed')),
      data jsonb not null,
      last_day text,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now())`,
    `create index jobs_live on jobs (state, last_day)`,
    `create table notices (
      link text primary key,
      title text not null,
      day text not null,
      handled boolean not null default false,
      found_at timestamptz not null default now())`,
    `create table reports (
      id uuid primary key default gen_random_uuid(),
      about text not null,
      kind text not null check (kind in ('wrong', 'over', 'scam', 'other')),
      text text not null,
      contact text not null default '',
      done boolean not null default false,
      at timestamptz not null default now())`,
    `create table fixes (
      about text primary key,
      data jsonb not null,
      updated_at timestamptz not null default now())`,
    `create table settings (
      one boolean primary key default true check (one),
      data jsonb not null)`,
    `create table log (
      id bigint generated always as identity primary key,
      at timestamptz not null default now(),
      who text not null,
      did text not null,
      about text not null default '')`,
    `create table cvs (
      user_id uuid primary key references users on delete cascade,
      data jsonb not null)`,
  ],
];

async function migrate(db: Db): Promise<void> {
  await db.tx(async (sql) => {
    // Two servers starting together must not both create the tables.
    await sql('select pg_advisory_xact_lock(727004)');
    await sql('create table if not exists schema_version (version int not null)');
    const [row] = await sql<{ version: number }>('select version from schema_version');
    const from = row?.version ?? 0;
    for (const step of MIGRATIONS.slice(from)) for (const statement of step) await sql(statement);
    if (from < 3) for (const j of FIRST_JOBS) await sql(`insert into jobs (state, data, last_day) values ('live', $1, $2)`, [JSON.stringify(j), lastDay(j)]);
    if (!row) await sql('insert into schema_version values ($1)', [MIGRATIONS.length]);
    else if (from < MIGRATIONS.length) await sql('update schema_version set version = $1', [MIGRATIONS.length]);
  });
}

export async function openDb(url = process.env.DATABASE_URL, folder?: string): Promise<Db> {
  const db = url ? await openServer(url) : await openLocal(folder);
  await migrate(db);
  return db;
}

async function openServer(url: string): Promise<Db> {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 });
  // An idle connection dropped by the database must not stop the program.
  pool.on('error', (e) => console.error('Database connection lost:', e.message));
  const on = (c: { query: (t: string, p?: unknown[]) => Promise<{ rows: unknown[] }> }): Sql =>
    async <T>(text: string, params?: unknown[]) => (await c.query(text, params)).rows as T[];
  return {
    sql: on(pool),
    async tx(run) {
      const client = await pool.connect();
      try {
        await client.query('begin');
        const out = await run(on(client));
        await client.query('commit');
        return out;
      } catch (e) {
        await client.query('rollback').catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

async function openLocal(folder?: string): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite');
  if (folder) mkdirSync(folder, { recursive: true });
  const lite = await PGlite.create(folder);
  const on = (c: { query: (t: string, p?: unknown[]) => Promise<{ rows: unknown[] }> }): Sql =>
    async <T>(text: string, params?: unknown[]) => (await c.query(text, params)).rows as T[];
  return {
    sql: on(lite),
    tx: (run) => lite.transaction((t) => run(on(t))) as ReturnType<typeof run>,
    close: () => lite.close(),
  };
}
