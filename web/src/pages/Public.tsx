import { useState } from 'react';
import type { Shell } from '../App.js';
import { Bar } from '../Bar.js';
import { useI18n } from '../i18n.js';
import type { PageProps } from './Desk.js';
import { Door } from './Front.js';
import { JobPage, Jobs } from './Jobs.js';
import { Legal } from './Legal.js';
import { Ready } from './Ready.js';
import { Detail, Find, GuidePage } from './Scholarships.js';
import { WayPage, WorkPage } from './Work.js';

/** One of the pages that need no account, or null when the address is not one of them. */
export function OpenPage({ page, id, shell, p, onJoin }: { page: string; id: string | null; shell: Shell; p: PageProps | null; onJoin?: () => void }) {
  const all = { shell, p, onJoin };
  switch (page) {
    case 'find': return <Find {...all} />;
    case 's': return id ? <Detail key={id} id={id} {...all} /> : <Find {...all} />;
    case 'guide': return <GuidePage open={id} />;
    case 'jobs': return <Jobs {...all} />;
    case 'j': return id ? <JobPage key={id} id={id} {...all} /> : <Jobs {...all} />;
    case 'work': return <WorkPage {...all} />;
    case 'w': return id ? <WayPage key={id} id={id} {...all} /> : <WorkPage {...all} />;
    case 'going': case 'cost': case 'safe': case 'cv': return <Ready part={page} id={id} {...all} />;
    case 'about': case 'privacy': case 'terms': return <Legal page={page} />;
    default: return null;
  }
}

export function Public({ page, id, shell }: { page: string; id: string | null; shell: Shell }) {
  const { t } = useI18n();
  const [ask, setAsk] = useState<'login' | 'signup' | 'recover' | null>(null);
  return (
    <div className="inside">
      <Bar page={page} shell={shell} signedIn={false}><button className="quiet" onClick={() => setAsk('login')}>{t('login')}</button></Bar>
      <main className="page"><OpenPage page={page} id={id} shell={shell} p={null} onJoin={() => setAsk('signup')} /></main>
      {ask && <Door ask={ask} setAsk={setAsk} shell={shell} />}
    </div>
  );
}
