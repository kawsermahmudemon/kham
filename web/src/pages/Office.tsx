import { useCallback, useEffect, useState } from 'react';
import type { Office as Everything } from '../../../server/admin.js';
import { CATALOGUE } from '../../../shared/catalogue.js';
import { addDays, dhakaNow, isDay } from '../../../shared/dates.js';
import { inLang, JOB_STATES, jobStatus, ORIGINS, SEXES, TRUST_DAYS, type Job, type JobData, type JobState } from '../../../shared/jobs.js';
import { CURRENCIES, PER, RATES, type Currency, type Per } from '../../../shared/money.js';
import { ROUTES } from '../../../shared/routes.js';
import type { Fix, Notice, Settings } from '../../../shared/site.js';
import { api, type Data } from '../api.js';
import type { Shell } from '../App.js';
import { useI18n, type Word } from '../i18n.js';
import { useSite } from '../site.js';
import { Check, Confirm, Field, Form, Icon, Sheet, Tabs, useAction, useSay } from '../ui.js';
import { Go } from './Scholarships.js';

const TABS = ['jobs', 'notices', 'reports', 'lists', 'settings', 'log'] as const;
type Tab = (typeof TABS)[number];
/** Sends a change, then shows the fresh office. */
type Send = (method: string, path: string, data?: unknown, done?: string) => Promise<boolean>;
interface Of { o: Everything; d: Data; send: Send; busy: boolean; shell: Shell }

export function Office({ d, shell }: { d: Data; shell: Shell }) {
  const { t, num } = useI18n();
  const { reload } = useSite();
  const { busy, run } = useAction();
  const [o, setO] = useState<Everything | null>(null);
  const [tab, setTab] = useState<Tab>('jobs');
  const [start, setStart] = useState<Notice | null>(null);
  const inside = d.user.role !== 'member';
  const load = useCallback(async () => setO(await api<Everything>('GET', '/admin')), []);
  useEffect(() => { if (inside) void run(load); }, [inside, load, run]);
  const send: Send = (method, path, data, done) => run(async () => { await api(method, `/admin${path}`, data); await load(); void reload(); }, done);
  if (!inside) return <Claim shell={shell} />;
  if (!o) return <p className="empty" aria-busy="true">{t('loading')}</p>;
  const of: Of = { o, d, send, busy, shell };
  const fresh = o.notices.filter((n) => !n.handled).length;
  const waiting = o.reports.filter((r) => !r.done).length;
  const tabs = TABS.filter((x) => x !== 'settings' || d.user.role === 'owner');
  return (
    <>
      <header className="head"><div><h1>{t('officeTitle')}</h1><p>{t('of_people', { n: num(o.counts.people), w: num(o.counts.week), s: num(o.counts.study), k: num(o.counts.work) })}</p></div></header>
      <Tabs label={t('officeTitle')} value={tab} onChange={setTab} options={tabs.map((x) => [x, `${t(`of_${x}`)}${x === 'notices' && fresh ? ` ${num(fresh)}` : x === 'reports' && waiting ? ` ${num(waiting)}` : ''}`])} />
      {tab === 'jobs' ? <JobList {...of} start={start} onStarted={() => setStart(null)} /> : tab === 'notices' ? <Notices {...of} onMake={(n) => { setStart(n); setTab('jobs'); }} reload={load} /> : tab === 'reports' ? <Reports {...of} /> : tab === 'lists' ? <Lists {...of} /> : tab === 'settings' ? <SettingsForm {...of} /> : <Log {...of} />}
    </>
  );
}

function Claim({ shell }: { shell: Shell }) {
  const { t } = useI18n();
  const { busy, run } = useAction();
  const [key, setKey] = useState('');
  return <div className="narrow"><h1>{t('claimTitle')}</h1><p>{t('claimText')}</p><Form onSubmit={() => void run(async () => { await api('POST', '/admin/claim', { key }); await shell.refresh(); }, t('saved'))}><Field label="OWNER_KEY"><input required type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} /></Field><div className="row end"><button className="main" disabled={busy}>{t('claim')}</button></div></Form></div>;
}

// Vacancies ------------------------------------------------------------------------------------------

const blank = (today: string): JobData => ({
  title: { bn: '', en: '' }, employer: '', country: { bn: '', en: '' }, route: null, seats: null, sex: 'any', ageFrom: null, ageTo: null, pay: null, payNote: { bn: '', en: '' }, cost: null, costNote: { bn: '', en: '' },
  needs: { bn: '', en: '' }, gives: { bn: '', en: '' }, bring: { bn: '', en: '' }, days: [], weekly: null, clock: null, deadline: null, place: { bn: '', en: '' }, phone: '', origin: 'government', licence: '', source: '', noticed: null, checked: today,
});
const only = (j: Job): JobData => { const { id: _, state: __, ...rest } = j; return rest; };

function JobList({ o, d, send, busy, shell, start, onStarted }: Of & { start: Notice | null; onStarted: () => void }) {
  const { t, lang, day } = useI18n();
  const [edit, setEdit] = useState<{ id: string | null; state: JobState; data: JobData } | null>(() => (start ? { id: null, state: 'draft', data: { ...blank(d.today), source: start.link, noticed: start.day } } : null));
  const [removing, setRemoving] = useState<Job | null>(null);
  const rank = (j: Job) => (j.state === 'draft' ? 0 : jobStatus(j, dhakaNow()) === 'over' ? 2 : 1);
  return (
    <section><header className="head"><p className="hint">{t('j_law')}</p><button className="main" onClick={() => setEdit({ id: null, state: 'live', data: blank(d.today) })}><Icon name="plus" /> {t('addJob')}</button></header>
      <ul className="lines">{[...o.jobs].sort((a, b) => rank(a) - rank(b)).map((j) => {
        const over = jobStatus(j, dhakaNow()) === 'over';
        const old = j.state === 'live' && !over && j.checked < addDays(d.today, -TRUST_DAYS + 10);
        return (
          <li key={j.id} data-over={over}><div><button className="plain" onClick={() => setEdit({ id: j.id, state: j.state, data: only(j) })}><b>{inLang(j.title, lang)}</b></button>
            <small>{j.employer}, {inLang(j.country, lang)}</small><small>{[j.state === 'live' && over ? t('jobOver') : t(`s_${j.state}`), t('checkedOn', { d: day(j.checked) })].join(', ')}</small>{old && <small className="bad">{t('needsCheck')}</small>}</div>
            <div className="row">{j.state === 'live' && !over && <button className="quiet line" disabled={busy} onClick={() => void send('POST', `/jobs/${j.id}/checked`, {}, t('saved'))}>{t('checkedNow')}</button>}
              <button className="quiet line" onClick={() => setEdit({ id: null, state: 'draft', data: { ...only(j), days: [], deadline: null, checked: d.today } })}>{t('copyJob')}</button>{j.state !== 'draft' && <Go to={`/j/${j.id}`} shell={shell} className="quiet">{t('seeIt')}</Go>}<button className="icon" aria-label={t('remove')} title={t('remove')} onClick={() => setRemoving(j)}><Icon name="x" /></button></div></li>
        );
      })}</ul>
      {edit && <JobForm start={edit} busy={busy} onClose={() => { setEdit(null); onStarted(); }} onSave={async (state, data) => { if (await send(edit.id ? 'PUT' : 'POST', edit.id ? `/jobs/${edit.id}` : '/jobs', { state, data }, t('saved'))) { if (start) void send('PUT', '/notices', { link: start.link, handled: true }); setEdit(null); onStarted(); } }} />}
      {removing && <Confirm danger title={t('removeJob')} text={t('removeJobText')} yes={t('remove')} onClose={() => setRemoving(null)} onYes={async () => { await send('DELETE', `/jobs/${removing.id}`, undefined, t('removed')); }} />}
    </section>
  );
}

const whole = (s: string): number | null => { const x = s.replace(/[০-৯]/g, (c) => String('০১২৩৪৫৬৭৮৯'.indexOf(c))).replace(/[,\s]/g, ''); return /^\d+(\.\d+)?$/.test(x) ? Number(x) : null; };
function JobForm({ start, busy, onSave, onClose }: { start: { id: string | null; state: JobState; data: JobData }; busy: boolean; onSave: (state: JobState, d: JobData) => Promise<void>; onClose: () => void }) {
  const { t, lang, weekday } = useI18n();
  const say = useSay();
  const [state, setState] = useState(start.state);
  const [f, setF] = useState(start.data);
  const [text, setText] = useState({ seats: start.data.seats?.toString() ?? '', ageFrom: start.data.ageFrom?.toString() ?? '', ageTo: start.data.ageTo?.toString() ?? '', cost: start.data.cost?.toString() ?? '', pay: start.data.pay?.amount.toString() ?? '', days: start.data.days.join(', ') });
  const [pay, setPay] = useState<{ cur: Currency; per: Per }>({ cur: start.data.pay?.cur ?? 'USD', per: start.data.pay?.per ?? 'month' });
  const two = (k: 'title' | 'country' | 'payNote' | 'costNote' | 'needs' | 'gives' | 'bring' | 'place', label: Word, rows = 0, need = false) => <div className="two">{(['bn', 'en'] as const).map((l) => { const p = { value: f[k][l], required: need && l === 'bn', onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: { ...f[k], [l]: e.target.value } }) }; return <Field key={l} label={t(l === 'bn' ? 'inBn' : 'inEn', { x: t(label) })}>{rows ? <textarea rows={rows} {...p} /> : <input {...p} />}</Field>; })}</div>;
  const box = (k: keyof typeof text, label: Word, hint?: Word) => <Field label={t(label)} hint={hint && t(hint)}><input inputMode={k === 'days' ? 'text' : 'decimal'} value={text[k]} onChange={(e) => setText({ ...text, [k]: e.target.value })} /></Field>;
  const date = (k: 'deadline' | 'noticed' | 'checked', label: Word) => <Field label={t(label)}><input type="date" required={k === 'checked'} value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value || null } as JobData)} /></Field>;
  const save = () => {
    const days = text.days.split(/[,\s]+/).filter(Boolean);
    if (!days.every(isDay)) return say(t('j_daysHint'), true);
    const amount = whole(text.pay);
    void onSave(state, { ...f, seats: whole(text.seats), ageFrom: whole(text.ageFrom), ageTo: whole(text.ageTo), cost: whole(text.cost), pay: amount ? { amount, ...pay } : null, days });
  };
  return (
    <Sheet title={t(start.id ? 'editJob' : 'addJob')} onClose={onClose}>
      <Form onSubmit={save}>
        <Field label={t('j_source')}><input type="url" required placeholder="https://" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} /></Field>
        <div className="two">{date('noticed', 'j_noticed')}{date('checked', 'checked1')}</div>
        <div className="two"><Field label={t('j_origin')}><select value={f.origin} onChange={(e) => setF({ ...f, origin: e.target.value as JobData['origin'] })}>{ORIGINS.map((x) => <option key={x} value={x}>{t(x === 'agency' ? 'o_agency' : `o_${x}`, { n: 'RL' })}</option>)}</select></Field>
          {f.origin === 'agency' ? <Field label={t('j_licence')}><input required placeholder="RL1234" value={f.licence} onChange={(e) => setF({ ...f, licence: e.target.value })} /></Field> : <span />}</div>
        {two('title', 'j_title', 0, true)}<Field label={t('j_employer')}><input required maxLength={120} value={f.employer} onChange={(e) => setF({ ...f, employer: e.target.value })} /></Field>{two('country', 'country', 0, true)}
        <div className="two"><Field label={t('j_route')}><select value={f.route ?? ''} onChange={(e) => { const r = ROUTES.find((x) => x.id === e.target.value); setF({ ...f, route: r?.id ?? null, ...(r && !f.country.bn && { country: r.country }) }); }}><option value="">{t('none')}</option>{ROUTES.map((r) => <option key={r.id} value={r.id}>{r.name[lang]}</option>)}</select></Field>{box('seats', 'j_seats')}</div>
        <div className="three"><Field label={t('forWho')}><select value={f.sex} onChange={(e) => setF({ ...f, sex: e.target.value as JobData['sex'] })}>{SEXES.map((x) => <option key={x} value={x}>{t(x === 'any' ? 'anyone' : x === 'f' ? 'forWomen' : 'forMen')}</option>)}</select></Field>{box('ageFrom', 'j_ageFrom')}{box('ageTo', 'j_ageTo')}</div>
        <div className="three">{box('pay', 'pay')}<Field label={t('c_cur')}><select value={pay.cur} onChange={(e) => setPay({ ...pay, cur: e.target.value as Currency })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></Field><Field label={t('c_per')}><select value={pay.per} onChange={(e) => setPay({ ...pay, per: e.target.value as Per })}>{PER.map((x) => <option key={x} value={x}>{t(`per_${x}`)}</option>)}</select></Field></div>
        {two('payNote', 'j_payNote')}{box('cost', 'j_cost', 'j_costHint')}{two('costNote', 'j_costNote', 2)}{two('needs', 'j_needs', 4)}{two('gives', 'j_gives', 3)}{two('bring', 'j_bring', 3)}
        {box('days', 'j_days', 'j_daysHint')}
        <div className="three"><Field label={t('j_weekly')}><select value={f.weekly ?? ''} onChange={(e) => setF({ ...f, weekly: e.target.value === '' ? null : Number(e.target.value) })}><option value="">{t('j_noWeekly')}</option>{[0, 1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{weekday(addDays('2027-01-03', n))}</option>)}</select></Field><Field label={t('clock')}><input type="time" value={f.clock ?? ''} onChange={(e) => setF({ ...f, clock: e.target.value || null })} /></Field>{date('deadline', 'deadline')}</div>
        {two('place', 'j_place')}<Field label={t('j_phone')}><input maxLength={200} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <div className="row between"><Field label={t('j_state')}><select value={state} onChange={(e) => setState(e.target.value as JobState)}>{JOB_STATES.map((s) => <option key={s} value={s}>{t(`s_${s}`)}</option>)}</select></Field><button className="main" disabled={busy}>{t('save')}</button></div>
      </Form></Sheet>
  );
}

// The rest --------------------------------------------------------------------------------------------

function Notices({ o, send, busy, onMake, reload }: Of & { onMake: (n: Notice) => void; reload: () => Promise<void> }) {
  const { t, day, num } = useI18n();
  const act = useAction();
  const say = useSay();
  return (
    <section><header className="head"><p>{t('boardText')}</p><button className="quiet line" disabled={act.busy} onClick={() => void act.run(async () => { const { added } = await api<{ added: number }>('POST', '/admin/notices', {}); await reload(); say(t('boardGot', { n: num(added) })); })}>{t('getBoard')}</button></header>
      <ul className="lines">{o.notices.map((n) => <li key={n.link} data-over={n.handled}><div><a href={n.link} target="_blank" rel="noopener noreferrer">{n.title}</a><small>{day(n.day)}</small></div>
        <div className="row"><button className="quiet line" onClick={() => onMake(n)}>{t('makeJob')}</button><Check label={t('handled')} checked={n.handled} onChange={(handled) => { if (!busy) void send('PUT', '/notices', { link: n.link, handled }); }} /></div></li>)}</ul></section>
  );
}

function Reports({ o, send, busy, shell }: Of) {
  const { t, moment } = useI18n();
  const go = (about: string) => (about.startsWith('j:') ? `/j/${about.slice(2)}` : about.startsWith('w:') ? `/w/${about.slice(2)}` : CATALOGUE.some((c) => c.id === about) ? `/s/${about}` : null);
  const name = (about: string) => (about.startsWith('j:') ? o.jobs.find((j) => `j:${j.id}` === about)?.employer : about.startsWith('w:') ? ROUTES.find((r) => `w:${r.id}` === about)?.name.bn : CATALOGUE.find((c) => c.id === about)?.name) ?? about;
  return o.reports.length === 0 ? <p className="empty">{t('noReports')}</p> : (
    <ul className="lines">{o.reports.map((r) => { const to = go(r.about); return <li key={r.id} data-over={r.done}><div><b>{t(`k_${r.kind}`)}</b> {to ? <Go to={to} shell={shell}>{name(r.about)}</Go> : r.about}<p className="old-text">{r.text}</p><small>{[r.contact, moment(r.at)].filter(Boolean).join(', ')}</small></div>
      <div className="row"><Check label={t('handled')} checked={r.done} onChange={(done) => { if (!busy) void send('PUT', `/reports/${r.id}`, { done }); }} /><button className="icon" aria-label={t('remove')} title={t('remove')} onClick={() => void send('DELETE', `/reports/${r.id}`, undefined, t('removed'))}><Icon name="x" /></button></div></li>; })}</ul>
  );
}

function Lists({ o, send, busy }: Of) {
  const { t, lang } = useI18n();
  const [edit, setEdit] = useState<{ id: string; name: string } | null>(null);
  const all = [...ROUTES.map((r) => ({ id: `w:${r.id}`, name: r.name[lang] })), ...CATALOGUE.map((c) => ({ id: c.id, name: `${c.name}, ${c.country[lang]}` }))];
  return (
    <section><p>{t('listsText')}</p><ul className="lines">{all.map((x) => <li key={x.id}><div><b>{x.name}</b>{o.fixes[x.id] && <small>{o.fixes[x.id]!.hidden ? t('hideIt') : t('fixed')}: {o.fixes[x.id]!.note.bn}</small>}</div><button className="quiet line" onClick={() => setEdit(x)}>{t('fixIt')}</button></li>)}</ul>
      {edit && <FixForm key={edit.id} {...edit} old={o.fixes[edit.id]} {...{ send, busy }} onClose={() => setEdit(null)} />}</section>
  );
}
function FixForm({ id, name, old, send, busy, onClose }: { id: string; name: string; old: Fix | undefined; send: Send; busy: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const [f, setF] = useState<Fix>(old ?? { hidden: false, note: { bn: '', en: '' }, opens: null, deadline: null, clock: null, checked: null });
  const date = (k: 'opens' | 'deadline' | 'checked', label: Word) => <Field label={t(label)}><input type="date" value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value || null })} /></Field>;
  return (
    <Sheet title={name} onClose={onClose}><Form onSubmit={async () => { if (await send('PUT', `/fixes/${encodeURIComponent(id)}`, f, t('saved'))) onClose(); }}>
      <Field label={t('inBn', { x: t('newerNote') })}><textarea rows={2} maxLength={400} value={f.note.bn} onChange={(e) => setF({ ...f, note: { ...f.note, bn: e.target.value } })} /></Field><Field label={t('inEn', { x: t('newerNote') })}><textarea rows={2} maxLength={400} value={f.note.en} onChange={(e) => setF({ ...f, note: { ...f.note, en: e.target.value } })} /></Field>
      {!id.startsWith('w:') && <div className="three">{date('opens', 'opens1')}{date('deadline', 'deadline')}<Field label={t('clock')}><input type="time" value={f.clock ?? ''} onChange={(e) => setF({ ...f, clock: e.target.value || null })} /></Field></div>}
      {date('checked', 'checked1')}<Check label={t('hideIt')} checked={f.hidden} onChange={(hidden) => setF({ ...f, hidden })} />
      <div className="row between">{old ? <button type="button" className="link bad" disabled={busy} onClick={async () => { if (await send('DELETE', `/fixes/${encodeURIComponent(id)}`, undefined, t('saved'))) onClose(); }}>{t('unfix')}</button> : <span />}<button className="main" disabled={busy}>{t('save')}</button></div></Form></Sheet>
  );
}

function SettingsForm({ o, send, busy }: Of) {
  const { t } = useI18n();
  const [f, setF] = useState<Settings>(o.settings);
  const [rates, setRates] = useState<Record<string, string>>(() => Object.fromEntries(CURRENCIES.filter((c) => c !== 'BDT').map((c) => [c, String(o.settings.rates[c] ?? RATES[c])])));
  const [who, setWho] = useState<{ email: string; role: 'member' | 'editor' | 'owner' }>({ email: '', role: 'editor' });
  const line = (k: 'owner' | 'email' | 'phone' | 'address', label: Word) => <Field label={t(label)}><input type={k === 'email' ? 'email' : 'text'} maxLength={200} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>;
  const two = (k: 'name' | 'banner', label: Word, hint?: Word) => <div className="two">{(['bn', 'en'] as const).map((l) => <Field key={l} label={t(l === 'bn' ? 'inBn' : 'inEn', { x: t(label) })} hint={hint && t(hint)}><input maxLength={k === 'name' ? 40 : 200} value={f[k][l]} onChange={(e) => setF({ ...f, [k]: { ...f[k], [l]: e.target.value } })} /></Field>)}</div>;
  return (
    <div className="narrow">
      <Form onSubmit={() => { const changed = Object.fromEntries(Object.entries(rates).map(([c, v]) => [c, whole(v)]).filter(([c, v]) => v && v !== RATES[c as Currency])); void send('PUT', '/settings', { ...f, rates: changed }, t('saved')); }}>
        {two('name', 'set_name', 'set_nameHint')}{line('owner', 'set_owner')}<div className="two">{line('email', 'email')}{line('phone', 'cv_phone')}</div>{line('address', 'cv_address')}{two('banner', 'set_banner')}
        <fieldset><legend>{t('set_rates')}</legend><div className="rates">{Object.keys(rates).map((c) => <Field key={c} label={c}><input inputMode="decimal" value={rates[c]} onChange={(e) => setRates({ ...rates, [c]: e.target.value })} /></Field>)}</div><Field label={t('set_ratesDay')}><input type="date" value={f.ratesDay ?? ''} onChange={(e) => setF({ ...f, ratesDay: e.target.value || null })} /></Field></fieldset>
        <div className="row end"><button className="main" disabled={busy}>{t('save')}</button></div></Form>
      <section><h2>{t('helpers')}</h2><p className="hint">{t('helpersText')}</p><ul className="lines">{o.helpers.map((h) => <li key={h.email}><div><b>{h.name}</b><small>{h.email}</small></div><select aria-label={`${t('role')}: ${h.name}`} value={h.role} disabled={busy} onChange={(e) => void send('PUT', '/helpers', { email: h.email, role: e.target.value }, t('saved'))}>{(['member', 'editor', 'owner'] as const).map((r) => <option key={r} value={r}>{t(`ro_${r}`)}</option>)}</select></li>)}</ul>
        <Form onSubmit={async () => { if (await send('PUT', '/helpers', who, t('saved'))) setWho({ email: '', role: 'editor' }); }}><div className="two"><Field label={t('email')}><input required type="email" value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} /></Field><Field label={t('role')}><select value={who.role} onChange={(e) => setWho({ ...who, role: e.target.value as typeof who.role })}><option value="editor">{t('ro_editor')}</option><option value="owner">{t('ro_owner')}</option></select></Field></div><div className="row end"><button className="quiet line" disabled={busy}>{t('add')}</button></div></Form></section>
    </div>
  );
}

function Log({ o }: Of) {
  const { t, moment } = useI18n();
  return <ul className="lines">{o.log.map((l, i) => <li key={i}><div><b>{l.who}</b> {t(`did_${l.did}` as Word)}{l.about && `: ${l.about}`}</div><small>{moment(l.at)}</small></li>)}</ul>;
}
