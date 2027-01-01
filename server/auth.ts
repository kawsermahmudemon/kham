import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { Db, Sql } from './db.js';
import { Refusal } from './http.js';

const derive = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const COOKIE = 'kham';
const SESSION_DAYS = 60;

export type Role = 'member' | 'editor' | 'owner';
export interface User { id: string; name: string; email: string; demo: boolean; role: Role }

export async function hash(secret: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString('base64')}.${(await derive(secret, salt, 32)).toString('base64')}`;
}

export async function matches(secret: string, stored: string): Promise<boolean> {
  const [salt, key] = stored.split('.').map((p) => Buffer.from(p, 'base64')) as [Buffer, Buffer];
  return timingSafeEqual(await derive(secret, salt, 32), key);
}

/** Letters and digits that are hard to mistake for one another when read aloud. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const code = (length: number): string =>
  Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

/** Only a digest is stored, so a copy of the database does not open anyone's account. */
const digest = (token: string) => createHash('sha256').update(token).digest('hex');

export async function signIn(c: Context, sql: Sql, userId: string): Promise<void> {
  const token = randomBytes(32).toString('base64url');
  await sql(`insert into sessions values ($1, $2, now() + $3 * interval '1 day')`, [digest(token), userId, SESSION_DAYS]);
  setCookie(c, COOKIE, token, {
    httpOnly: true, sameSite: 'Lax', path: '/', maxAge: SESSION_DAYS * 86400,
    secure: new URL(c.req.url).protocol === 'https:' || c.req.header('x-forwarded-proto') === 'https',
  });
}

export async function signOut(c: Context, sql: Sql): Promise<void> {
  const token = getCookie(c, COOKIE);
  if (token) await sql('delete from sessions where token = $1', [digest(token)]);
  deleteCookie(c, COOKIE, { path: '/' });
}

export async function currentUser(c: Context, sql: Sql): Promise<User | null> {
  const token = getCookie(c, COOKIE);
  if (!token) return null;
  const [user] = await sql<User>(
    `select u.id, u.name, u.email, u.demo, u.role from sessions s join users u on u.id = s.user_id
     where s.token = $1 and s.expires_at > now()`, [digest(token)]);
  return user ?? null;
}

/** Counted in the database because several copies of the server can run at once. */
export async function limit(db: Db, key: string, max: number, minutes: number): Promise<void> {
  const slot = Math.floor(Date.now() / (minutes * 60_000));
  const [row] = await db.sql<{ count: number }>(
    `insert into attempts (key, slot) values ($1, $2)
     on conflict (key, slot) do update set count = attempts.count + 1 returning count`, [`${key}/${minutes}`, slot]);
  if (slot % 20 === 0) await db.sql('delete from attempts where key = $1 and slot < $2', [`${key}/${minutes}`, slot]);
  if (row!.count > max) throw new Refusal(429, 'too_many');
}

export const address = (c: Context): string =>
  c.req.header('x-real-ip') ?? c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
