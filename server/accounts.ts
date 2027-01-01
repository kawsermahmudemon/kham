import type { Context, Hono } from 'hono';
import { z } from 'zod';
import { address, code, currentUser, hash, limit, matches, signIn, signOut, type User } from './auth.js';
import type { Db } from './db.js';
import { createDemo, removeOldDemos } from './demo.js';
import { body, Refusal } from './http.js';

const name = z.string().trim().min(1).max(60);
const email = z.string().trim().toLowerCase().max(200).pipe(z.email());
const password = z.string().min(8).max(200);
const Signup = z.object({ name, email, password });
const Login = z.object({ email, password: z.string().max(200) });
const Recover = z.object({ email, recovery: z.string().trim().max(40), password });
const unique = (e: unknown) => (e as { code?: string }).code === '23505';

/** Signing up, in and out, and the sample desk. Returns the check that guards everything else. */
export function accounts<V extends { user: User }>(app: Hono<{ Variables: V }>, db: Db) {
  app.post('/signup', async (c) => {
    await limit(db, `signup/${address(c)}`, 10, 60);
    const b = await body(c, Signup);
    const recovery = code(12);
    try {
      const [user] = await db.sql<{ id: string }>(
        'insert into users (name, email, password, recovery) values ($1, $2, $3, $4) returning id',
        [b.name, b.email, await hash(b.password), await hash(recovery)]);
      await signIn(c, db.sql, user!.id);
      return c.json({ recovery }, 201);
    } catch (e) {
      if (unique(e)) throw new Refusal(409, 'email_taken');
      throw e;
    }
  });

  app.post('/login', async (c) => {
    const b = await body(c, Login);
    await limit(db, `login/${address(c)}`, 30, 15);
    await limit(db, `login/${b.email}`, 10, 15);
    const [u] = await db.sql<{ id: string; password: string }>('select id, password from users where email = $1', [b.email]);
    // The same work is done for an unknown address, so the answer time gives nothing away.
    const ok = await matches(b.password, u?.password ?? (await hash('nobody')));
    if (!u || !ok) throw new Refusal(401, 'bad_login');
    await signIn(c, db.sql, u.id);
    return c.json({ ok: true });
  });

  app.post('/recover', async (c) => {
    const b = await body(c, Recover);
    await limit(db, `recover/${address(c)}`, 10, 60);
    await limit(db, `recover/${b.email}`, 5, 60);
    const [u] = await db.sql<{ id: string; recovery: string }>('select id, recovery from users where email = $1', [b.email]);
    const given = b.recovery.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const ok = await matches(given, u?.recovery ?? (await hash('nobody')));
    if (!u || !ok) throw new Refusal(401, 'bad_recovery');
    const recovery = code(12);
    const [pw, rec] = [await hash(b.password), await hash(recovery)];
    await db.tx(async (sql) => {
      await sql('update users set password = $2, recovery = $3 where id = $1', [u.id, pw, rec]);
      await sql('delete from sessions where user_id = $1', [u.id]);
    });
    await signIn(c, db.sql, u.id);
    return c.json({ recovery });
  });

  app.post('/logout', async (c) => { await signOut(c, db.sql); return c.json({ ok: true }); });

  app.post('/demo', async (c) => {
    await limit(db, `demo/${address(c)}`, 12, 60);
    await removeOldDemos(db);
    const userId = await createDemo(db);
    await signIn(c, db.sql, userId);
    return c.json({ ok: true }, 201);
  });

  return async (c: Context<{ Variables: V }>, next: () => Promise<void>) => {
    const user = await currentUser(c, db.sql);
    if (!user) throw new Refusal(401, 'signed_out');
    c.set('user', user);
    await next();
  };
}
