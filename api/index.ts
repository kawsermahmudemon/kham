/** The same server as a Vercel function. vercel.json sends every /api address here. */
import { createApp } from '../server/app.js';
import { openDb } from '../server/db.js';

let app: Promise<ReturnType<typeof createApp>> | undefined;

async function handle(request: Request): Promise<Response> {
  if (!process.env.DATABASE_URL) return Response.json({ error: 'no_database' }, { status: 503 });
  app ??= openDb().then(createApp);
  try {
    return await (await app).fetch(request);
  } catch (e) {
    app = undefined;
    console.error(e);
    return Response.json({ error: 'server' }, { status: 500 });
  }
}

export default { fetch: handle };
