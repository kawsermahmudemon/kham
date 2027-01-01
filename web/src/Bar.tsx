import type { ReactNode } from 'react';
import { remember, type Shell } from './App.js';
import { useI18n, type Word } from './i18n.js';
import { Go } from './pages/Scholarships.js';
import { Icon } from './ui.js';

export type Mode = 'study' | 'work';
const STUDY = ['desk', 'find', 'papers', 'write', 'me'] as const;
const WORK = ['desk', 'jobs', 'work', 'ready', 'papers', 'me'] as const;
type Place = (typeof STUDY)[number] | (typeof WORK)[number];
/** Which place in the menu each address belongs to. */
const AT: Record<string, Place> = { s: 'find', find: 'find', write: 'write', j: 'jobs', jobs: 'jobs', w: 'work', work: 'work', going: 'ready', cost: 'ready', safe: 'ready', cv: 'ready', papers: 'papers', guide: 'papers', me: 'me' };
const OWN: Partial<Record<Place, Mode>> = { find: 'study', write: 'study', jobs: 'work', work: 'work', ready: 'work' };
const HREF: Record<Place, string> = { desk: '/', find: '/find', papers: '/papers', write: '/write', me: '/me', jobs: '/jobs', work: '/work', ready: '/going' };

/** Pages for both belong to whichever side was open last. */
export function modeOf(page: string): Mode {
  const own = OWN[AT[page] ?? 'desk'];
  return own ? (remember('mode', own) as Mode) : remember('mode') === 'work' ? 'work' : 'study';
}

/** The top of every page but the front one: the name, the two sides, and the places on this side. */
export function Bar({ page, shell, signedIn, children }: { page: string; shell: Shell; signedIn: boolean; children: ReactNode }) {
  const { t } = useI18n();
  const mode = modeOf(page);
  const at = AT[page] ?? (signedIn && page === 'desk' ? 'desk' : undefined);
  const places: readonly Place[] = signedIn ? (mode === 'work' ? WORK : STUDY) : mode === 'work' ? ['jobs', 'work', 'ready'] : ['find', 'papers'];
  const href = (p: Place) => (!signedIn && p === 'papers' ? '/guide' : HREF[p]);
  const turn = (m: Mode) => { remember('mode', m); shell.go(m === 'work' ? '/jobs' : '/find'); };
  return (
    <header className="bar"><Go to="/" shell={shell} className="logo">{t('app')}</Go>
      <div className="sides" role="group" aria-label={t('mode')}>{(['study', 'work'] as const).map((m) => <button key={m} aria-pressed={m === mode} onClick={() => turn(m)}>{t(m === 'study' ? 'modeStudy' : 'modeWork')}</button>)}</div>
      <nav>{places.map((p) => <button key={p} aria-current={p === at ? 'page' : undefined} onClick={() => shell.go(href(p))}><Icon name={p} />{t((!signedIn && p === 'papers' ? 'guide' : p) as Word)}</button>)}</nav>
      <span className="row tools"><button className="icon wide-only" aria-label={t('theme')} title={t('theme')} onClick={shell.toggleTheme}><Icon name="moon" /></button><button className="quiet" onClick={shell.toggleLang}>{t('language')}</button>{children}</span></header>
  );
}

export function Foot({ shell }: { shell: Shell }) {
  const { t } = useI18n();
  return <footer className="foot"><nav>{(['about', 'privacy', 'terms'] as const).map((p) => <Go key={p} to={`/${p}`} shell={shell}>{t(p === 'about' ? 'aboutSite' : p)}</Go>)}</nav><button className="narrow-only" onClick={shell.toggleTheme}><Icon name="moon" /> {t('theme')}</button><p>{t('noMoney')}</p></footer>;
}
