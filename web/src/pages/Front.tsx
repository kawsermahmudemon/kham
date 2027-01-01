import { useState } from 'react';
import { CATALOGUE } from '../../../shared/catalogue.js';
import type { ItemKind } from '../../../shared/check.js';
import { today } from '../../../shared/dates.js';
import { api } from '../api.js';
import type { Shell } from '../App.js';
import { Envelope } from '../Envelope.js';
import { useI18n } from '../i18n.js';
import { Field, Form, Icon, Sheet, useAction } from '../ui.js';
import { Go, Rows, soonest } from './Scholarships.js';

type Ask = 'login' | 'signup' | 'recover';
const SHOWN: [ItemKind, boolean][] = [['form', true], ['passport', true], ['transcript', true], ['certificate', false], ['essay', false], ['language', true], ['letter', false], ['photo', true]];

export function Front({ shell }: { shell: Shell }) {
  const { t, lang, num } = useI18n();
  const [ask, setAsk] = useState<Ask | null>(null);
  const [on, setOn] = useState(SHOWN.map(([, x]) => x));
  const demo = useAction();
  const done = on.every(Boolean);
  return (
    <div className="front">
      <header className="front-top"><strong className="logo">{t('app')}</strong><span className="row"><Go to="/find" shell={shell} className="quiet">{t('find')}</Go><button className="quiet" onClick={shell.toggleLang}>{t('language')}</button><button className="quiet" onClick={() => setAsk('login')}>{t('login')}</button></span></header>
      <main className="front-in">
        <div className="pitch"><h1>{t('hero')}</h1><p>{t('heroText')}</p>
          <div className="row"><button className="main" disabled={demo.busy} onClick={() => void demo.run(async () => { await api('POST', '/demo'); shell.go('/'); await shell.refresh(); })}>{t('tryDemo')}</button><button className="quiet line" onClick={() => setAsk('signup')}>{t('start')}</button></div>
          <small>{t('demoNote')}</small></div>
        <div className="hero-envelope">
          <Envelope name="Stipendium Hungaricum" lines={lang === 'bn' ? ['University of Szeged', 'হাঙ্গেরি'] : ['University of Szeged', 'Hungary']} foot={done ? t('allOn') : t('tapStamp')} posted={done ? t('allOn') : null}
            stamps={SHOWN.map(([kind], i) => ({ id: String(i), kind, state: on[i] ? 'ready' : 'todo', label: `${t(`i_${kind}`)}: ${t(on[i] ? 'st_ready' : 'st_todo')}` }))} onStamp={(id) => setOn(on.map((x, i) => (String(i) === id ? !x : x)))} />
        </div>
      </main>
      <section className="page front-list"><header className="head"><h2>{t('frontList')}</h2><Go to="/find" shell={shell}>{t('frontAll', { n: num(CATALOGUE.length) })}</Go></header><Rows list={soonest(today(), 5)} shell={shell} today={today()} /></section>
      <section className="points">{([['f1', 'f1t'], ['f2', 'f2t'], ['f3', 'f3t']] as const).map(([h, p]) => <article key={h}><h2>{t(h)}</h2><p>{t(p)}</p></article>)}</section>
      <footer className="foot"><button className="quiet" onClick={shell.toggleTheme}><Icon name="moon" /> {t('theme')}</button></footer>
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
