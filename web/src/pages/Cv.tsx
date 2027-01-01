import { useEffect, useRef, useState } from 'react';
import { bangla, NO_CV, type Cv } from '../../../shared/cv.js';
import { api } from '../api.js';
import { remember } from '../App.js';
import { useI18n } from '../i18n.js';
import { Check, Field, Icon } from '../ui.js';
import type { PageProps } from './Desk.js';

const kept = (): Cv => { try { return { ...NO_CV, ...JSON.parse(remember('cv') ?? '{}') as Partial<Cv> }; } catch { return NO_CV; } };
const SIZE = { name: 80, want: 80, phone: 40, email: 120, address: 160, born: 20, about: 500, skills: 600, languages: 300, licence: 120, referee: 300 } as const;
const JOB = { role: '', place: '', from: '', to: '', did: '' };
const SCHOOL = { name: '', place: '', year: '', result: '' };
const split = (s: string, by: RegExp) => s.split(by).map((x) => x.trim()).filter(Boolean);

export function CvPage({ p }: { p: PageProps | null }) {
  const { t } = useI18n();
  const [f, setF] = useState<Cv>(() => (p ? (p.d.cv.name ? p.d.cv : { ...kept(), email: kept().email || (p.d.user.demo ? '' : p.d.user.email) }) : kept()));
  const unsaved = useRef<Cv | null>(null);
  const first = useRef(true);
  const save = () => {
    const now = unsaved.current;
    unsaved.current = null;
    if (!now) return;
    if (p) void api('PUT', '/mine/cv', now).then(() => p.shell.refresh()).catch(() => {});
    else remember('cv', JSON.stringify(now));
  };
  // Saved a moment after the last letter, and at once when the page is left: on the desk, or on this device for a guest.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    unsaved.current = f;
    const timer = setTimeout(save, 900);
    return () => clearTimeout(timer);
  }, [f]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => save(), []); // eslint-disable-line react-hooks/exhaustive-deps
  const box = (k: keyof typeof SIZE, rows = 0, hint?: string) => <Field label={k === 'email' ? t('email') : t(`cv_${k}`)} hint={hint}>{rows ? <textarea rows={rows} maxLength={SIZE[k]} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /> : <input maxLength={SIZE[k]} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />}</Field>;
  const work = (i: number, x: Partial<Cv['work'][number]>) => setF({ ...f, work: f.work.map((w, n) => (n === i ? { ...w, ...x } : w)) });
  const school = (i: number, x: Partial<Cv['school'][number]>) => setF({ ...f, school: f.school.map((w, n) => (n === i ? { ...w, ...x } : w)) });
  return (
    <>
      <header className="head"><div><h1>{t('cvTitle')}</h1><p>{t('cvText')} {!p && t('cvGuest')}</p></div><button className="main" disabled={!f.name} onClick={() => print()}><Icon name="papers" /> {t('printCv')}</button></header>
      <div className="cv">
        <div className="form" lang="en">
          <div className="two">{box('name')}{box('want')}</div><div className="two">{box('phone')}{box('email')}</div><div className="two">{box('address')}{box('born')}</div>
          <Check label={t('cv_passport')} checked={f.passport} onChange={(passport) => setF({ ...f, passport })} />
          {box('about', 3, t('cv_aboutHint'))}{box('skills', 2)}<div className="two">{box('languages')}{box('licence')}</div>
          <fieldset><legend>{t('cv_work')}</legend>{f.work.map((w, i) => <div key={i} className="group"><div className="two"><Field label={t('cv_role')}><input maxLength={80} value={w.role} onChange={(e) => work(i, { role: e.target.value })} /></Field><Field label={t('cv_place')}><input maxLength={120} value={w.place} onChange={(e) => work(i, { place: e.target.value })} /></Field></div>
            <div className="two"><Field label={t('cv_from')}><input maxLength={20} placeholder="March 2022" value={w.from} onChange={(e) => work(i, { from: e.target.value })} /></Field><Field label={t('cv_to')}><input maxLength={20} placeholder="Present" value={w.to} onChange={(e) => work(i, { to: e.target.value })} /></Field></div>
            <Field label={t('cv_did')}><textarea rows={3} maxLength={600} value={w.did} onChange={(e) => work(i, { did: e.target.value })} /></Field><button type="button" className="link bad" onClick={() => setF({ ...f, work: f.work.filter((_, n) => n !== i) })}>{t('remove')}</button></div>)}
            {f.work.length < 8 && <button type="button" className="quiet line" onClick={() => setF({ ...f, work: [...f.work, JOB] })}><Icon name="plus" /> {t('addOne')}</button>}</fieldset>
          <fieldset><legend>{t('cv_school')}</legend>{f.school.map((s, i) => <div key={i} className="group"><div className="two"><Field label={t('cv_exam')}><input maxLength={120} value={s.name} onChange={(e) => school(i, { name: e.target.value })} /></Field><Field label={t('cv_place')}><input maxLength={120} value={s.place} onChange={(e) => school(i, { place: e.target.value })} /></Field></div>
            <div className="two"><Field label={t('cv_year')}><input maxLength={20} value={s.year} onChange={(e) => school(i, { year: e.target.value })} /></Field><Field label={t('cv_result')}><input maxLength={40} value={s.result} onChange={(e) => school(i, { result: e.target.value })} /></Field></div><button type="button" className="link bad" onClick={() => setF({ ...f, school: f.school.filter((_, n) => n !== i) })}>{t('remove')}</button></div>)}
            {f.school.length < 6 && <button type="button" className="quiet line" onClick={() => setF({ ...f, school: [...f.school, SCHOOL] })}><Icon name="plus" /> {t('addOne')}</button>}</fieldset>
          {box('referee', 2)}</div>
        <div>{bangla(f) && <p className="strip">{t('cvBangla')}</p>}<article className="cv-sheet" lang="en">
          <h1>{f.name || 'Your name'}</h1>{f.want && <p className="cv-want">{f.want}</p>}
          <p className="cv-line">{[f.phone, f.email, f.address].filter(Boolean).join('  |  ')}</p>
          {(f.born || f.passport) && <p className="cv-line">{[f.born && `Born ${f.born}`, f.passport && 'Bangladeshi passport holder'].filter(Boolean).join('  |  ')}</p>}
          {f.about && <p className="cv-about">{f.about}</p>}
          {f.work.some((w) => w.role) && <section><h2>Work</h2>{f.work.filter((w) => w.role).map((w, i) => <div key={i}><p className="cv-row"><b>{[w.role, w.place].filter(Boolean).join(', ')}</b><span>{[w.from, w.to].filter(Boolean).join(' to ')}</span></p><ul>{split(w.did, /\n/).map((x) => <li key={x}>{x}</li>)}</ul></div>)}</section>}
          {f.skills && <section><h2>Skills</h2><p>{split(f.skills, /[,\n]/).join(', ')}</p></section>}
          {f.school.some((s) => s.name) && <section><h2>Education and training</h2>{f.school.filter((s) => s.name).map((s, i) => <p key={i} className="cv-row"><span><b>{s.name}</b>{s.place && `, ${s.place}`}{s.result && ` (${s.result})`}</span><span>{s.year}</span></p>)}</section>}
          {(f.languages || f.licence) && <section><h2>Languages and licences</h2><p>{[f.languages, f.licence].filter(Boolean).join('. ')}</p></section>}
          {f.referee && <section><h2>Reference</h2><p>{f.referee}</p></section>}</article></div>
      </div>
    </>
  );
}
