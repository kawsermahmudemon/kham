import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { letters, slips, words } from '../../../shared/check.js';
import { api, ApiError, type Comment, type Essay, type Version } from '../api.js';
import { useI18n } from '../i18n.js';
import { Confirm, Field, Form, Icon, Sheet, useAction, useSay } from '../ui.js';
import type { PageProps } from './Desk.js';

export function Write(p: PageProps & { id: string | null }) {
  const { d, id, shell } = p;
  const { t, num, moment } = useI18n();
  const [adding, setAdding] = useState(false);
  const open = d.essays.find((e) => e.id === id);
  if (open) return <Editor key={open.id} e={open} {...p} />;
  return (
    <>
      <header className="head"><h1>{t('write')}</h1><button className="main" onClick={() => setAdding(true)}><Icon name="plus" /> {t('addText')}</button></header>
      {d.essays.length === 0 && <p className="empty">{t('noTexts')}</p>}
      <ul className="texts">{d.essays.map((e) => <li key={e.id}><button onClick={() => shell.go(`/write/${e.id}`)}><b>{e.title}</b><small>{[d.applications.find((a) => a.id === e.applicationId)?.name, t('wordsN', { n: num(words(e.body)) }), moment(e.updatedAt)].filter(Boolean).join(', ')}</small><span>{e.body.slice(0, 180)}</span>{e.open > 0 && <i>{t('comments')}: {num(e.open)}</i>}</button></li>)}</ul>
      {adding && <TextForm {...p} old={null} onClose={() => setAdding(false)} />}
    </>
  );
}

type Saving = 'saved' | 'saving' | 'waiting' | 'clash';

function Editor({ e, d, shell, send, busy }: PageProps & { e: Essay }) {
  const { t, num, moment } = useI18n();
  const say = useSay();
  const act = useAction();
  const [text, setText] = useState(e.body);
  const [state, setState] = useState<Saving>('saved');
  const [more, setMore] = useState<{ versions: Version[]; comments: Comment[] } | null>(null);
  const [edit, setEdit] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [old, setOld] = useState<Version | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const live = useRef({ text: e.body, sent: e.body, rev: e.rev, running: false, clash: false });

  const load = useCallback(() => api<{ versions: Version[]; comments: Comment[] }>('GET', `/mine/essays/${e.id}`).then(setMore, () => {}), [e.id]);
  useEffect(() => { void load(); }, [load, e.open]);

  /** One save at a time, always with the newest text, until what was sent is what is on the page. */
  const save = useCallback(async (keepOld = false) => {
    const l = live.current;
    if (l.running || l.clash || (l.text === l.sent && !keepOld)) return;
    l.running = true;
    setState('saving');
    const body = l.text;
    try {
      const r = await api<{ rev: number }>('PUT', `/mine/essays/${e.id}/body`, { body, rev: l.rev, keepOld });
      l.rev = r.rev;
      l.sent = body;
      setState('saved');
    } catch (x) {
      if (x instanceof ApiError && x.code === 'changed_elsewhere') { l.clash = true; setState('clash'); } else setState('waiting');
    }
    l.running = false;
  }, [e.id]);
  useEffect(() => {
    const timer = setInterval(() => void save(), 1200);
    const leave = (x: BeforeUnloadEvent) => { if (live.current.text !== live.current.sent) { void save(); x.preventDefault(); } };
    addEventListener('beforeunload', leave);
    return () => { clearInterval(timer); removeEventListener('beforeunload', leave); void save().then(shell.refresh); };
  }, [save]); // eslint-disable-line react-hooks/exhaustive-deps

  const type = (v: string) => { live.current.text = v; setText(v); };
  const settle = (mine: boolean) => void act.run(async () => {
    const fresh = (await api<{ essays: Essay[] }>('GET', '/mine')).essays.find((x) => x.id === e.id);
    if (!fresh) return shell.go('/write');
    live.current = { ...live.current, rev: fresh.rev, sent: fresh.body, clash: false };
    if (mine) await save(true); else { type(fresh.body); setState('saved'); }
    await load();
  });

  const own = d.applications.find((a) => a.id === e.applicationId);
  const spell = (a: { name: string; country: string; place: string }) => `${a.name} ${a.country} ${a.place}`;
  const found = useMemo(() => slips(text, own ? spell(own) : '', own ? d.applications.filter((a) => a.id !== own.id).map(spell) : [], e.max ? { count: e.max, by: e.maxBy } : null), [text, own, d.applications, e.max, e.maxBy]);
  const n = e.maxBy === 'words' ? words(text) : letters(text);
  const count = e.max ? t(e.maxBy === 'words' ? 'ofLimit' : 'ofLimitL', { n: num(n), m: num(e.max) }) : t(e.maxBy === 'words' ? 'wordsN' : 'lettersN', { n: num(n) });
  /** Selects a piece of the text and brings it into view. */
  const show = (piece: string) => {
    const at = text.toLowerCase().indexOf(piece.toLowerCase());
    const el = area.current;
    if (!el || at < 0) return;
    el.focus();
    el.setSelectionRange(at, at + piece.length);
    el.scrollTop = Math.max(0, (at / text.length) * el.scrollHeight - el.clientHeight / 2);
  };
  const link = e.token ? `${location.origin}/read/${e.token}` : '';
  return (
    <>
      <button className="link back" onClick={() => shell.go('/write')}><Icon name="left" /> {t('write')}</button>
      <header className="head"><div><h1>{e.title}</h1>{own && <p>{own.name}{own.place && `, ${own.place}`}</p>}</div><div className="row"><button className="quiet line" onClick={() => void navigator.clipboard.writeText(text).then(() => say(t('copied')), () => {})}><Icon name="copy" /> {t('copyText')}</button><button className="quiet line" onClick={() => setEdit(true)}>{t('editText')}</button></div></header>
      {state === 'clash' && <div className="strip" role="alert">{t('clash')} <span className="row"><button className="quiet line" onClick={() => settle(false)}>{t('clashTheirs')}</button><button className="quiet line" onClick={() => settle(true)}>{t('clashMine')}</button></span></div>}
      <div className="writing">
        <div className="sheet-of-paper">{e.question && <p className="asked">{e.question}</p>}
          <textarea ref={area} aria-label={e.title} value={text} onChange={(x) => type(x.target.value)} spellCheck />
          <footer className="row between"><span data-over={e.max > 0 && n > e.max}>{count}</span><span className="hint" role="status">{t(state === 'saved' && text === live.current.sent ? 'savedNow' : state === 'waiting' ? 'notSaved' : 'savingNow')}</span></footer></div>
        <aside>
          <section><h2>{t('slipsTitle')}</h2>{found.length === 0 ? <p className="hint">{t('noSlips')}</p> : <ul className="slips">{found.map((s, i) => <li key={i} data-slip={s.slip}>{s.slip === 'long' ? t('sl_long', { x: t(e.maxBy === 'words' ? 'wordsN' : 'lettersN', { n: num(s.over) }) }) : <button className="plain" onClick={() => show(s.found)}>{t(`sl_${s.slip}`, { x: s.found })}</button>}</li>)}</ul>}</section>
          <section><h2>{t('comments')}</h2>{!more?.comments.length && <p className="hint">{t('noComments')}</p>}
            <ul className="comments">{more?.comments.map((c) => <li key={c.id} data-done={c.done}>{c.quote && <button className="plain" onClick={() => show(c.quote)}><q>{c.quote}</q></button>}<p>{c.text}</p><small>{c.who}, {moment(c.at)}</small><label className="check"><input type="checkbox" checked={c.done} disabled={act.busy} onChange={(x) => void act.run(async () => { await api('PATCH', `/mine/comments/${c.id}`, { done: x.target.checked }); await load(); })} /><span>{t('commentDone')}</span></label></li>)}</ul></section>
          <section><h2>{t('share')}</h2><p className="hint">{t('shareText')}</p>{link ? <><p className="url">{link}</p><div className="row"><button className="quiet line" onClick={() => void navigator.clipboard.writeText(link).then(() => say(t('copied')), () => say(link))}><Icon name="copy" /> {t('copy')}</button><button className="link bad" disabled={busy} onClick={() => void send('POST', `/essays/${e.id}/share`, { on: false }, t('saved'))}>{t('stopLink')}</button></div></>
            : <button className="quiet line" disabled={busy} onClick={() => void send('POST', `/essays/${e.id}/share`, { on: true })}>{t('makeLink')}</button>}</section>
          <section><h2>{t('versions')}</h2>{!more?.versions.length && <p className="hint">{t('noVersions')}</p>}<ul className="versions">{more?.versions.map((v) => <li key={v.id}><button className="link" onClick={() => setOld(v)}>{moment(v.at)}</button> <small>{t('wordsN', { n: num(words(v.body)) })}</small></li>)}</ul></section>
          <button className="link bad" onClick={() => setRemoving(true)}>{t('removeText')}</button>
        </aside>
      </div>
      {edit && <TextForm d={d} shell={shell} send={send} busy={busy} old={e} onClose={() => setEdit(false)} />}
      {old && <Sheet title={moment(old.at)} onClose={() => setOld(null)}><p className="old-text">{old.body}</p><div className="row end"><button className="main" onClick={() => { void save().then(() => { type(old.body); return save(true); }).then(load); setOld(null); }}>{t('restore')}</button></div></Sheet>}
      {removing && <Confirm danger title={t('removeText')} text={t('removeTextText')} yes={t('removeText')} onClose={() => setRemoving(false)} onYes={async () => { live.current.sent = live.current.text; if (await send('DELETE', `/essays/${e.id}`, undefined, t('removed'))) shell.go('/write'); }} />}
    </>
  );
}

function TextForm({ d, shell, send, busy, old, onClose }: PageProps & { old: Essay | null; onClose: () => void }) {
  const { t } = useI18n();
  const act = useAction();
  const [f, setF] = useState({ title: old?.title ?? t('i_essay'), applicationId: old?.applicationId ?? null, question: old?.question ?? '', max: String(old?.max ?? 500), maxBy: old?.maxBy ?? ('words' as Essay['maxBy']) });
  const [copyOf, setCopyOf] = useState<string | null>(null);
  const data = { ...f, max: Number(f.max) || 0 };
  return (
    <Sheet title={t(old ? 'editText' : 'addText')} onClose={onClose}>
      <Form onSubmit={async () => {
        if (old) { if (await send('PUT', `/essays/${old.id}`, data, t('saved'))) onClose(); return; }
        await act.run(async () => { const { id } = await api<{ id: string }>('POST', '/mine/essays', { ...data, copyOf }); await shell.refresh(); shell.go(`/write/${id}`); });
      }}>
        <Field label={t('title')}><input required autoFocus maxLength={120} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label={t('forApp')}><select value={f.applicationId ?? ''} onChange={(e) => setF({ ...f, applicationId: e.target.value || null })}><option value="">{t('none')}</option>{d.applications.map((a) => <option key={a.id} value={a.id}>{a.name}{a.place && `, ${a.place}`}</option>)}</select></Field>
        {!old && d.essays.length > 0 && <Field label={t('copyFrom')}><select value={copyOf ?? ''} onChange={(e) => setCopyOf(e.target.value || null)}><option value="">{t('fromEmpty')}</option>{d.essays.map((x) => <option key={x.id} value={x.id}>{x.title}{x.applicationId && ` (${d.applications.find((a) => a.id === x.applicationId)?.name ?? ''})`}</option>)}</select></Field>}
        <Field label={t('question')}><textarea rows={2} maxLength={1000} value={f.question} onChange={(e) => setF({ ...f, question: e.target.value })} /></Field>
        <div className="two"><Field label={t('max')} hint={t('maxHint')}><input type="number" min={0} max={100000} value={f.max} onChange={(e) => setF({ ...f, max: e.target.value })} /></Field><Field label={t('kind')}><select value={f.maxBy} onChange={(e) => setF({ ...f, maxBy: e.target.value as Essay['maxBy'] })}><option value="words">{t('byWords')}</option><option value="letters">{t('byLetters')}</option></select></Field></div>
        <div className="row end"><button className="main" disabled={busy || act.busy}>{t(old ? 'save' : 'add')}</button></div>
      </Form></Sheet>
  );
}
