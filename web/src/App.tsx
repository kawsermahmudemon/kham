import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError, type Data } from './api.js';
import { I18nContext, makeI18n, type Lang } from './i18n.js';
import { Messages } from './ui.js';
import { Front } from './pages/Front.js';
import { Desk } from './pages/Desk.js';
import { Read } from './pages/Read.js';
import { Public } from './pages/Scholarships.js';
import { byId } from '../../shared/catalogue.js';

/** Remembers a small choice on this device. Private windows may refuse, and that is fine. */
export function remember(key: string, value?: string): string | null {
  try {
    if (value !== undefined) localStorage.setItem(key, value);
    return localStorage.getItem(key);
  } catch {
    return value ?? null;
  }
}

export interface Shell { toggleLang: () => void; toggleTheme: () => void; go: (path: string) => void; signOut: () => Promise<void>; refresh: () => Promise<void> }

/** Pages that can be read and shared without an account. */
const PUBLIC = new Set(['find', 's', 'guide']);

export function App() {
  const [lang, setLang] = useState<Lang>(() => (remember('lang') === 'en' ? 'en' : 'bn'));
  const [theme, setTheme] = useState(() => remember('theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const [path, setPath] = useState(location.pathname);
  const [me, setMe] = useState<Data | null | undefined>();
  const [broken, setBroken] = useState<string | null>(null);
  const i18n = useMemo(() => makeI18n(lang), [lang]);

  useEffect(() => { document.documentElement.lang = lang; const [, a, b] = path.split('/'); const one = a === 's' ? byId(b ?? null) : undefined; document.title = one ? `${one.name}, ${one.country[lang]}: ${i18n.t('app')}` : `${i18n.t('app')}: ${i18n.t('hero')}`; }, [lang, i18n, path]);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => {
    const back = () => setPath(location.pathname);
    addEventListener('popstate', back);
    return () => removeEventListener('popstate', back);
  }, []);

  const go = useCallback((to: string) => { history.pushState(null, '', to); setPath(to); scrollTo(0, 0); }, []);
  const refresh = useCallback(async () => {
    try {
      setMe(await api<Data>('GET', '/mine'));
      remember('in', 'yes');
      setBroken(null);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'signed_out') { remember('in', 'no'); setMe(null); setBroken(null); }
      else setBroken(e instanceof ApiError ? e.code : 'server');
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const shell: Shell = {
    go, refresh,
    toggleLang: () => { const next = lang === 'bn' ? 'en' : 'bn'; remember('lang', next); setLang(next); },
    toggleTheme: () => { const next = theme === 'dark' ? 'light' : 'dark'; remember('theme', next); setTheme(next); },
    signOut: async () => { await api('POST', '/logout'); remember('in', 'no'); setMe(null); go('/'); },
  };

  const [, first, id] = path.split('/');
  let view;
  // A teacher opening a shared text never waits for the sign-in check.
  if (first === 'read' && id) view = <Read token={id} shell={shell} />;
  // These pages need nothing from the server, so a shared link opens at once. Someone signed in waits for their own desk.
  else if (!me && first && PUBLIC.has(first) && (me === null || remember('in') !== 'yes')) view = <Public page={first} id={id || null} shell={shell} />;
  else if (broken && !me) view = <main className="middle"><p>{i18n.error(broken)}</p><button className="main" onClick={() => void refresh()}>{i18n.t('retry')}</button></main>;
  else if (me === undefined) view = <main className="middle" aria-busy="true"><p>{i18n.t('loading')}</p></main>;
  else if (me === null) view = <Front shell={shell} />;
  else view = <Desk d={me} page={first || 'desk'} id={id ?? null} shell={shell} />;

  return (
    <I18nContext.Provider value={i18n}>
      <Messages>{view}</Messages>
    </I18nContext.Provider>
  );
}
