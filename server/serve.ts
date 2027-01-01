import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { createApp } from './app.js';
import { openDb } from './db.js';

const db = await openDb(process.env.DATABASE_URL, '.data/kham');
const app = new Hono();
app.route('/', createApp(db));
app.use(serveStatic({ root: './dist' }));
app.get('*', serveStatic({ path: './dist/index.html' }));

const port = Number(process.env.PORT ?? 8787);
const server = serve({ fetch: app.fetch, port }, () => console.log(`Kham is running at http://localhost:${port}`));
const stop = () => server.close(() => void db.close().then(() => process.exit(0)));
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
