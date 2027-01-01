import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError, type Data } from './api.js';
import { I18nContext, makeI18n, type Lang } from './i18n.js';
import { Messages } from './ui.js';
import { Front } from './pages/Front.js';
import { Read } from './pages/Read.js';
import { Public } from './pages/Public.js';
import { Foot } from './Bar.js';
import { SiteProvider, useSiteLoader } from './site.js';
import { routeById } from '../../shared/routes.js';
import { byId } from '../../shared/catalogue.js';

/** Someone reading a shared page does not wait for the desk to load. */
const Desk = lazy(() => import('./pages/Desk.js').then((m) => ({ default: m.Desk })));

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
const PUBLIC = new Set(['find', 's', 'guide', 'jobs', 'j', 'work', 'w', 'going', 'cost', 'safe', 'cv', 'about', 'privacy', 'terms']);

export function App() {
  const [lang, setLang] = useState<Lang>(() => (remember('lang') === 'en' ? 'en' : 'bn'));
  const [theme, setTheme] = useState(() => remember('theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const [path, setPath] = useState(location.pathname);
  const [me, setMe] = useState<Data | null | undefined>();
  const [broken, setBroken] = useState<string | null>(null);
  const office = useSiteLoader();
  const { settings, jobs } = office.site;
  const i18n = useMemo(() => makeI18n(lang, settings.name), [lang, settings.name]);

  useEffect(() => {
    document.documentElement.lang = lang;
    const [, a, b] = path.split('/');
    const job = a === 'j' ? jobs.find((j) => j.id === b) : undefined;
    const one = a === 's' ? byId(b ?? null) : undefined;
    const title = one ? `${one.name}, ${one.country[lang]}` : a === 'w' ? routeById(b)?.name[lang] : job ? `${(lang === 'en' && job.title.en) || job.title.bn}, ${job.employer}`
      : a === 'jobs' ? i18n.t('jobsTitle') : a === 'work' ? i18n.t('workTitle') : a === 'going' ? i18n.t('goingTitle') : a === 'cost' ? i18n.t('costTitle') : a === 'safe' ? i18n.t('safeTitle') : a === 'cv' ? i18n.t('cvTitle') : undefined;
    document.title = title ? `${title}: ${i18n.t('app')}` : `${i18n.t('app')}: ${i18n.t('hero')}`;
  }, [lang, i18n, path, jobs]);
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
    signOut: async () => { await api('POST', '/logout'); remember('in', 'no'); for (const k of ['cv', 'answers']) remember(k, '{}'); setMe(null); go('/'); },
  };

  const [, first, id] = path.split('/');
  // A moment without a connection must not hide a public page.
  const open = !!first && PUBLIC.has(first);
  let view;
  // A teacher opening a shared text never waits for the sign-in check.
  if (first === 'read' && id) view = <Read token={id} shell={shell} />;
  // These pages need nothing from the server, so a shared link opens at once. Someone signed in waits for their own desk.
  else if (!me && open && (me === null || broken || remember('in') !== 'yes')) view = <Public page={first} id={id || null} shell={shell} />;
  else if (broken && !me) view = <main className="middle"><p>{i18n.error(broken)}</p><button className="main" onClick={() => void refresh()}>{i18n.t('retry')}</button></main>;
  else if (me === undefined) view = <main className="middle" aria-busy="true"><p>{i18n.t('loading')}</p></main>;
  else if (me === null) view = <Front shell={shell} />;
  else view = <Suspense fallback={<main className="middle" aria-busy="true"><p>{i18n.t('loading')}</p></main>}><Desk d={me} page={first || 'desk'} id={id ?? null} shell={shell} /></Suspense>;

  return (
    <I18nContext.Provider value={i18n}>
      <SiteProvider value={office}><Messages>{(settings.banner[lang] || settings.banner.bn) && <p className="banner">{settings.banner[lang] || settings.banner.bn}</p>}{view}{me !== undefined || (first && PUBLIC.has(first)) ? <Foot shell={shell} /> : null}</Messages></SiteProvider>
    </I18nContext.Provider>
  );
}
