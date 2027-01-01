import { useEffect, useState } from 'react';
import { CONTACT_STATES, type ContactState } from '../../../shared/check.js';
import { QUESTIONS, WORK_QUESTIONS } from '../../../shared/interview.js';
import type { Contact, Cost } from '../api.js';
import { useI18n } from '../i18n.js';
import { Check, Field, Form, Icon, Sheet } from '../ui.js';
import { daysTo } from '../../../shared/dates.js';
import type { PageProps } from './Desk.js';

type Of = PageProps & { appId: string };

/** Professors and supervisors written to for one application. */
export function People({ d, send, busy, appId }: Of) {
  const { t, num } = useI18n();
  const [edit, setEdit] = useState<Contact | 'new' | null>(null);
  const list = d.contacts.filter((c) => c.applicationId === appId);
  return (
    <div className="extra"><header className="head"><h2>{t('people')}</h2><button className="quiet line" onClick={() => setEdit('new')}><Icon name="plus" /> {t('addPerson')}</button></header>
      {list.length === 0 && <p className="hint">{t('peopleText')}</p>}
      <ul className="lines">{list.map((c) => <li key={c.id}><div><button className="plain" onClick={() => setEdit(c)}><b>{c.name}</b></button><small>{[c.place, c.note].filter(Boolean).join(', ')}</small></div>
        <p data-state={c.state}>{t(`c_${c.state}`)}{c.state === 'sent' && c.sentOn && <small>{t('sentAgo', { n: num(Math.max(0, daysTo(c.sentOn, d.today))) })}</small>}</p></li>)}</ul>
      {edit && <PersonForm {...{ d, send, busy, appId }} old={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}</div>
  );
}
function PersonForm({ d, send, busy, appId, old, onClose }: Omit<Of, 'shell'> & { old: Contact | null; onClose: () => void }) {
  const { t } = useI18n();
  const [f, setF] = useState({ name: old?.name ?? '', place: old?.place ?? '', email: old?.email ?? '', note: old?.note ?? '', state: old?.state ?? ('draft' as ContactState), sentOn: old?.sentOn ?? null });
  return (
    <Sheet title={old ? old.name : t('addPerson')} onClose={onClose}>
      <Form onSubmit={async () => { if (await send(old ? 'PUT' : 'POST', old ? `/contacts/${old.id}` : `/applications/${appId}/contacts`, f, t('saved'))) onClose(); }}>
        <Field label={t('name')}><input required autoFocus maxLength={100} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <div className="two"><Field label={t('university')}><input maxLength={160} value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} /></Field><Field label={t('email')}><input type="email" maxLength={200} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value.trim() })} /></Field></div>
        <Field label={t('topic')}><textarea rows={2} maxLength={1000} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        <div className="two"><Field label={t('stage')}><select value={f.state} onChange={(e) => { const state = e.target.value as ContactState; setF({ ...f, state, sentOn: state === 'draft' ? null : f.sentOn ?? d.today }); }}>{CONTACT_STATES.map((s) => <option key={s} value={s}>{t(`c_${s}`)}</option>)}</select></Field>
          {f.state !== 'draft' && <Field label={t('sentOn')}><input type="date" max={d.today} value={f.sentOn ?? ''} onChange={(e) => setF({ ...f, sentOn: e.target.value || null })} /></Field>}</div>
        <div className="row between">{old ? <button type="button" className="link bad" disabled={busy} onClick={async () => { if (await send('DELETE', `/contacts/${old.id}`, undefined, t('removed'))) onClose(); }}>{t('remove')}</button> : <span />}<button className="main" disabled={busy}>{t(old ? 'save' : 'add')}</button></div>
      </Form></Sheet>
  );
}

/** What one application costs, in taka. */
export function Costs({ d, send, busy, appId }: Of) {
  const { t, num } = useI18n();
  const [edit, setEdit] = useState<Cost | 'new' | null>(null);
  const list = d.costs.filter((c) => c.applicationId === appId);
  const sum = (x: Cost[]) => t('money', { n: num(x.reduce((n, c) => n + c.taka, 0)) });
  return (
    <div className="extra"><header className="head"><div><h2>{t('costs')}</h2>{list.length > 0 && <p>{t('costSum', { a: sum(list), b: sum(list.filter((c) => !c.paid)) })}</p>}</div><button className="quiet line" onClick={() => setEdit('new')}><Icon name="plus" /> {t('addCost')}</button></header>
      {list.length === 0 && <p className="hint">{t('costsText')}</p>}
      <ul className="lines">{list.map((c) => <li key={c.id}><button className="plain" onClick={() => setEdit(c)}><b>{c.title}</b></button>
        <div className="row"><span>{t('money', { n: num(c.taka) })}</span><Check label={t('paid')} checked={c.paid} onChange={(paid) => { if (!busy) void send('PUT', `/costs/${c.id}`, { title: c.title, taka: c.taka, paid }); }} /></div></li>)}</ul>
      {edit && <CostForm {...{ send, busy, appId }} old={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}</div>
  );
}
function CostForm({ send, busy, appId, old, onClose }: Omit<Of, 'shell' | 'd'> & { old: Cost | null; onClose: () => void }) {
  const { t } = useI18n();
  const [f, setF] = useState({ title: old?.title ?? '', taka: old?.taka.toString() ?? '', paid: old?.paid ?? false });
  // Bangla digits and commas are welcome.
  const taka = Number(f.taka.replace(/[০-৯]/g, (c) => String('০১২৩৪৫৬৭৮৯'.indexOf(c))).replace(/[,\s]/g, '') || NaN);
  const bad = !Number.isInteger(taka) || taka < 0 || taka > 100_000_000;
  return (
    <Sheet title={old ? old.title : t('addCost')} onClose={onClose}>
      <Form onSubmit={async () => { if (!bad && await send(old ? 'PUT' : 'POST', old ? `/costs/${old.id}` : `/applications/${appId}/costs`, { ...f, taka }, t('saved'))) onClose(); }}>
        <Field label={t('costWhat')}><input required autoFocus maxLength={100} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label={t('taka')}><input required inputMode="numeric" autoComplete="off" value={f.taka} aria-invalid={f.taka !== '' && bad} onChange={(e) => setF({ ...f, taka: e.target.value })} /></Field>
        <Check label={t('paid')} checked={f.paid} onChange={(paid) => setF({ ...f, paid })} />
        <div className="row between">{old ? <button type="button" className="link bad" disabled={busy} onClick={async () => { if (await send('DELETE', `/costs/${old.id}`, undefined, t('removed'))) onClose(); }}>{t('remove')}</button> : <span />}<button className="main" disabled={busy || bad}>{t(old ? 'save' : 'add')}</button></div>
      </Form></Sheet>
  );
}

const SECONDS = 120;
/** One question at a time, with two minutes to answer out loud. */
export function Practise({ work }: { work: boolean }) {
  const asked = work ? WORK_QUESTIONS : QUESTIONS;
  const { t, lang, num } = useI18n();
  const [order] = useState(() => asked.map((_, i) => i).sort(() => Math.random() - 0.5));
  const [at, setAt] = useState(-1);
  const [end, setEnd] = useState(0);
  const [left, setLeft] = useState(SECONDS);
  const [tip, setTip] = useState(false);
  useEffect(() => {
    if (!end) return;
    const timer = setInterval(() => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); setLeft(s); if (!s) clearInterval(timer); }, 250);
    return () => clearInterval(timer);
  }, [end]);
  const ask = () => { setAt((at + 1) % order.length); setEnd(Date.now() + SECONDS * 1000); setLeft(SECONDS); setTip(false); };
  const q = at < 0 ? null : asked[order[at]!]!;
  return (
    <div className="extra"><h2>{t('practise')}</h2>
      {q ? <><p className="ask">{q.ask[lang]}</p><p className="clock" role="timer">{left ? `${num(Math.floor(left / 60))}:${num(Math.floor((left % 60) / 10))}${num(left % 10)}` : t('timeUp')}</p>{tip && <p className="note">{q.tip[lang]}</p>}</> : <p className="hint">{t('practiseText')}</p>}
      <div className="row"><button className={q ? 'quiet line' : 'main'} onClick={ask}>{t(q ? 'nextAsk' : 'startTalk')}</button>{q && !tip && <button className="link" onClick={() => setTip(true)}>{t('showTip')}</button>}</div></div>
  );
}
