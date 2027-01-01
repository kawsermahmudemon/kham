/**
 * Some government sites send their own certificate but forget the one between it and the root. Browsers fetch the missing one
 * from the address written in the certificate; Node does not. This does the same, and then checks the whole chain up to a
 * trusted root as usual. Nothing is accepted that a browser would refuse.
 */
import { X509Certificate } from 'node:crypto';
import { get } from 'node:https';
import { connect, rootCertificates } from 'node:tls';

const LIMIT = 2_000_000;
const WAIT = 20_000;

/** Only the address of the missing certificate is read from this first, unchecked connection. */
function issuerOf(host: string, port: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const s = connect({ host, port, servername: host, rejectUnauthorized: false, timeout: WAIT }, () => {
      const at = (s.getPeerCertificate().infoAccess as Record<string, string[] | undefined> | undefined)?.['CA Issuers - URI']?.[0];
      s.destroy();
      if (at && /^http:\/\//.test(at)) resolve(at); else reject(new Error('The certificate does not say who issued it'));
    });
    s.on('timeout', () => s.destroy(new Error('timeout'))).on('error', reject);
  });
}

export async function readWithChain(url: string, headers: Record<string, string>, roots: readonly string[] = rootCertificates): Promise<string> {
  const { hostname, port } = new URL(url);
  const res = await fetch(await issuerOf(hostname, Number(port) || 443), { signal: AbortSignal.timeout(WAIT) });
  if (!res.ok) throw new Error(`The missing certificate: ${res.status}`);
  const between = new X509Certificate(Buffer.from(await res.arrayBuffer()));
  if (!between.ca) throw new Error('The missing certificate is not an authority');
  return new Promise((resolve, reject) => {
    const req = get(url, { headers, ca: [...roots, between.toString()], timeout: WAIT }, (r) => {
      if (r.statusCode !== 200) { r.resume(); reject(new Error(`${r.statusCode}`)); return; }
      const parts: Buffer[] = [];
      let size = 0;
      r.on('data', (b: Buffer) => { size += b.length; if (size > LIMIT) req.destroy(new Error('too long')); else parts.push(b); }).on('end', () => resolve(Buffer.concat(parts).toString('utf8'))).on('error', reject);
    });
    req.on('timeout', () => req.destroy(new Error('timeout'))).on('error', reject);
  });
}
