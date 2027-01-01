import { useState } from 'react';
import type { ItemKind } from '../../../shared/check.js';
import { today } from '../../../shared/dates.js';
import { inLang } from '../../../shared/jobs.js';
import { api } from '../api.js';
import { remember, type Shell } from '../App.js';
import { Envelope } from '../Envelope.js';
import { useI18n } from '../i18n.js';
import { useLists, useSite } from '../site.js';
import { Field, Form, Icon, Sheet, useAction } from '../ui.js';
import { JobRows, openJobs } from './Jobs.js';
import { Go, Rows, soonest } from './Scholarships.js';

type Ask = 'login' | 'signup' | 'recover';
const STUDY: [ItemKind, boolean][] = [['form', true], ['passport', true], ['transcript', true], ['essay', false], ['language', true], ['letter', false]];
const WORK: [ItemKind, boolean][] = [['passport', true], ['photo', true], ['certificate', true], ['health', false], ['visa', false], ['card', false]];

/** Two envelopes on the desk: one going to a university, one to a factory. Each is the door to its side. */
export function Front({ shell }: { shell: Shell }) {
  const { t, lang, num } = useI18n();
  const { scholarships } = useLists();
  const { site } = useSite();
  const now = today();
  const jobs = openJobs(site.jobs).slice(0, 4);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [on, setOn] = useState<Record<string, boolean>>({});
  const demo = useAction();
  const stamps = (of: [ItemKind, boolean][], side: string) => of.map(([kind, at]) => { const id = `${side}${kind}`; const ready = on[id] ?? at; return { id, kind, state: ready ? 'ready' as const : 'todo' as const, label: `${t(`i_${kind}`)}: ${t(ready ? 'st_ready' : 'st_todo')}` }; });
  const stick = (of: [ItemKind, boolean][], side: string) => (id: string) => setOn({ ...on, [id]: !(on[id] ?? of.find(([k]) => `${side}${k}` === id)![1]) });
  const side = (kind: 'study' | 'work', name: string, lines: string[], of: [ItemKind, boolean][]) => {
    const all = stamps(of, kind);
    const done = all.every((s) => s.state === 'ready');
    return <Envelope name={name} lines={lines} foot={done ? t('allOn') : t('tapStamp')} posted={done ? t('allOn') : null} stamps={all} onStamp={stick(of, kind)} />;
  };
  const top = jobs[0];
  return (
    <div className="front">
      <header className="front-top"><strong className="logo">{t('app')}</strong><span className="row"><button className="quiet" onClick={shell.toggleLang}>{t('language')}</button><button className="quiet" onClick={() => setAsk('login')}>{t('login')}</button></span></header>
      <main className="doors"><h1>{t('hero')}</h1>
        <section className="door">{side('study', 'Stipendium Hungaricum', lang === 'bn' ? ['University of Szeged', 'হাঙ্গেরি'] : ['University of Szeged', 'Hungary'], STUDY)}
          <h2>{t('doorStudy')}</h2><p>{t('doorStudyText')}</p><Go to="/find" shell={shell} className="main">{t('doorStudyGo', { n: num(scholarships.length) })}</Go></section>
        <section className="door">{side('work', top ? inLang(top.title, lang) : t('j_title'), top ? [top.employer.replace(/ (Mfg\.|Co\.|Ltd\.).*$/, ''), inLang(top.country, lang)] : ['BOESL'], WORK)}
          <h2>{t('doorWork')}</h2><p>{t('doorWorkText')}</p><Go to="/work" shell={shell} className="main">{t('doorWorkGo')}</Go></section>
      </main>
      <div className="front-lists">
        {jobs.length > 0 && <section><header className="head"><h2>{t('frontJobs')}</h2><Go to="/jobs" shell={shell}>{t('allJobs')}</Go></header><JobRows list={jobs} shell={shell} /></section>}
        <section><header className="head"><h2>{t('frontList')}</h2><Go to="/find" shell={shell}>{t('frontAll', { n: num(scholarships.length) })}</Go></header><Rows list={soonest(scholarships, now, 4)} shell={shell} today={now} /></section>
      </div>
      <section className="points">{([['free1', 'free1t', '/work'], ['free2', 'free2t', '/safe'], ['free3', 'free3t', '/cost']] as const).map(([h, p, to]) => <article key={h}><h2><Go to={to} shell={shell}>{t(h)}</Go></h2><p>{t(p)}</p></article>)}</section>
      <section className="own"><div><h2>{t('start')}</h2><p>{t('heroText')}</p></div>
        <div className="row"><button className="main" onClick={() => setAsk('signup')}>{t('signup')}</button><button className="quiet line" disabled={demo.busy} onClick={() => void demo.run(async () => { await api('POST', '/demo'); remember('mode', 'study'); shell.go('/'); await shell.refresh(); })}>{t('tryDemo')}</button><button className="quiet" onClick={shell.toggleTheme}><Icon name="moon" /> {t('theme')}</button></div><small>{t('demoNote')}</small></section>
      {ask && <Door ask={ask} setAsk={setAsk} shell={shell} />}
    </div>
  );
}

export function Door({ ask, setAsk, shell }: { ask: Ask; setAsk: (a: Ask | null) => void; shell: Shell }) {
  const { t } = useI18n();
  const { busy, run } = useAction();
  const [f, setF] = useState({ name: '', email: '', password: '', recovery: '' });
  const [secret, setSecret] = useState<string | null>(null);
  const bind = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }), required: true });
  const enter = async () => { await shell.refresh(); };

  if (secret) return (
    <Sheet title={t('recoveryTitle')} onClose={enter}>
      <p>{t('recoveryText')}</p>
      <p className="secret">{secret.match(/.{4}/g)!.join('-')}</p>
      <div className="row end"><button className="main" onClick={() => void enter()}>{t('written')}</button></div>
    </Sheet>
  );

  const submit = () => run(async () => {
    if (ask === 'login') { await api('POST', '/login', { email: f.email, password: f.password }); return enter(); }
    const { recovery } = await api<{ recovery: string }>('POST', ask === 'signup' ? '/signup' : '/recover',
      ask === 'signup' ? { name: f.name, email: f.email, password: f.password } : { email: f.email, recovery: f.recovery, password: f.password });
    setSecret(recovery);
  });
  return (
    <Sheet title={t(ask)} onClose={() => setAsk(null)}>
      <Form onSubmit={() => void submit()}>
        {ask === 'signup' && <Field label={t('name')}><input {...bind('name')} maxLength={60} autoComplete="name" /></Field>}
        <Field label={t('email')}><input {...bind('email')} type="email" autoComplete="email" /></Field>
        {ask === 'recover' && <Field label={t('recoveryCode')}><input {...bind('recovery')} autoComplete="off" spellCheck={false} /></Field>}
        <Field label={t(ask === 'recover' ? 'newPassword' : 'password')} hint={ask === 'login' ? undefined : t('passwordHint')}>
          <input {...bind('password')} type="password" minLength={ask === 'login' ? undefined : 8} autoComplete={ask === 'login' ? 'current-password' : 'new-password'} />
        </Field>
        <button className="main wide" disabled={busy}>{t(ask)}</button>
      </Form>
      <div className="row between">
        <button className="link" onClick={() => setAsk(ask === 'login' ? 'signup' : 'login')}>{t(ask === 'login' ? 'noAccount' : 'haveAccount')}</button>
        {ask === 'login' && <button className="link" onClick={() => setAsk('recover')}>{t('forgot')}</button>}
      </div>
    </Sheet>
  );
}
