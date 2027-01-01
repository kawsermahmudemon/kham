import { useState } from 'react';
import { ITEM_KINDS, STATES, type ItemKind, type State } from '../../../shared/check.js';
import type { Paper } from '../api.js';
import { Stamp } from '../Envelope.js';
import { useI18n } from '../i18n.js';
import { Field, Form, Icon, Sheet, Tabs } from '../ui.js';
import type { PageProps } from './Desk.js';

export function Papers(p: PageProps) {
  const { d, send, busy } = p;
  const { t, num, day } = useI18n();
  const [edit, setEdit] = useState<Paper | 'new' | null>(null);
  const live = new Set(d.applications.filter((a) => a.stage === 'preparing').map((a) => a.id));
  return (
    <>
      <header className="head"><div><h1>{t('papers')}</h1><p>{t('papersText')}</p></div><div className="row"><button className="quiet line" onClick={() => p.shell.go('/guide')}>{t('guide')}</button><button className="main" onClick={() => setEdit('new')}><Icon name="plus" /> {t('addPaper')}</button></div></header>
      {d.papers.length === 0 && <p className="empty">{t('noPapers')}</p>}
      <ul className="items wide-items">{d.papers.map((x) => {
        const out = x.expires !== null && x.expires < d.today;
        const used = d.items.filter((i) => i.paperId === x.id && live.has(i.applicationId)).length;
        return (
          <li key={x.id}><Stamp kind={x.kind} state={out && x.state === 'ready' ? 'todo' : x.state} />
            <div><button className="plain" onClick={() => setEdit(x)}><b>{x.title}</b></button>
              {x.expires && <small className={out ? 'bad' : undefined}>{out ? t('expired') : `${t('expires')} ${day(x.expires)} ${num(Number(x.expires.slice(0, 4))).replace(/,/g, '')}`}</small>}{used > 0 && <small>{t('usedIn', { n: num(used) })}</small>}{x.note && <small>{x.note}</small>}</div>
            <Tabs label={x.title} value={x.state} options={STATES.map((s) => [s, t(`st_${s}`)])} onChange={(state) => { if (!busy) void send('PUT', `/papers/${x.id}`, { kind: x.kind, title: x.title, state, expires: x.expires, note: x.note }); }} /></li>
        );
      })}</ul>
      {edit && <PaperForm {...p} old={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </>
  );
}

function PaperForm({ send, busy, old, onClose }: PageProps & { old: Paper | null; onClose: () => void }) {
  const { t } = useI18n();
  const [f, setF] = useState({ kind: old?.kind ?? ('passport' as ItemKind), title: old?.title ?? t('i_passport'), state: old?.state ?? ('todo' as State), expires: old?.expires ?? null, note: old?.note ?? '' });
  return (
    <Sheet title={t(old ? 'editPaper' : 'addPaper')} onClose={onClose}>
      <Form onSubmit={async () => { if (await send(old ? 'PUT' : 'POST', `/papers${old ? `/${old.id}` : ''}`, f, t('saved'))) onClose(); }}>
        <div className="two"><Field label={t('kind')}><select value={f.kind} onChange={(e) => { const kind = e.target.value as ItemKind; setF({ ...f, kind, title: ITEM_KINDS.some((k) => t(`i_${k}`) === f.title) ? t(`i_${kind}`) : f.title }); }}>{ITEM_KINDS.filter((k) => k !== 'essay' && k !== 'letter' && k !== 'form').map((k) => <option key={k} value={k}>{t(`i_${k}`)}</option>)}</select></Field>
          <Field label={t('title')}><input required maxLength={100} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field></div>
        <Field label={t('expires')} hint={t('expiresHint')}><input type="date" value={f.expires ?? ''} onChange={(e) => setF({ ...f, expires: e.target.value || null })} /></Field>
        <Field label={t('note')}><input maxLength={300} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        <div className="row between">{old ? <button type="button" className="link bad" disabled={busy} onClick={async () => { if (await send('DELETE', `/papers/${old.id}`, undefined, t('removed'))) onClose(); }}>{t('remove')}</button> : <span />}<button className="main" disabled={busy}>{t(old ? 'save' : 'add')}</button></div>
      </Form></Sheet>
  );
}
