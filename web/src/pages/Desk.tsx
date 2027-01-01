import { lazy, Suspense, useEffect, useState } from 'react';
import { addDays, daysTo } from '../../../shared/dates.js';
import { AIMS, ITEM_KINDS, isReady, STAGES, STATES, type Aim, type ItemKind, type Stage, type State } from '../../../shared/check.js';
import { api, type Application, type Data, type Item } from '../api.js';
import type { Shell } from '../App.js';
import { Bar, modeOf } from '../Bar.js';
import { Envelope, Stamp, type EnvelopeProps } from '../Envelope.js';
import { saveDeadlines } from '../files.js';
import { useI18n, type I18n } from '../i18n.js';
import { byId, clockOf } from '../../../shared/catalogue.js';
import { guideFor } from '../../../shared/guide.js';
import { nextUp } from '../../../shared/next.js';
import { Confirm, Field, Form, Icon, Sheet, Tabs, useAction } from '../ui.js';
import { MePage } from './Me.js';
import { Papers } from './Papers.js';
import { Costs, People, Practise } from './Extras.js';
import { OpenPage } from './Public.js';
import { Go, GuideText } from './Scholarships.js';
import { Write } from './Write.js';

export interface PageProps {
  d: Data; shell: Shell; busy: boolean;
  /** Sends a change, then shows the fresh page. True when it worked. */
  send: (method: string, path: string, data?: unknown, done?: string) => Promise<boolean>;
}
const Office = lazy(() => import('./Office.js').then((m) => ({ default: m.Office })));
/** Where the full page of something in an envelope is: a scholarship, a way (w:) or a vacancy (j:). */
const pageOf = (listed: string) => (listed.startsWith('w:') ? `/w/${listed.slice(2)}` : listed.startsWith('j:') ? `/j/${listed.slice(2)}` : `/s/${listed}`);

/** The state an item really has: a shelf paper decides for itself, and an early end date sets it back. */
export function stateOf(d: Data, i: Item, deadline: string | null): { state: State; early: string | null } {
  const paper = d.papers.find((p) => p.id === i.paperId) ?? null;
  if (isReady({ state: i.state, paper }, deadline, d.today)) return { state: 'ready', early: null };
  if (paper?.state === 'ready') return { state: 'todo', early: paper.expires };
  return { state: paper ? paper.state : i.state, early: null };
}

/** A job is applied for; a scholarship is posted. */
const stageWord = (a: Application, s: Stage) => (a.level === 'work' && s === 'posted' ? 'g_applied' as const : `g_${s}` as const);

export function envelopeOf(d: Data, a: Application, { t, num, dayShort, join }: I18n): EnvelopeProps & { ready: number } {
  const items = d.items.filter((i) => i.applicationId === a.id);
  // The contract, visa and smart card only come after a job is won, so its stamps go on counting.
  const sent = a.stage !== 'preparing' && a.stage !== 'dropped';
  const stamps = items.map((i) => { const state = sent && a.level !== 'work' ? 'ready' as const : stateOf(d, i, a.deadline).state; return { id: i.id, kind: i.kind, state, label: `${i.title}: ${t(`st_${state}`)}` }; });
  const ready = stamps.filter((s) => s.state === 'ready').length;
  const left = a.deadline ? daysTo(d.today, a.deadline) : null;
  const time = sent || a.stage === 'dropped' ? t(stageWord(a, a.stage)) : left === null ? t('noDate') : left > 0 ? t('daysLeft', { n: num(left) }) : left === 0 ? t('lastDay') : t('past', { n: num(-left) });
  return { name: a.name, lines: [a.place, a.country], stamps, ready, posted: sent ? dayShort(a.postedOn ?? d.today) : null, urgent: !sent && left !== null && left <= 7,
    foot: sent && a.level !== 'work' ? time : join(time, stamps.length > 0 && t('readyOf', { a: num(ready), n: num(stamps.length) })) };
}

export function Desk({ d, page, id, shell }: { d: Data; page: string; id: string | null; shell: Shell }) {
  const i18n = useI18n();
  const { t } = i18n;
  const { busy, run } = useAction();
  const props: PageProps = { d, shell, busy, send: (method, path, data, done) => run(async () => { await api(method, `/mine${path}`, data); await shell.refresh(); }, done) };
  // A teacher's comments and changes from another device appear when the page is looked at again.
  useEffect(() => {
    const look = () => { if (document.visibilityState === 'visible') void shell.refresh(); };
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const open = page === 'a' ? d.applications.find((a) => a.id === id) : undefined;
  const own = open ? <One key={open.id} a={open} {...props} /> : page === 'papers' ? <Papers {...props} /> : page === 'write' ? <Write {...props} id={id} /> : page === 'me' ? <MePage {...props} /> : page === 'office' ? <Suspense fallback={<p className="empty">{t('loading')}</p>}><Office d={d} shell={shell} /></Suspense> : null;
  const other = own ? null : OpenPage({ page, id, shell, p: props });
  return (
    <div className="inside">
      <Bar page={own || other ? (open ? 'desk' : page) : 'desk'} shell={shell} signedIn>{d.user.role !== 'member' && <button className="quiet" aria-current={page === 'office' ? 'page' : undefined} onClick={() => shell.go('/office')}>{t('office')}</button>}<button className="quiet" onClick={() => void shell.signOut()}>{t('logout')}</button></Bar>
      <main className="page">{own ?? other ?? <Table {...props} />}</main>
    </div>
  );
}

function Table({ d, shell, send, busy }: PageProps) {
  const i18n = useI18n();
  const { t, num, day, lang } = i18n;
  const todo = nextUp(d);
  const live = new Set(d.applications.filter((a) => a.stage !== 'dropped').map((a) => a.id));
  const costs = d.costs.filter((c) => live.has(c.applicationId));
  const total = (list: typeof costs) => t('money', { n: num(list.reduce((n, c) => n + c.taka, 0)) });
  const [adding, setAdding] = useState(false);
  const groups: [string, Application[]][] = [
    [t('onDesk'), d.applications.filter((a) => a.stage === 'preparing')], [t('onWay'), d.applications.filter((a) => a.stage === 'posted' || a.stage === 'interview')],
    [t('ended'), d.applications.filter((a) => a.stage === 'won' || a.stage === 'lost' || a.stage === 'dropped')]];
  const dated = d.applications.filter((a) => a.stage === 'preparing' && a.deadline && a.deadline >= d.today);
  return (
    <>
      <header className="head"><h1>{t('desk')}</h1><div className="row">{dated.length > 0 && <button className="quiet line" onClick={() => saveDeadlines(dated.map((a) => ({ id: a.id, title: `${t('deadline')}: ${a.name}`, day: a.deadline!, clock: a.clock, link: a.link })))}><Icon name="day" /> {t('calendar')}</button>}
        <button className="main" onClick={() => setAdding(true)}><Icon name="plus" /> {t('newApp')}</button></div></header>
      {d.applications.length === 0 && <p className="empty">{t('emptyDesk')} <Go to="/find" shell={shell}>{t('find')}</Go>, <Go to="/jobs" shell={shell}>{t('jobs')}</Go></p>}
      {todo.length > 0 && <section className="todo"><h2>{t('nextTitle')}</h2><ul>{todo.map((x, i) => (
        <li key={i}><button onClick={() => shell.go(x.go)}><b data-urgent={x.day <= addDays(d.today, 7)}>{x.day === d.today ? t('todayWord') : t('byDay', { d: day(x.day) })}</b>
          <span>{x.do === 'finish' ? t('n_finish', { f: x.for, n: num(x.left) }) : x.do === 'later' ? t('n_later', { f: x.for, w: x.what[lang] }) : t(`n_${x.do}`, { f: x.for, w: x.what })}</span></button></li>))}</ul></section>}
      {groups.map(([title, list]) => list.length > 0 && <section key={title}><h2>{title}</h2><ul className="envelopes">{list.map((a) => <li key={a.id}><button onClick={() => shell.go(`/a/${a.id}`)}><Envelope {...envelopeOf(d, a, i18n)} /></button></li>)}</ul></section>)}
      {costs.length > 0 && <p className="hint">{t('allCosts', { a: total(costs), b: total(costs.filter((c) => !c.paid)) })}</p>}
      {adding && <AppForm old={null} onClose={() => setAdding(false)} busy={busy} onSave={async (f) => { const { stage: _, ...rest } = f; if (await send('POST', '/applications', { ...rest, listed: null, items: (rest.level === 'work' ? (['passport', 'photo', 'cv', 'health', 'contract', 'visa', 'card'] as const) : (['form', 'passport', 'transcript', 'certificate', 'essay', 'letter'] as const)).map((kind) => ({ kind, title: t(`i_${kind}`) })) }, t('saved'))) setAdding(false); }} />}
    </>
  );
}

function One({ a, d, shell, send, busy }: PageProps & { a: Application }) {
  const i18n = useI18n();
  const { t, num, day, clock } = i18n;
  const [edit, setEdit] = useState(false);
  const [item, setItem] = useState<Item | 'new' | null>(null);
  const [asking, setAsking] = useState<'post' | 'remove' | null>(null);
  const items = d.items.filter((i) => i.applicationId === a.id);
  const e = envelopeOf(d, a, i18n);
  const left = e.stamps.length - e.ready;
  const { id: _, listed: __, postedOn: ___, ...base } = a;
  const later = (byId(a.listed)?.later ?? []).filter((l) => l.day >= d.today).map((l, i) => ({ id: `${a.id}-${i}`, title: `${a.name}: ${l.what[i18n.lang]}`, day: l.day, clock: clockOf(l), link: a.link }));
  const stage = (to: Stage) => send('PUT', `/applications/${a.id}`, { ...base, stage: to }, t('saved'));
  return (
    <>
      <button className="link back" onClick={() => shell.go('/')}><Icon name="left" /> {t('back')}</button>
      <div className="one">
        <div className="one-side"><Envelope {...e} onStamp={(i) => setItem(items.find((x) => x.id === i) ?? null)} />
          {a.deadline && <p>{t('untilClock', { d: day(a.deadline), c: clock(a.clock) })}</p>}
          <div className="row">{a.stage === 'preparing' ? <button className="main" disabled={busy} onClick={() => (left && a.level !== 'work' ? setAsking('post') : void stage('posted'))}>{t(a.level === 'work' ? 'g_applied' : 'post')}</button>
            : <Field label={t('stage')}><select value={a.stage} disabled={busy} onChange={(x) => void stage(x.target.value as Stage)}>{STAGES.map((s) => <option key={s} value={s}>{t(stageWord(a, s))}</option>)}</select></Field>}
            <button className="quiet line" onClick={() => setEdit(true)}>{t('editApp')}</button></div>
          {a.link && <p><a href={a.link} target="_blank" rel="noopener noreferrer"><Icon name="out" /> {t('officialPage')}</a></p>}
          {a.listed && <p><Go to={pageOf(a.listed)} shell={shell}>{t(a.level === 'work' ? 'aboutJob' : 'aboutIt')}</Go></p>}
          {later.length > 0 && <button className="quiet line" onClick={() => saveDeadlines(later)}><Icon name="day" /> {t('calendar')}</button>}
          {a.note && <p className="note">{a.note}</p>}
          <button className="link bad" onClick={() => setAsking('remove')}>{t('removeApp')}</button></div>
        <section><header className="head"><h2>{t('inside')}</h2><button className="quiet line" onClick={() => setItem('new')}><Icon name="plus" /> {t('addItem')}</button></header>
          <ul className="items">{items.map((i) => {
            const { state, early } = stateOf(d, i, a.deadline);
            const essay = d.essays.find((x) => x.id === i.essayId);
            return (
              <li key={i.id}><Stamp kind={i.kind} state={state} />
                <div><button className="plain" onClick={() => setItem(i)}><b>{i.title}</b></button>
                  <small>{[i.paperId && t('fromShelf'), i.who].filter(Boolean).join(', ')}</small>{early && <small className="bad">{t('expiresEarly', { d: day(early) })}</small>}
                  {essay && <button className="link" onClick={() => shell.go(`/write/${essay.id}`)}>{t('openText')}</button>}</div>
                <Tabs label={i.title} value={i.paperId ? (d.papers.find((p) => p.id === i.paperId)?.state ?? state) : state} options={STATES.map((s) => [s, t(`st_${s}`)])} onChange={(s) => {
                  const p = d.papers.find((x) => x.id === i.paperId);
                  if (busy) return;
                  if (p) void send('PUT', `/papers/${p.id}`, { kind: p.kind, title: p.title, state: s, expires: p.expires, note: p.note });
                  else void send('PUT', `/items/${i.id}`, { kind: i.kind, title: i.title, state: s, who: i.who, paperId: i.paperId, essayId: i.essayId });
                }} /></li>
            );
          })}</ul>
          {(a.stage === 'posted' || a.stage === 'interview') && <Practise work={a.level === 'work'} />}
          {a.level !== 'work' && <People {...{ d, shell, send, busy }} appId={a.id} />}<Costs {...{ d, shell, send, busy }} appId={a.id} /></section>
      </div>
      {edit && <AppForm old={a} busy={busy} onClose={() => setEdit(false)} onSave={async (f) => { if (await send('PUT', `/applications/${a.id}`, f, t('saved'))) setEdit(false); }} />}
      {item && <ItemForm d={d} shell={shell} send={send} busy={busy} appId={a.id} old={item === 'new' ? null : item} onClose={() => setItem(null)} />}
      {asking === 'post' && <Confirm title={t('post')} text={t('postEarly', { n: num(left) })} yes={t('yesPosted')} onClose={() => setAsking(null)} onYes={() => stage('posted')} />}
      {asking === 'remove' && <Confirm danger title={a.name} text={t('removeAppText')} yes={t('removeApp')} onClose={() => setAsking(null)} onYes={async () => { if (await send('DELETE', `/applications/${a.id}`, undefined, t('removed'))) shell.go('/'); }} />}
    </>
  );
}

type AppFields = Omit<Application, 'id' | 'listed' | 'postedOn'>;
function AppForm({ old, busy, onSave, onClose }: { old: Application | null; busy: boolean; onSave: (f: AppFields) => Promise<void>; onClose: () => void }) {
  const { t } = useI18n();
  const [f, setF] = useState<AppFields>(() => { if (!old) return { name: '', country: '', place: '', level: modeOf('desk') === 'work' ? 'work' : 'master', link: '', deadline: null, clock: '23:59', stage: 'preparing', note: '' }; const { id: _, listed: __, postedOn: ___, ...rest } = old; return rest; });
  return (
    <Sheet title={t(old ? 'editApp' : 'newApp')} onClose={onClose}>
      <Form onSubmit={() => void onSave(f)}>
        <Field label={t(f.level === 'work' ? 'j_title' : 'appName')}><input required autoFocus maxLength={120} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <div className="two"><Field label={t('country')}><input maxLength={80} value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} /></Field>
          <Field label={t('level')}><select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value as Aim })}>{AIMS.map((l) => <option key={l} value={l}>{t(`l_${l}`)}</option>)}</select></Field></div>
        <Field label={t(f.level === 'work' ? 'company' : 'place')}><input maxLength={160} value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} /></Field>
        <div className="two"><Field label={t('deadline')}><input type="date" value={f.deadline ?? ''} onChange={(e) => setF({ ...f, deadline: e.target.value || null })} /></Field><Field label={t('clock')}><input type="time" required value={f.clock} onChange={(e) => setF({ ...f, clock: e.target.value })} /></Field></div>
        <Field label={t('link')}><input type="url" maxLength={500} placeholder="https://" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} /></Field>
        <Field label={t('note')}><textarea rows={3} maxLength={2000} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        <div className="row end"><button className="main" disabled={busy}>{t(old ? 'save' : 'add')}</button></div>
      </Form></Sheet>
  );
}

function ItemForm({ d, send, busy, appId, old, onClose }: PageProps & { appId: string; old: Item | null; onClose: () => void }) {
  const { t } = useI18n();
  const [f, setF] = useState({ kind: old?.kind ?? ('other' as ItemKind), title: old?.title ?? '', who: old?.who ?? '', paperId: old?.paperId ?? null, essayId: old?.essayId ?? null, state: old?.state ?? ('todo' as State) });
  const help = guideFor(f.kind, f.title);
  return (
    <Sheet title={old ? old.title : t('addItem')} onClose={onClose}>
      <Form onSubmit={async () => { if (await send(old ? 'PUT' : 'POST', old ? `/items/${old.id}` : `/applications/${appId}/items`, f, t('saved'))) onClose(); }}>
        <div className="two"><Field label={t('kind')}><select value={f.kind} onChange={(e) => { const kind = e.target.value as ItemKind; setF({ ...f, kind, title: !f.title || ITEM_KINDS.some((k) => t(`i_${k}`) === f.title) ? t(`i_${kind}`) : f.title }); }}>{ITEM_KINDS.map((k) => <option key={k} value={k}>{t(`i_${k}`)}</option>)}</select></Field>
          <Field label={t('title')}><input required maxLength={100} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field></div>
        {f.kind === 'letter' && <Field label={t('whoWrites')}><input maxLength={100} value={f.who} onChange={(e) => setF({ ...f, who: e.target.value })} /></Field>}
        {f.kind === 'essay' ? <Field label={t('whichText')}><select value={f.essayId ?? ''} onChange={(e) => setF({ ...f, essayId: e.target.value || null })}><option value="">{t('none')}</option>{d.essays.map((x) => <option key={x.id} value={x.id}>{x.title}{x.applicationId && ` (${d.applications.find((a) => a.id === x.applicationId)?.name ?? ''})`}</option>)}</select></Field>
          : f.kind !== 'letter' && <Field label={t('whichPaper')}><select value={f.paperId ?? ''} onChange={(e) => setF({ ...f, paperId: e.target.value || null })}><option value="">{t('none')}</option>{d.papers.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></Field>}
        {help && <details className="help"><summary>{t('howToGet')}</summary><GuideText g={help} /></details>}
        <div className="row between">{old ? <button type="button" className="link bad" disabled={busy} onClick={async () => { if (await send('DELETE', `/items/${old.id}`, undefined, t('removed'))) onClose(); }}>{t('remove')}</button> : <span />}<button className="main" disabled={busy}>{t(old ? 'save' : 'add')}</button></div>
      </Form></Sheet>
  );
}
