import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer as http, type Server } from 'node:http';
import { createServer as https } from 'node:https';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { readWithChain } from '../server/chain.js';

// A root, an authority under it, and a site that sends only its own certificate.
const dir = mkdtempSync(join(tmpdir(), 'chain-'));
const file = (n: string) => join(dir, n);
const ssl = (...a: string[]) => execFileSync('openssl', a, { cwd: dir, stdio: 'pipe' });
let plain: Server; let site: ReturnType<typeof https>; let url: string;
const listen = (s: Server | ReturnType<typeof https>) => new Promise<number>((r) => s.listen(0, '127.0.0.1', () => r((s.address() as AddressInfo).port)));
beforeAll(async () => {
  plain = http((_, res) => res.end(readFileSync(file('mid.der'))));
  const at = await listen(plain);
  const key = (n: string) => ['-newkey', 'rsa:2048', '-nodes', '-keyout', `${n}.key`];
  ssl('req', '-x509', ...key('root'), '-out', 'root.pem', '-subj', '/CN=Root', '-days', '2', '-addext', 'basicConstraints=critical,CA:TRUE');
  ssl('req', ...key('mid'), '-out', 'mid.csr', '-subj', '/CN=Middle');
  writeFileSync(file('mid.ext'), 'basicConstraints=critical,CA:TRUE\n');
  ssl('x509', '-req', '-in', 'mid.csr', '-CA', 'root.pem', '-CAkey', 'root.key', '-CAcreateserial', '-out', 'mid.pem', '-days', '2', '-extfile', 'mid.ext');
  ssl('x509', '-in', 'mid.pem', '-outform', 'DER', '-out', 'mid.der');
  ssl('req', ...key('site'), '-out', 'site.csr', '-subj', '/CN=localhost');
  writeFileSync(file('site.ext'), `subjectAltName=DNS:localhost\nauthorityInfoAccess=caIssuers;URI:http://127.0.0.1:${at}/mid.der\n`);
  ssl('x509', '-req', '-in', 'site.csr', '-CA', 'mid.pem', '-CAkey', 'mid.key', '-CAcreateserial', '-out', 'site.pem', '-days', '2', '-extfile', 'site.ext');
  site = https({ key: readFileSync(file('site.key')), cert: readFileSync(file('site.pem')) }, (_, res) => res.end('নোটিশ'));
  url = `https://localhost:${await listen(site)}/`;
}, 30_000);
afterAll(() => { plain.close(); site.close(); rmSync(dir, { recursive: true }); });

it('finds the missing certificate and reads the page', async () => {
  await expect(fetch(url)).rejects.toMatchObject({ cause: { code: 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' } });
  expect(await readWithChain(url, {}, [readFileSync(file('root.pem'), 'utf8')])).toBe('নোটিশ');
});
it('still refuses a chain that does not end at a trusted root', async () => {
  await expect(readWithChain(url, {})).rejects.toThrow(/certificate/);
});
