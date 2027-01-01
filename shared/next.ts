/** What to do next, from everything on the desk. The nearest date comes first. */
import { byId } from './catalogue.js';
import { routeById } from './routes.js';
import { isReady, type ContactState, type ItemKind, type Stage, type State } from './check.js';
import { addDays, type Day } from './dates.js';

interface Desk {
  today: Day;
  papers: { id: string; title: string; state: State; expires: Day | null }[];
  applications: { id: string; listed: string | null; name: string; deadline: Day | null; stage: Stage }[];
  items: { id: string; applicationId: string; kind: ItemKind; title: string; state: State; who: string; paperId: string | null }[];
  contacts: { id: string; applicationId: string; name: string; state: ContactState; sentOn: Day | null }[];
}
export type Next =
  /** A paper that runs out before an application needs it. */
  | { do: 'renew'; day: Day; what: string; for: string; go: string }
  | { do: 'finish'; day: Day; left: number; for: string; go: string }
  /** A reference promised but not here three weeks before the deadline. */
  | { do: 'remind'; day: Day; what: string; for: string; go: string }
  | { do: 'again'; day: Day; what: string; for: string; go: string }
  | { do: 'later'; day: Day; what: { bn: string; en: string }; for: string; go: string };

/** Professors get many emails. One more after ten days is polite; earlier is not. */
const WAIT = 10;
export function nextUp(d: Desk, most = 5): Next[] {
  const out: Next[] = [];
  const open = d.applications.filter((a) => a.stage === 'preparing' && a.deadline && a.deadline >= d.today);
  const renewed = new Set<string>();
  for (const a of open) {
    const go = `/a/${a.id}`;
    const day = a.deadline!;
    const items = d.items.filter((i) => i.applicationId === a.id);
    const paperOf = (i: (typeof items)[number]) => d.papers.find((p) => p.id === i.paperId) ?? null;
    const left = items.filter((i) => !isReady({ state: i.state, paper: paperOf(i) }, day, d.today));
    if (left.length && day <= addDays(d.today, 45)) out.push({ do: 'finish', day, left: left.length, for: a.name, go });
    for (const i of left) {
      const p = paperOf(i);
      if (p?.state === 'ready' && p.expires && !renewed.has(p.id)) { renewed.add(p.id); out.push({ do: 'renew', day: p.expires, what: p.title, for: a.name, go: '/papers' }); }
      if (i.kind === 'letter' && i.state === 'waiting' && day <= addDays(d.today, 35)) out.push({ do: 'remind', day: addDays(day, -21) < d.today ? d.today : addDays(day, -21), what: i.who || i.title, for: a.name, go });
    }
  }
  for (const a of d.applications.filter((x) => x.stage === 'preparing' || x.stage === 'posted' || x.stage === 'interview')) {
    for (const c of d.contacts) if (c.applicationId === a.id && c.state === 'sent' && c.sentOn && addDays(c.sentOn, WAIT) <= d.today) out.push({ do: 'again', day: d.today, what: c.name, for: a.name, go: `/a/${a.id}` });
    for (const l of byId(a.listed)?.later ?? (a.listed?.startsWith('w:') ? routeById(a.listed.slice(2))?.days : undefined) ?? []) if (l.day >= d.today && l.day <= addDays(d.today, 60)) out.push({ do: 'later', day: l.day, what: l.what, for: a.name, go: `/a/${a.id}` });
  }
  return out.sort((a, b) => a.day.localeCompare(b.day)).slice(0, most);
}
