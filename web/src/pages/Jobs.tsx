import { useMemo, useState } from 'react';
import { withCountries } from '../../../shared/check.js';
import { addDays, dhakaNow } from '../../../shared/dates.js';
import { inLang, jobStatus, lines, nextDay, type Job, type JobStatus, type Now } from '../../../shared/jobs.js';
import { monthly } from '../../../shared/money.js';
import { PORTALS, routeById } from '../../../shared/routes.js';
import type { Shell } from '../App.js';
import { saveDeadlines } from '../files.js';
import { useI18n, type I18n } from '../i18n.js';
import { useRates, useSite } from '../site.js';
import { Icon, Tabs } from '../ui.js';
import type { PageProps } from './Desk.js';
import { Listen, Report, Share, WhatsApp } from './Tell.js';
import { Go } from './Scholarships.js';

const RANK: Record<JobStatus, number> = { open: 0, unsure: 1, over: 2 };
/** Names of weekdays come from any week: 3 January 2027 is a Sunday. */
const dayOfWeek = (n: number) => addDays('2027-01-03', n);

export function when(j: Job, now: Now, { t, dayShort, weekday }: I18n): { text: string; status: JobStatus; next: string | null; urgent: boolean } {
  const today = now.day;
  const status = jobStatus(j, now);
  const next = nextDay(j, now);
  const text = status === 'over' ? t('jobOver') : status === 'unsure' ? t('jobUnsure') : !next ? t('jobOpen') : next === today ? t('jobToday')
    : j.weekly !== null ? t('everyWeek', { d: weekday(dayOfWeek(j.weekly)) }) : j.days.includes(next) ? t('interviewOn', { d: dayShort(next) }) : `${t('deadline')}: ${dayShort(next)}`;
  return { text, status, next, urgent: !!next && next <= addDays(today, 3) };
}
const costText = (j: Job, { t, num }: I18n) => (j.cost === null ? t('costSee') : j.cost === 0 ? t('costNone') : t('costOf', { n: num(j.cost) }));

export function JobRows({ list, shell }: { list: Job[]; shell: Shell }) {
  const i18n = useI18n();
  const { t, num, lang, dayShort } = i18n;
  const { rates } = useRates();
  const now = dhakaNow();
  return (
    <ul className="index">{list.map((j) => {
      const w = when(j, now, i18n);
      const mark = w.status === 'over' ? null : w.next;
      return (
        <li key={j.id} data-status={w.status === 'over' ? 'closed' : 'open'}><Go to={`/j/${j.id}`} shell={shell}>
          <span className="mark" data-status={w.status === 'open' ? 'open' : 'closed'} aria-hidden="true">{mark ? <><b>{num(Number(mark.slice(8)))}</b><i>{dayShort(mark).replace(/[\d০-৯\s]+/g, '')}</i></> : <Icon name="day" />}</span>
          <span className="index-name"><b>{inLang(j.title, lang)}</b><span>{j.employer}, {inLang(j.country, lang)}</span></span>
          <span className="index-money">{j.pay && t('aMonth', { n: num(Math.round(monthly(j.pay, rates) / 100) * 100) })}<small>{costText(j, i18n)}</small></span>
          <span className="index-state"><b data-urgent={w.urgent}>{w.text}</b><small>{[j.sex !== 'any' && t(j.sex === 'f' ? 'forWomen' : 'forMen'), j.seats && t('seats', { n: num(j.seats) })].filter(Boolean).join(', ')}</small></span>
        </Go></li>
      );
    })}</ul>
  );
}
export const openJobs = (jobs: Job[], now = dhakaNow()) => jobs.filter((j) => jobStatus(j, now) !== 'over')
  .sort((a, b) => RANK[jobStatus(a, now)] - RANK[jobStatus(b, now)] || (nextDay(a, now) ?? '9').localeCompare(nextDay(b, now) ?? '9') || (b.seats ?? 0) - (a.seats ?? 0));

export function Jobs({ shell, p }: { shell: Shell; p: PageProps | null }) {
  const { t, lang, day } = useI18n();
  const { site } = useSite();
  const [look, setLook] = useState('');
  const [who, setWho] = useState<'any' | 'f' | 'm'>(p?.d.profile.sex ?? 'any');
  const [which, setWhich] = useState<'open' | 'over'>('open');
  const list = useMemo(() => {
    const asked = look.normalize('NFC').toLowerCase().split(/\s+/).filter(Boolean);
    const base = which === 'open' ? openJobs(site.jobs) : site.jobs.filter((j) => jobStatus(j, dhakaNow()) === 'over').sort((a, b) => (b.days.at(-1) ?? b.deadline ?? '').localeCompare(a.days.at(-1) ?? a.deadline ?? ''));
    return base.filter((j) => (who === 'any' || j.sex === 'any' || j.sex === who)).filter((j) => { const x = withCountries(`${j.title.bn} ${j.title.en} ${j.employer} ${j.country.bn} ${j.country.en}`).normalize('NFC').toLowerCase(); return asked.every((w) => x.includes(w)); });
  }, [site.jobs, look, who, which]);
  return (
    <>
      <header className="head"><div><h1>{t('jobsTitle')}</h1><p>{t('jobsText')}</p></div></header>
      <div className="sieve"><input type="search" aria-label={t('jobSearch')} placeholder={t('jobSearch')} value={look} onChange={(e) => setLook(e.target.value)} />
        <Tabs label={t('forWho')} value={who} onChange={setWho} options={[['any', t('all')], ['f', t('forWomen')], ['m', t('forMen')]]} />
        <Tabs label={t('show')} value={which} onChange={setWhich} options={[['open', t('openJobs')], ['over', t('overJobs')]]} /></div>
      {list.length ? <JobRows list={list} shell={shell} /> : <p className="empty">{t('noJobs')}</p>}
      <p className="strip">{t('noMoney')}</p>
      <section><header className="head"><div><h2>{t('board')}</h2><p>{t('boardText')}</p></div></header>
        {site.notices.length ? <ul className="lines">{site.notices.map((n) => <li key={n.link}><a href={n.link} target="_blank" rel="noopener noreferrer">{n.title}</a><small>{day(n.day)}</small></li>)}</ul>
          : <p>{t('boardEmpty')} <a href="https://boesl.gov.bd/pages/notices" target="_blank" rel="noopener noreferrer"><Icon name="out" /> boesl.gov.bd</a></p>}</section>
      <section><header className="head"><div><h2>{t('portals')}</h2><p>{t('portalsText')} <Go to="/cv" shell={shell}>{t('cvTitle')}</Go></p></div></header>
        <ul className="lines">{PORTALS.map((x) => <li key={x.href}><a href={x.href} target="_blank" rel="noopener noreferrer"><Icon name="out" /> {x.title[lang]}</a><span>{x.what[lang]}</span></li>)}</ul></section>
    </>
  );
}

export function JobPage({ id, shell, p, onJoin }: { id: string; shell: Shell; p: PageProps | null; onJoin?: () => void }) {
  const i18n = useI18n();
  const { t, lang, num, day, dayYear, clock, join, weekday } = i18n;
  const { site } = useSite();
  const { rates } = useRates();
  const now = dhakaNow();
  const j = site.jobs.find((x) => x.id === id);
  if (!j) return <p className="empty">{t('e_not_found')} <Go to="/jobs" shell={shell}>{t('allJobs')}</Go></p>;
  const w = when(j, now, i18n);
  const say = (x: { bn: string; en: string }) => inLang(x, lang);
  const title = `${say(j.title)}, ${say(j.country)}`;
  const taken = p?.d.applications.find((a) => a.listed === `j:${j.id}`);
  const route = routeById(j.route);
  const at = j.clock ? clock(j.clock) : '';
  const ahead = j.days.filter((d) => w.next !== null && d >= w.next);
  const ages = j.ageFrom !== null && j.ageTo !== null ? t('ageRange', { a: num(j.ageFrom), b: num(j.ageTo) }) : j.ageFrom !== null ? t('ageFrom', { a: num(j.ageFrom) }) : j.ageTo !== null ? t('ageTo', { b: num(j.ageTo) }) : null;
  const pay = j.pay && `${new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', { style: 'currency', currency: j.pay.cur, currencyDisplay: 'code', maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(j.pay.amount)} / ${t(`per_${j.pay.per}`)}`;
  const take = async () => {
    if (!p) return onJoin?.();
    const items = (route?.items ?? routeById('saudi')!.items).map((i) => ({ kind: i.kind, title: i.title[lang] }));
    const note = [at && ahead.length > 0 && `${ahead.map((d) => day(d)).join(', ')}: ${at}`, say(j.place), j.phone].filter(Boolean).join('\n');
    if (await p.send('POST', '/applications', { listed: `j:${j.id}`, name: say(j.title), country: say(j.country), place: j.employer, level: 'work', link: j.source, deadline: w.next, clock: j.clock ?? '23:59', note, items }, t('saved'))) shell.go('/');
  };
  const spoken = [title, j.employer, w.text, at, say(j.place), pay, costText(j, i18n), say(j.costNote), ages, ...lines(say(j.needs)), t('bring'), ...lines(say(j.bring)), t('gives'), ...lines(say(j.gives)), t('noMoney')].filter(Boolean).join(lang === 'bn' ? '। ' : '. ');
  return (
    <>
      <Go to="/jobs" shell={shell} className="back"><Icon name="left" /> {t('allJobs')}</Go>
      <header className="one-head"><div><h1>{say(j.title)}</h1><p>{[j.employer, say(j.country), j.origin === 'agency' ? t('o_agency', { n: j.licence }) : t(`o_${j.origin}`)].join(', ')}</p></div></header>
      <div className="strip"><p><b data-urgent={w.urgent}>{w.text}</b>{w.status !== 'over' && at && `, ${at}`}</p>
        {ahead.length > 1 && <p>{ahead.map((d) => `${weekday(d)} ${day(d)}`).join(', ')}</p>}
        {w.status !== 'open' && <p>{t(w.status === 'over' ? 'overText' : 'unsureText')}</p>}</div>
      <div className="row">
        {taken ? <Go to={`/a/${taken.id}`} shell={shell} className="main">{t('openTaken')}</Go> : w.status !== 'over' && <button className="main" disabled={p?.busy} onClick={() => void take()}>{t('openEnvelope')}</button>}
        {ahead.length > 0 && <button className="quiet line" onClick={() => saveDeadlines(ahead.map((d) => ({ id: `${j.id}-${d}`, title: `${title}: ${j.employer}`, day: d, clock: j.clock ?? '09:00', link: j.source })))}><Icon name="day" /> {t('calendar')}</button>}
        <WhatsApp text={`${title}\n${j.employer}\n${w.text}${at && `, ${at}`}`} path={`/j/${j.id}`} /><Share title={title} path={`/j/${j.id}`} /><Listen text={spoken} /></div>
      <div className="detail">
        <div>
          <section><h2>{t('whoCan')}</h2><ul className="dots"><li>{t(j.sex === 'any' ? 'anyone' : j.sex === 'f' ? 'forWomen' : 'forMen')}{j.seats && `, ${t('seats', { n: num(j.seats) })}`}</li>{ages && <li>{ages}</li>}{lines(say(j.needs)).map((x) => <li key={x}>{x}</li>)}</ul></section>
          {j.bring.bn && <section><h2>{t('bring')}</h2><ul className="dots">{lines(say(j.bring)).map((x) => <li key={x}>{x}</li>)}</ul></section>}
          {j.gives.bn && <section><h2>{t('gives')}</h2><ul className="dots">{lines(say(j.gives)).map((x) => <li key={x}>{x}</li>)}</ul></section>}
        </div>
        <aside>
          <section><h2>{t('pay')}</h2>{pay ? <p><b className="big">{pay}</b><small>{join(j.pay!.cur !== 'BDT' && t('aMonth', { n: num(Math.round(monthly(j.pay!, rates) / 100) * 100) }), say(j.payNote))}</small></p> : <p>{say(j.payNote) || t('costSee')}</p>}</section>
          <section><h2>{t('yourCost')}</h2><p><b className="big">{costText(j, i18n)}</b><small>{say(j.costNote)}</small></p></section>
          {j.place.bn && <section><h2>{t('placeTime')}</h2><p>{say(j.place)}</p><p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(j.place.en || j.place.bn)}`} target="_blank" rel="noopener noreferrer"><Icon name="out" /> {t('onMap')}</a></p></section>}
          {j.phone && <section><h2>{t('callThem')}</h2><ul className="links">{j.phone.split(',').map((x) => x.trim()).filter(Boolean).map((x) => <li key={x}><a href={`tel:${x.replace(/[^\d+]/g, '')}`}>{x}</a></li>)}</ul></section>}
          <section><h2>{t('source')}</h2><p><a href={j.source} target="_blank" rel="noopener noreferrer"><Icon name="out" /> {new URL(j.source).hostname.replace(/^www\./, '')}</a></p><small>{join(j.noticed && `${t('j_noticed')}: ${dayYear(j.noticed)}`, t('checkedOn', { d: dayYear(j.checked) }))}</small></section>
          {route && <p><Go to={`/w/${route.id}`} shell={shell}>{route.name[lang]}</Go></p>}
          <Report about={`j:${j.id}`} />
        </aside>
      </div>
      <p className="strip">{t('noMoney')}</p>
    </>
  );
}
