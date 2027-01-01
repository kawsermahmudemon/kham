import { useEffect, useState } from 'react';
import { REPORTS, type ReportKind } from '../../../shared/site.js';
import { api } from '../api.js';
import { useI18n } from '../i18n.js';
import { Field, Form, Icon, Sheet, useAction, useSay } from '../ui.js';

/** Reads a page aloud for someone who cannot, when the phone has a voice for the language. */
export function Listen({ text }: { text: string }) {
  const { t, lang } = useI18n();
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const find = () => setVoice(speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang)) ?? null);
    find();
    speechSynthesis.addEventListener?.('voiceschanged', find);
    return () => { speechSynthesis.removeEventListener?.('voiceschanged', find); speechSynthesis.cancel(); };
  }, [lang]);
  if (!voice) return null;
  const play = () => {
    speechSynthesis.cancel();
    if (on) return setOn(false);
    // Phones cut off a long speech, so each sentence is its own.
    const parts = text.split(/(?<=[।.!?\n])\s+/).filter((x) => x.trim());
    parts.forEach((x, i) => { const u = new SpeechSynthesisUtterance(x); u.voice = voice; u.lang = voice.lang; u.rate = .95; if (i === parts.length - 1) u.onend = () => setOn(false); speechSynthesis.speak(u); });
    setOn(true);
  };
  return <button className="quiet line" aria-pressed={on} onClick={play}><Icon name="sound" /> {t(on ? 'stopListen' : 'listen')}</button>;
}

export function WhatsApp({ text, path }: { text: string; path: string }) {
  const { t } = useI18n();
  return <a className="quiet line" href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${location.origin}${path}`)}`} target="_blank" rel="noopener noreferrer"><Icon name="chat" /> {t('whatsapp')}</a>;
}

export function Share({ title, path }: { title: string; path: string }) {
  const { t } = useI18n();
  const tell = useSay();
  const share = async () => {
    const url = `${location.origin}${path}`;
    try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title, url }); else { await navigator.clipboard.writeText(url); tell(t('copied')); } } catch { /* closed without sharing */ }
  };
  return <button className="quiet line" onClick={() => void share()}><Icon name="copy" /> {t('shareLink')}</button>;
}

export function Report({ about }: { about: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<{ kind: ReportKind; text: string; contact: string }>({ kind: 'wrong', text: '', contact: '' });
  const { busy, run } = useAction();
  return (
    <p><button className="link" onClick={() => setOpen(true)}>{t('report')}</button>
      {open && <Sheet title={t('report')} onClose={() => setOpen(false)}><p>{t('reportText')}</p>
        <Form onSubmit={async () => { if (await run(() => api('POST', '/reports', { about, ...f }), t('reportThanks'))) { setOpen(false); setF({ kind: 'wrong', text: '', contact: '' }); } }}>
          <Field label={t('reportKind')}><select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as ReportKind })}>{REPORTS.map((k) => <option key={k} value={k}>{t(`k_${k}`)}</option>)}</select></Field>
          <Field label={t('reportBody')}><textarea required minLength={3} maxLength={2000} rows={4} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></Field>
          <Field label={t('reportContact')}><input maxLength={120} value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} /></Field>
          <div className="row end"><button className="main" disabled={busy}>{t('sendIt')}</button></div></Form></Sheet>}</p>
  );
}
