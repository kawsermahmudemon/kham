import { useState } from 'react';
import { NO_PROFILE, type Profile } from '../../../shared/check.js';
import { addDays, dhakaNow, today as dhakaToday } from '../../../shared/dates.js';
import { jobStatus } from '../../../shared/jobs.js';
import { monthly } from '../../../shared/money.js';
import { HARD, type Route } from '../../../shared/routes.js';
import { match, points, ranked, type Answers, type Match, type PointAnswers } from '../../../shared/work.js';
import { remember, type Shell } from '../App.js';
import { Stamp } from '../Envelope.js';
import { saveDeadlines } from '../files.js';
import { useI18n, type I18n } from '../i18n.js';
import { useLists, useRates, useSite } from '../site.js';
import { Check, Field, Icon } from '../ui.js';
import type { PageProps } from './Desk.js';
import { JobRows, openJobs } from './Jobs.js';
import { Go } from './Scholarships.js';
import { Listen, Report, Share, WhatsApp } from './Tell.js';
import { guideFor } from '../../../shared/guide.js';

const MONEY = [5_000, 60_000, 150_000, 300_000, 5_000_000] as const;
const EMPTY: Answers = { sex: null, school: null, money: null, talk: null, born: null };
const kept = (): Answers => { try { return { ...EMPTY, ...JSON.parse(remember('answers') ?? '{}') as Partial<Answers> }; } catch { return EMPTY; } };
const ageOn = (born: string | null, today: string) => (born ? String(Math.floor((Date.parse(today) - Date.parse(born)) / 31_557_600_000)) : '');

/** The five answers: on the desk for someone signed in, otherwise only on this device. */
export function useAnswers(p: PageProps | null): [Answers, (a: Partial<Answers>) => void] {
  const [guest, setGuest] = useState(kept);
  const own = p?.d.profile;
  const [draft, setDraft] = useState<Partial<Answers>>({});
  if (!p || !own) return [guest, (a) => { const next = { ...guest, ...a }; remember('answers', JSON.stringify(next)); setGuest(next); }];
  const now: Answers = { sex: own.sex, school: own.school, money: own.money, talk: own.talk, born: own.born, ...draft };
  return [now, (a) => { const next = { ...draft, ...a }; setDraft(next); void p.send('PUT', '/profile', { ...NO_PROFILE, ...own, ...next } satisfies Profile); }];
}

export const costOf = (r: Route, { t, num }: I18n) => (r.cost.most === 0 ? t('costZero') : r.cost.least !== null && r.cost.most !== null ? t('costRange', { a: num(r.cost.least), b: num(r.cost.most) }) : r.cost.least !== null ? t('costFrom', { n: num(r.cost.least) }) : t('costUnknown'));
const why = (r: Route, m: Match, { t, join }: I18n) => (m.no.length ? join(...m.no.map((x) => t(x === 'sex' ? (r.sex === 'f' ? 'r_sex_f' : 'r_sex_m') : `r_${x}`))) : m.unknown.length ? `${t('unsureBecause')} ${m.unknown.map((x) => t(x === 'money' && r.cost.least !== null ? 'u_purse' : `u_${x}`)).join(', ')}` : '');

export function WorkPage({ shell, p }: { shell: Shell; p: PageProps | null }) {
  const i18n = useI18n();
  const { t, num, lang } = i18n;
  const { rates } = useRates();
  const { routes } = useLists();
  const today = p?.d.today ?? dhakaToday();
  const [a, set] = useAnswers(p);
  const [age, setAge] = useState(() => ageOn(a.born, today));
  const asked = Object.values(a).some((v) => v !== null);
  const list = ranked(routes, a, today);
  const pick = <K extends keyof Answers>(k: K, v: Answers[K]) => set({ [k]: a[k] === v ? null : v });
  const choice = <K extends 'sex' | 'school' | 'money' | 'talk'>(k: K, options: [NonNullable<Answers[K]>, string][]) => (
    <fieldset className="quiz"><legend>{t(`q_${k}`)}</legend><div>{options.map(([v, label]) => <button key={String(v)} type="button" aria-pressed={a[k] === v} onClick={() => pick(k, v as Answers[K])}>{label}</button>)}</div></fieldset>);
  return (
    <>
      <header className="head"><div><h1>{t('workTitle')}</h1><p>{t('workText').split(lang === 'bn' ? '। ' : '. ')[0]}{lang === 'bn' ? '। ' : '. '}{p ? t('workTextIn') : t('workText').split(lang === 'bn' ? '। ' : '. ').slice(1).join(' ')}</p></div></header>
      <div className="quizzes">
        {choice('sex', [['f', t('a_f')], ['m', t('a_m')]])}
        <fieldset className="quiz"><legend>{t('q_age')}</legend><div><input inputMode="numeric" aria-label={t('q_age')} maxLength={2} value={age} onChange={(e) => {
          const raw = e.target.value.replace(/[০-৯]/g, (c) => String('০১২৩৪৫৬৭৮৯'.indexOf(c))).replace(/\D/g, '');
          setAge(raw);
          // The middle of the year of age, so a birthday this month does not tip it over.
          const n = Number(raw);
          if (raw === '' || (n >= 10 && n <= 90)) set({ born: raw === '' ? null : n === Number(ageOn(a.born, today)) ? a.born : addDays(today, -Math.round((n + .5) * 365.25)) });
        }} /></div></fieldset>
        {choice('school', ([0, 10, 12, 16] as const).map((s) => [s, t(`a_s${s}`)]))}
        {choice('money', MONEY.map((m, i) => [m, t(`a_m${(i + 1) as 1 | 2 | 3 | 4 | 5}`)]))}
        {choice('talk', (['none', 'learn', 'have'] as const).map((x) => [x, t(`a_${x}`)]))}
      </div>
      <ul className="index">{list.map(({ r, m }) => (
        <li key={r.id} data-status={asked && m.verdict === 'no' ? 'closed' : 'open'}><Go to={`/w/${r.id}`} shell={shell} className="way">
          <span className="index-name"><b>{r.name[lang]}</b><span>{r.through[lang]}</span></span>
          <span className="index-money"><strong>{costOf(r, i18n)}</strong><small>{r.pay ? t('aMonth', { n: num(Math.round(monthly(r.pay, rates) / 500) * 500) }) : r.payText[lang]}</small></span>
          <span className="index-state">{asked ? <><b className="verdict" data-verdict={m.verdict}><Icon name={m.verdict} /> {t(`m_${m.verdict}`)}</b><small>{why(r, m, i18n)}</small></> : <span>{r.talkText[lang]}</span>}</span></Go></li>))}</ul>
      <section><h2>{t('hard')}</h2><ul className="lines">{HARD.map((h) => <li key={h.country.en}><b>{h.country[lang]}</b><span>{h.why[lang]}</span></li>)}</ul></section>
      <p className="hint">{t('rulesNote')}</p>
    </>
  );
}

export function WayPage({ id, shell, p, onJoin }: { id: string; shell: Shell; p: PageProps | null; onJoin?: () => void }) {
  const i18n = useI18n();
  const { t, lang, num, day, dayYear, join } = i18n;
  const { routes } = useLists();
  const { site } = useSite();
  const { rates } = useRates();
  const [a] = useAnswers(p);
  const today = p?.d.today ?? dhakaToday();
  const r = routes.find((x) => x.id === id);
  if (!r) return <p className="empty">{t('e_not_found')} <Go to="/work" shell={shell}>{t('allWays')}</Go></p>;
  const m = match(r, a, today);
  const asked = Object.values(a).some((v) => v !== null);
  const jobs = openJobs(site.jobs.filter((j) => j.route === r.id)).filter((j) => jobStatus(j, dhakaNow()) === 'open');
  const taken = p?.d.applications.find((x) => x.listed === `w:${r.id}`);
  const days = (r.days ?? []).filter((d) => d.day >= today);
  const fix = site.fixes[`w:${r.id}`];
  const take = async () => {
    if (!p) return onJoin?.();
    if (await p.send('POST', '/applications', { listed: `w:${r.id}`, name: r.name[lang], country: r.country[lang], place: '', level: 'work', link: r.sources.find((s) => s.official)?.href ?? r.sources[0]!.href, deadline: days[0]?.day ?? null, clock: '23:59', note: r.now[lang], items: r.items.map((i) => ({ kind: i.kind, title: i.title[lang] })) }, t('saved'))) shell.go('/');
  };
  const school = r.school === null ? t('schoolSay') : r.school === 0 ? t('schoolAny') : t(`school${r.school}`);
  const ages = r.ages && (r.ages[1] === null ? t('ageFrom', { a: num(r.ages[0]) }) : t('ageRange', { a: num(r.ages[0]), b: num(r.ages[1]) }));
  const spoken = [r.name[lang], r.now[lang], t('howMuch'), costOf(r, i18n), r.cost.text[lang], t('pay'), r.payText[lang], t('whoCan'), ages, school, r.talkText[lang], ...r.needs.map((x) => x[lang]), t('howTo'), ...r.steps.map((x) => x[lang]), t('careful'), ...r.watch.map((x) => x[lang])].filter(Boolean).join(lang === 'bn' ? '। ' : '. ');
  return (
    <>
      <Go to="/work" shell={shell} className="back"><Icon name="left" /> {t('allWays')}</Go>
      <header className="one-head"><div><h1>{r.name[lang]}</h1><p>{r.through[lang]}</p></div></header>
      <div className="strip"><p><b>{t('rightNow')}:</b> {r.now[lang]}</p>{days.map((d) => <p key={d.day}>{day(d.day)}: {d.what[lang]}</p>)}{fix?.note.bn && <p><b>{t('newerNote')}:</b> {(lang === 'en' && fix.note.en) || fix.note.bn}</p>}</div>
      <div className="row">
        {taken ? <Go to={`/a/${taken.id}`} shell={shell} className="main">{t('openTaken')}</Go> : <button className="main" disabled={p?.busy} onClick={() => void take()}>{t('openEnvelope')}</button>}
        <Go to={`/cost/${r.id}`} shell={shell} className="quiet line">{t('countIt')}</Go>
        {days.length > 0 && <button className="quiet line" onClick={() => saveDeadlines(days.map((d) => ({ id: `${r.id}-${d.day}`, title: d.what[lang], day: d.day, clock: '09:00', link: r.sources[0]!.href })))}><Icon name="day" /> {t('calendar')}</button>}
        <WhatsApp text={`${r.name[lang]}\n${t('howMuch')}: ${costOf(r, i18n)}`} path={`/w/${r.id}`} /><Share title={r.name[lang]} path={`/w/${r.id}`} /><Listen text={spoken} /></div>
      {jobs.length > 0 && <section><h2>{t('jobsHere')}</h2><JobRows list={jobs} shell={shell} /></section>}
      <div className="detail">
        <div>
          <section><h2>{t('whoCan')}</h2>{asked && <p className="verdict" data-verdict={m.verdict}><Icon name={m.verdict} /> {t(`m_${m.verdict}`)} <small>{why(r, m, i18n)}</small></p>}
            <ul className="dots">{r.sex !== 'any' && <li>{t(r.sex === 'f' ? 'r_sex_f' : 'r_sex_m')}</li>}{ages && <li>{ages}</li>}<li>{school}</li><li>{t('language1')}: {r.talkText[lang]}</li>{r.needs.map((x) => <li key={x.en}>{x[lang]}</li>)}</ul></section>
          {r.id === 'germany-card' && <Points />}
          <section><h2>{t('howTo')}</h2><ol className="steps">{r.steps.map((x) => <li key={x.en}>{x[lang]}</li>)}</ol></section>
          <section><h2>{t('careful')}</h2><ul className="dots warn">{r.watch.map((x) => <li key={x.en}>{x[lang]}</li>)}</ul></section>
        </div>
        <aside>
          <section><h2>{t('howMuch')}</h2><p><b className="big">{costOf(r, i18n)}</b><small>{r.cost.text[lang]}</small></p></section>
          <section><h2>{t('pay')}</h2><p>{r.pay && <b className="big">{t('aMonth', { n: num(Math.round(monthly(r.pay, rates) / 500) * 500) })}</b>}<small>{r.payText[lang]}</small></p></section>
          <section><h2>{t('whatYouGet')}</h2><ul className="dots">{r.gives.map((x) => <li key={x.en}>{x[lang]}</li>)}</ul></section>
          <section><h2>{t('needs')}</h2><ul className="needs">{r.items.map((i, n) => { const g = guideFor(i.kind, i.title[lang]); return <li key={n}><Stamp kind={i.kind} state="ready" /><span>{i.title[lang]}{g && g.id !== 'transcript' && g.id !== 'apostille' && <Go to={`/guide/${g.id}`} shell={shell}>{t('howToGet')}</Go>}</span></li>; })}</ul></section>
          <section><h2>{t('sources')}</h2><ul className="links">{r.sources.map((s) => <li key={s.href}><a href={s.href} target="_blank" rel="noopener noreferrer"><Icon name="out" /> {s.title[lang]}</a> <small>{t(s.official ? 'officialTag' : 'pressTag')}</small></li>)}</ul><small>{join(t('checkedOn', { d: dayYear(r.checked) }), t('rulesNote'))}</small></section>
          <Report about={`w:${r.id}`} />
        </aside>
      </div>
    </>
  );
}

/** Germany's own points table, to fill in. */
function Points() {
  const { t, num } = useI18n();
  const [f, setF] = useState<PointAnswers>({ partly: false, shortage: false, years: 0, german: 'none', english: 'less', age: 'under35', stayed: false, partner: false });
  const out = points(f);
  return (
    <section><h2>{t('pointsTitle')}</h2><div className="form">
      <div className="two"><Field label={t('p_german')}><select value={f.german} onChange={(e) => setF({ ...f, german: e.target.value as PointAnswers['german'] })}><option value="none">{t('g0')}</option><option value="a1">A1</option><option value="a2">A2 ({num(1)})</option><option value="b1">B1 ({num(2)})</option><option value="b2">B2 + ({num(3)})</option></select></Field>
        <Field label={t('p_english')}><select value={f.english} onChange={(e) => setF({ ...f, english: e.target.value as PointAnswers['english'] })}><option value="less">{t('e0')}</option><option value="b2">B2</option><option value="c1">{t('eC1')}</option></select></Field></div>
      <div className="two"><Field label={t('p_years')}><select value={f.years} onChange={(e) => setF({ ...f, years: Number(e.target.value) as PointAnswers['years'] })}><option value={0}>{t('y0')}</option><option value={2}>{t('y2')}</option><option value={5}>{t('y5')}</option></select></Field>
        <Field label={t('p_age')}><select value={f.age} onChange={(e) => setF({ ...f, age: e.target.value as PointAnswers['age'] })}><option value="under35">{t('ag1')}</option><option value="to40">{t('ag2')}</option><option value="over">{t('ag3')}</option></select></Field></div>
      {(['partly', 'shortage', 'stayed', 'partner'] as const).map((k) => <Check key={k} label={t(`p_${k}`)} checked={f[k]} onChange={(v) => setF({ ...f, [k]: v })} />)}
      <p className="strip" role="status"><b>{t('pointsOut', { n: num(out.points) })}</b> {t(out.enough ? 'pointsYes' : out.language ? 'pointsNo' : 'pointsTalk')}</p></div></section>
  );
}
