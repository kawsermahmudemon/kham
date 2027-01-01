import { useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import { byId, CATALOGUE, clockOf, statusOf, type Listed, type Status } from '../../../shared/catalogue.js';
import { check, LEVELS, NO_PROFILE, sumUp, withCountries, type Finding, type Level, type Verdict } from '../../../shared/check.js';
import { addDays, today as dhakaToday } from '../../../shared/dates.js';
import { GUIDE, guideFor, type Guide } from '../../../shared/guide.js';
import type { Data } from '../api.js';
import { remember, type Shell } from '../App.js';
import { Stamp } from '../Envelope.js';
import { saveDeadlines } from '../files.js';
import { useI18n, type I18n } from '../i18n.js';
import { Icon, Tabs, useSay } from '../ui.js';
import { daysTo, type PageProps } from './Desk.js';
import { Door } from './Front.js';

/** Signed in, `p` checks the rules and starts envelopes. Signed out, the same pages can be read and shared. */
interface Props { shell: Shell; p: PageProps | null; onJoin?: () => void }
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

const firstLevel = (d: Data | undefined): Level => {
  const last = remember('level') as Level | null;
  return last && LEVELS.includes(last) ? last : d && d.profile.bachelor === null && d.profile.hsc !== null ? 'bachelor' : 'master';
};
/** A link that opens inside the app, and still opens in a new tab when asked to. */
export function Go({ to, shell, children, className }: { to: string; shell: Shell; children: ReactNode; className?: string }) {
  return <a href={to} className={className} onClick={(e: MouseEvent) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) { e.preventDefault(); shell.go(to); } }}>{children}</a>;
}

/** Months from today until one in which it usually takes applications. */
const wait = (c: Listed, today: string) => Math.min(...c.months.map((m) => (m - Number(today.slice(5, 7)) + 12) % 12), 12);
const nextMonth = (c: Listed, today: string) => (c.months.length ? ((Number(today.slice(5, 7)) - 1 + wait(c, today)) % 12) + 1 : undefined);
const monthDay = (m: number) => `2027-${String(m).padStart(2, '0')}-01`;

function say(c: Listed, status: Status, today: string, { t, num, dayShort, monthName }: I18n): { text: string; round: [string, string] | null; urgent: boolean } {
  const split = (d: string): [string, string] => [num(Number(d.slice(8))), dayShort(d).replace(/[\d০-৯\s]+/g, '')];
  if (status === 'open') { const left = daysTo(today, c.deadline!.day); return { text: left ? t('daysLeft', { n: num(left) }) : t('lastDay'), round: split(c.deadline!.day), urgent: left <= 14 }; }
  const m = nextMonth(c, today);
  if (status === 'soon') return { text: c.opens && c.opens > today ? t('opensOn', { d: dayShort(c.opens) }) : t('opensIn', { m: monthName(monthDay(m!)) }), round: c.opens && c.opens > today ? split(c.opens) : ['', monthName(monthDay(m!), true)], urgent: false };
  if (status === 'varies') return { text: t(c.months.includes(Number(today.slice(5, 7))) ? 'byCourseNow' : 'byCourse'), round: null, urgent: false };
  return { text: m ? t('closedUntil', { m: monthName(monthDay(m)) }) : t('roundOver'), round: m ? ['', monthName(monthDay(m), true)] : null, urgent: false };
}

/** A round postmark with the day that matters. */
const Mark = ({ round, status }: { round: [string, string] | null; status: Status }) => (
  <span className="mark" data-status={status} aria-hidden="true">{round ? <>{round[0] && <b>{round[0]}</b>}<i>{round[1]}</i></> : <Icon name="day" />}</span>
);

function useRules() {
  const { t, lang, num, day } = useI18n();
  return ({ rule: r, have }: Finding, known: boolean): [string, string | null] => {
    const year = (n: number) => num(n).replace(/,/g, '');
    const yours = (x: string) => (known ? t('yours', { x }) : null);
    const mine = (show: (n: number) => string) => yours(have === null ? t('notFilled') : show(Number(have)));
    switch (r.rule) {
      case 'note': return [r[lang], null];
      case 'under': return [t('ru_under', { n: num(r.age) }), mine((n) => t('years', { n: num(n) }))];
      case 'bornFrom': return [t('ru_bornFrom', { d: `${day(r.day)} ${year(Number(r.day.slice(0, 4)))}` }), yours(have === null ? t('notFilled') : year(Number(String(have).slice(0, 4))))];
      case 'marks': return [t('ru_marks', { n: num(r.percent) }), mine((n) => t('about', { n: num(n, 1) }))];
      case 'finished': return [t('ru_finished'), have === null ? yours(t('notFilled')) : null];
      case 'work': return [t('ru_work', { n: num(r.hours) }), mine((n) => num(n))];
      case 'workYears': return [t('ru_workYears', { n: num(r.years) }), mine((n) => t('hoursN', { n: num(n) }))];
      case 'gpa': return [t('ru_gpa', { n: num(r.of4) }), mine((n) => num(n))];
      case 'degreeAtMost': return [t('ru_degreeAtMost', { n: num(r.years) }), mine((n) => t('years', { n: num(n) }))];
      case 'degreeAtLeast': return [t('ru_degreeAtLeast', { n: num(r.years) }), mine((n) => t('years', { n: num(n) }))];
      case 'ielts': return [t('ru_ielts', { n: num(r.band, 1) }), mine((n) => num(n, 1))];
    }
  };
}
const judge = (c: Listed, level: Level, d: Data | undefined, today: string) => {
  const findings = check(c.rules[level] ?? [], level, d?.profile ?? NO_PROFILE, c.deadline && c.deadline.day >= today ? c.deadline.day : today);
  const verdict: Verdict | 'notes' = findings.every((f) => f.rule.rule === 'note') ? 'notes' : sumUp(findings);
  return { findings, verdict };
};

/** One line for each scholarship: the day that matters, what it pays, and whether it fits. */
export function Rows({ list, shell, today, d, level }: { list: Listed[]; shell: Shell; today: string; d?: Data; level?: Level }) {
  const i18n = useI18n();
  const { t, lang } = i18n;
  const known = d ? Object.values(d.profile).some((v) => v !== null) : false;
  return (
    <ul className="index">{list.map((c) => {
      const status = statusOf(c, today);
      const s = say(c, status, today, i18n);
      const verdict = level && known ? judge(c, level, d, today).verdict : null;
      return (
        <li key={c.id} data-status={status}><Go to={`/s/${c.id}`} shell={shell}>
          <Mark round={s.round} status={status} />
          <span className="index-name"><b>{c.name}</b><span>{c.country[lang]}</span></span>
          <span className="index-money">{c.money[lang]}</span>
          <span className="index-state"><b data-urgent={s.urgent}>{s.text}</b>{c.expected && <small>{t('expected')}</small>}
            {d?.applications.some((a) => a.listed === c.id) ? <small>{t('taken')}</small> : verdict && <small className="verdict" data-verdict={verdict}>{verdict !== 'notes' && <Icon name={verdict} />} {t(`v_${verdict}`)}</small>}</span>
        </Go></li>
      );
    })}</ul>
  );
}

export function Find({ shell, p }: Props) {
  const i18n = useI18n();
  const { t, num, monthName } = i18n;
  const d = p?.d;
  const today = d?.today ?? dhakaToday();
  const [level, setLevel] = useState<Level>(() => firstLevel(d));
  const [look, setLook] = useState('');
  const [only, setOnly] = useState<'all' | 'open' | 'fits'>('all');
  const [view, setView] = useState<'list' | 'year'>('list');
  const known = d ? Object.values(d.profile).some((v) => v !== null) : false;
  const rank: Record<Status, number> = { open: 0, soon: 1, varies: 2, closed: 3 };
  const list = useMemo(() => {
    const asked = look.normalize('NFC').toLowerCase().split(/\s+/).filter(Boolean);
    return CATALOGUE.filter((c) => c.levels.includes(level)).map((c) => ({ c, status: statusOf(c, today), ...judge(c, level, d, today) }))
      .filter(({ c }) => { const text = withCountries(`${c.name} ${c.country.bn} ${c.country.en} ${c.id}`).normalize('NFC').toLowerCase(); return asked.every((w) => text.includes(w)); })
      .filter((x) => only === 'all' || (only === 'open' ? x.status !== 'closed' : x.verdict !== 'no'))
      .sort((a, b) => rank[a.status] - rank[b.status] || (a.status === 'open' ? a.c.deadline!.day.localeCompare(b.c.deadline!.day) : 0) || wait(a.c, today) - wait(b.c, today));
  }, [look, only, level, d, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (l: Level) => { remember('level', l); setLevel(l); };
  const month = Number(today.slice(5, 7));
  return (
    <>
      <header className="head"><div><h1>{t('findTitle', { n: num(CATALOGUE.length) })}</h1><p>{d ? t(known ? 'checkedFor' : 'fillMe') : t('findPublic')} {d && !known && <button className="link" onClick={() => shell.go('/me')}>{t('me')}</button>}</p></div>
        <Tabs label={t('level')} value={level} onChange={pick} options={LEVELS.map((l) => [l, t(`l_${l}`)])} /></header>
      <div className="sieve">
        <input type="search" aria-label={t('search')} placeholder={t('search')} value={look} onChange={(e) => setLook(e.target.value)} />
        <Tabs label={t('show')} value={only} onChange={setOnly} options={[['all', t('all')], ['open', t('notClosed')], ...(known ? [['fits', t('mayFit')] as ['fits', string]] : [])]} />
        <Tabs label={t('view')} value={view} onChange={setView} options={[['list', t('asList')], ['year', t('asYear')]]} />
      </div>
      {list.length === 0 && <p className="empty">{t('nothing')}</p>}
      {view === 'list' ? (
        <Rows list={list.map((x) => x.c)} shell={shell} today={today} d={d} level={level} />
      ) : (
        <div className="year"><div className="year-row year-head" aria-hidden="true"><span />{MONTHS.map((m) => <span key={m} data-now={m === month}>{monthName(monthDay(m), true)}</span>)}</div>
          {list.map(({ c }) => <Go key={c.id} to={`/s/${c.id}`} shell={shell} className="year-row"><span className="year-name"><b>{c.name}</b><small>{c.months.length ? c.months.map((m) => monthName(monthDay(m))).join(', ') : t('byCourse')}</small></span>
            {MONTHS.map((m) => <span key={m} className="cell" data-on={c.months.includes(m)} data-now={m === month} aria-hidden="true" />)}</Go>)}</div>
      )}
      <p className="hint">{t('rulesNote')} {t('notListed')}</p>
      <p className="hint">{t('notFromHere')} <a href="https://www.vliruos.be/icp-connect-scholarship-country-list" target="_blank" rel="noopener noreferrer">VLIRUOS</a></p>
    </>
  );
}

export function Detail({ id, shell, p, onJoin }: Props & { id: string }) {
  const i18n = useI18n();
  const { t, lang, num, day, clock, join } = i18n;
  const tell = useSay();
  const rule = useRules();
  const d = p?.d;
  const today = d?.today ?? dhakaToday();
  const c = byId(id);
  const [level, setLevel] = useState<Level>(() => { const l = firstLevel(d); return !c || c.levels.includes(l) ? l : c.levels[0]!; });
  if (!c) return <p className="empty">{t('e_not_found')} <Go to="/find" shell={shell}>{t('find')}</Go></p>;
  const status = statusOf(c, today);
  const s = say(c, status, today, i18n);
  const { findings, verdict } = judge(c, level, d, today);
  const known = d ? Object.values(d.profile).some((v) => v !== null) : false;
  const taken = d?.applications.find((a) => a.listed === c.id);
  const live = c.deadline && c.deadline.day >= today ? c.deadline : null;
  const items = c.items.flatMap((i) => (typeof i === 'string' ? [{ kind: i, title: t(`i_${i}`) }] : !i.only || i.only.includes(level) ? [{ kind: i.kind, title: i.title[lang] }] : []));
  const many: Record<string, number> = {};
  const numbered = items.map((i) => { const n = (many[i.title] = (many[i.title] ?? 0) + 1); return { ...i, title: n > 1 ? `${i.title} ${num(n)}` : i.title }; });
  const dates = [...(live ? [{ id: c.id, title: `${t('deadline')}: ${c.name}`, day: live.day, clock: clockOf(live), link: c.source }] : []),
    ...(c.opens && c.opens > today ? [{ id: `${c.id}-opens`, title: `${t('opens')}: ${c.name}`, day: c.opens, clock: '09:00', link: c.source }] : []),
    ...(c.later ?? []).filter((l) => l.day >= today).map((l, i) => ({ id: `${c.id}-${i}`, title: `${c.name}: ${l.what[lang]}`, day: l.day, clock: clockOf(l), link: c.source }))];
  const take = async () => {
    if (!p) return onJoin?.();
    const note = [live && !live.clock && t('hourUnknown'), c.expected && t('expectedNote'), ...(c.later ?? []).map((l) => `${l.what[lang]}: ${t('untilClock', { d: day(l.day), c: clock(clockOf(l)) })}`)].filter(Boolean).join('\n');
    if (await p.send('POST', '/applications', { listed: c.id, name: c.name, country: c.country[lang], place: '', level, link: c.source, deadline: live?.day ?? null, clock: live ? clockOf(live) : '23:59', note, items: numbered }, t('saved'))) shell.go('/');
  };
  const share = async () => {
    const url = `${location.origin}/s/${c.id}`;
    try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: c.name, url }); else { await navigator.clipboard.writeText(url); tell(t('copied')); } } catch { /* closed without sharing */ }
  };
  return (
    <>
      <Go to="/find" shell={shell} className="back"><Icon name="left" /> {t('allOfThem')}</Go>
      <header className="one-head"><Mark round={s.round} status={status} />
        <div><h1>{c.name}</h1><p>{join(c.country[lang], c.length[lang])}</p></div></header>
      <div className="strip"><p><b data-urgent={s.urgent}>{join(s.text, ' ').trim()}</b> {c.when[lang]}</p>
        {live && <p>{live.clock ? t('deadlineAt', { d: day(live.day), c: clock(live.clock) }) : t('hourUnknown')}{c.expected && ` ${t('expectedNote')}`}</p>}
        {c.later?.filter((l) => l.day >= today).map((l) => <p key={l.day}>{l.what[lang]}, {t('untilClock', { d: day(l.day), c: clock(clockOf(l)) })}</p>)}</div>
      <div className="row">
        {taken ? <Go to={`/a/${taken.id}`} shell={shell} className="main">{t('openTaken')}</Go> : <button className="main" disabled={p?.busy} onClick={() => void take()}>{t('take')}</button>}
        {dates.length > 0 && <button className="quiet line" onClick={() => saveDeadlines(dates)}><Icon name="day" /> {t('calendar')}</button>}
        <button className="quiet line" onClick={() => void share()}><Icon name="copy" /> {t('shareLink')}</button></div>
      <div className="detail">
        <div>
          <section><header className="head"><h2>{t('f1')}</h2>{c.levels.length > 1 && <Tabs label={t('level')} value={level} onChange={setLevel} options={c.levels.map((l) => [l, t(`l_${l}`)])} />}</header>
            {known && <p className="verdict" data-verdict={verdict}>{verdict !== 'notes' && <Icon name={verdict} />} {t(`v_${verdict}`)}</p>}
            <ul className="rules">{findings.map((f, i) => { const [text, yours] = rule(f, known); return <li key={i} data-verdict={f.rule.rule === 'note' || !known ? 'note' : f.verdict}>{known && f.rule.rule !== 'note' && <Icon name={f.verdict} />}<span>{text}{yours && <small>{yours}</small>}</span></li>; })}</ul>
            {!known && <p className="hint">{t(d ? 'fillMe' : 'joinToCheck')} {d && <button className="link" onClick={() => shell.go('/me')}>{t('me')}</button>}</p>}</section>
          <section><h2>{t('howTo')}</h2><ol className="steps">{c.steps.map((x) => <li key={x.en}>{x[lang]}</li>)}</ol></section>
          <section><h2>{t('goodToKnow')}</h2><ul className="dots">{c.tips.map((x) => <li key={x.en}>{x[lang]}</li>)}</ul></section>
        </div>
        <aside>
          <section><h2>{t('whatYouGet')}</h2><ul className="dots">{c.pays.map((x) => <li key={x.en}>{x[lang]}</li>)}</ul></section>
          <section><h2>{t('needs')}</h2><ul className="needs">{numbered.map((i, n) => { const g = guideFor(i.kind, i.title); return <li key={n}><Stamp kind={i.kind} state="ready" /><span>{i.title}{g && <Go to={`/guide/${g.id}`} shell={shell}>{t('howToGet')}</Go>}</span></li>; })}</ul></section>
          <section><h2>{t('officialPage')}</h2><ul className="links"><li><a href={c.source} target="_blank" rel="noopener noreferrer"><Icon name="out" /> {new URL(c.source).hostname.replace(/^www\./, '')}</a></li>
            {c.more?.map((m) => <li key={m.link}><a href={m.link} target="_blank" rel="noopener noreferrer"><Icon name="out" /> {m.title[lang]}</a></li>)}</ul><small>{join(t('checkedOn', { d: day(c.checked) }), t('rulesNote'))}</small></section>
        </aside>
      </div>
    </>
  );
}

export function GuideText({ g }: { g: Guide }) {
  const { lang } = useI18n();
  return <><ol className="steps">{g.steps.map((x) => <li key={x.en}>{x[lang]}</li>)}</ol><p className="note">{g.watch[lang]}</p>{g.link && <p><a href={g.link.href} target="_blank" rel="noopener noreferrer"><Icon name="out" /> {g.link.title[lang]}</a></p>}</>;
}
export function GuidePage({ open }: { open: string | null }) {
  const { t, lang } = useI18n();
  return (
    <>
      <header className="head"><div><h1>{t('guide')}</h1><p>{t('guideText')}</p></div></header>
      <div className="guide">{GUIDE.map((g) => (
        <details key={g.id} open={g.id === open} ref={(el) => { if (el && g.id === open) el.scrollIntoView({ block: 'center' }); }}><summary><Stamp kind={g.kind} state="ready" /><span><b>{g.title[lang]}</b><small>{t('startBy', { x: g.start[lang] })}</small></span></summary><GuideText g={g} /></details>
      ))}</div>
    </>
  );
}

/** The pages anyone can open from a shared link. */
export function Public({ page, id, shell }: { page: string; id: string | null; shell: Shell }) {
  const { t } = useI18n();
  const [ask, setAsk] = useState<'login' | 'signup' | 'recover' | null>(null);
  const at = (x: string) => (page === x || (x === 'find' && page === 's') ? 'page' as const : undefined);
  return (
    <div className="inside">
      <header className="bar"><Go to="/" shell={shell} className="logo">{t('app')}</Go>
        <nav><button aria-current={at('find')} onClick={() => shell.go('/find')}><Icon name="find" />{t('find')}</button><button aria-current={at('guide')} onClick={() => shell.go('/guide')}><Icon name="papers" />{t('guide')}</button></nav>
        <span className="row tools"><button className="icon" aria-label={t('theme')} title={t('theme')} onClick={shell.toggleTheme}><Icon name="moon" /></button><button className="quiet" onClick={shell.toggleLang}>{t('language')}</button><button className="quiet" onClick={() => setAsk('login')}>{t('login')}</button></span></header>
      <main className="page">{page === 's' && id ? <Detail key={id} id={id} shell={shell} p={null} onJoin={() => setAsk('signup')} /> : page === 'guide' ? <GuidePage open={id} /> : <Find shell={shell} p={null} />}</main>
      {ask && <Door ask={ask} setAsk={setAsk} shell={shell} />}
    </div>
  );
}
export const soonest = (today: string, n: number) => CATALOGUE.filter((c) => statusOf(c, today) === 'open' || (c.opens && c.opens > today && c.opens <= addDays(today, 60)))
  .sort((a, b) => (statusOf(a, today) === 'open' ? a.deadline!.day : a.opens!).localeCompare(statusOf(b, today) === 'open' ? b.deadline!.day : b.opens!)).slice(0, n);
