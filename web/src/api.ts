import type { Application, Comment, Contact, Cost, Essay, Item, Paper, Version } from '../../server/app.js';
import type { Profile } from '../../shared/check.js';
import type { Cv } from '../../shared/cv.js';

export type { Application, Comment, Contact, Cost, Essay, Item, Paper, Profile, Version };
export interface Data {
  user: { id: string; name: string; email: string; demo: boolean; role: 'member' | 'editor' | 'owner' }; today: string; profile: Profile;
  papers: Paper[]; applications: Application[]; items: Item[]; essays: Essay[]; contacts: Contact[]; costs: Cost[]; cv: Cv;
}

export class ApiError extends Error {
  constructor(readonly code: string) { super(code); }
}

export async function api<T = { ok: true }>(method: string, path: string, data?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { method, headers: { 'content-type': 'application/json' }, body: data === undefined ? undefined : JSON.stringify(data) });
  } catch {
    throw new ApiError('offline');
  }
  const json = (await res.json().catch(() => ({ error: 'server' }))) as T & { error?: string };
  if (!res.ok) throw new ApiError(json.error ?? 'server');
  return json;
}
