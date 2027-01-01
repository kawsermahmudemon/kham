import { useCallback, useEffect, useState } from 'react';
import { letters, words } from '../../../shared/check.js';
import { api, ApiError, type Comment } from '../api.js';
import { remember, type Shell } from '../App.js';
import { useI18n } from '../i18n.js';
import { Field, Form, useAction } from '../ui.js';

interface Shared { title: string; question: string; max: number; maxBy: 'words' | 'letters'; body: string; writer: string; application: string | null; comments: Comment[] }

/** Marks the commented lines. Later comments on an already marked line are still listed beside the text. */
function marked(text: string, quotes: string[]) {
  const spots = quotes.map((q) => [q ? text.indexOf(q) : -1, q.length] as const).filter(([at]) => at >= 0).sort((a, b) => a[0] - b[0]);
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const [from, len] of spots) {
    if (from < at) continue;
    out.push(text.slice(at, from), <mark key={from}>{text.slice(from, from + len)}</mark>);
    at = from + len;
  }
  return [...out, text.slice(at)];
}

export function Read({ token, shell }: { token: string; shell: Shell }) {
  const { t, num, moment, error } = useI18n();
  const { busy, run } = useAction();
  const [e, setE] = useState<Shared | null>(null);
  const [broken, setBroken] = useState<string | null>(null);
  const [who, setWho] = useState(() => remember('reader') ?? '');
  const [quote, setQuote] = useState('');
  const [text, setText] = useState('');
  const load = useCallback(() => api<Shared>('GET', `/read/${token}`).then(setE, (x) => setBroken(x instanceof ApiError ? x.code : 'server')), [token]);
  useEffect(() => { void load(); }, [load]);
  if (!e) return <main className="middle"><p>{broken ? error(broken) : t('loading')}</p></main>;
  const pick = () => { const s = getSelection()?.toString().trim() ?? ''; if (s && s.length <= 400 && e.body.includes(s)) setQuote(s); };
  const n = e.maxBy === 'words' ? words(e.body) : letters(e.body);
  return (
    <div className="inside"><header className="bar"><strong className="logo">{t('app')}</strong><button className="quiet" onClick={shell.toggleLang}>{t('language')}</button></header>
      <main className="page"><header className="head"><div><h1>{e.title}</h1><p>{t('readBy', { who: e.writer })}{e.application && `, ${e.application}`}. {e.max ? t(e.maxBy === 'words' ? 'ofLimit' : 'ofLimitL', { n: num(n), m: num(e.max) }) : t(e.maxBy === 'words' ? 'wordsN' : 'lettersN', { n: num(n) })}</p></div></header>
        <p className="strip">{t('readHow')}</p>
        <div className="writing"><div className="sheet-of-paper">{e.question && <p className="asked">{e.question}</p>}<div className="body-text" onMouseUp={pick} onTouchEnd={() => setTimeout(pick, 50)} onKeyUp={pick}>{marked(e.body, e.comments.map((c) => c.quote))}</div></div>
          <aside><section><h2>{t('yourComment')}</h2>
            <Form onSubmit={async () => { remember('reader', who); if (await run(async () => { await api('POST', `/read/${token}`, { who, quote, text }); await load(); }, t('thanks'))) { setText(''); setQuote(''); } }}>
              {quote && <div><small>{t('about2')}</small><blockquote>{quote}</blockquote><button type="button" className="link" onClick={() => setQuote('')}>{t('cancel')}</button></div>}
              <Field label={t('yourComment')}><textarea rows={4} required maxLength={2000} value={text} onChange={(x) => setText(x.target.value)} /></Field><Field label={t('yourName')}><input required maxLength={60} value={who} onChange={(x) => setWho(x.target.value)} autoComplete="name" /></Field>
              <button className="main" disabled={busy}>{t('send')}</button></Form></section>
            {e.comments.length > 0 && <section><h2>{t('comments')}</h2><ul className="comments">{e.comments.map((c) => <li key={c.id} data-done={c.done}>{c.quote && <q>{c.quote}</q>}<p>{c.text}</p><small>{c.who}, {moment(c.at)}</small></li>)}</ul></section>}</aside></div></main></div>
  );
}
