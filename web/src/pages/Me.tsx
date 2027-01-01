import { useState } from 'react';
import { api, type Profile } from '../api.js';
import { useI18n, type Word } from '../i18n.js';
import { Confirm, Field, Form } from '../ui.js';
import type { PageProps } from './Desk.js';

const BN = '০১২৩৪৫৬৭৮৯';
const read = (s: string): number | null | undefined => {
  const x = s.replace(/[০-৯]/g, (c) => String(BN.indexOf(c))).replace(/[,\s]/g, '');
  return x === '' ? null : /^\d+(\.\d+)?$/.test(x) ? Number(x) : undefined;
};
const NUMBERS = [['hsc', 5], ['bachelor', 4], ['master', 4], ['workHours', 200_000], ['ielts', 9]] as const;

export function MePage({ d, send, busy, shell }: PageProps) {
  const { t } = useI18n();
  const p = d.profile;
  const [dates, setDates] = useState({ born: p.born, bachelorDone: p.bachelorDone, masterDone: p.masterDone, passportUntil: p.passportUntil });
  const [nums, setNums] = useState<Record<string, string>>(() => Object.fromEntries(NUMBERS.map(([k]) => [k, p[k]?.toString() ?? ''])));
  const [removing, setRemoving] = useState(false);
  const values = Object.fromEntries(NUMBERS.map(([k, top]) => { const v = read(nums[k]!); return [k, v === undefined || (v !== null && (v > top || (k === 'workHours' && !Number.isInteger(v)))) ? undefined : v]; }));
  const date = (k: keyof typeof dates) => <Field label={t(k)}><input type="date" value={dates[k] ?? ''} onChange={(e) => setDates({ ...dates, [k]: e.target.value || null })} /></Field>;
  const number = (k: (typeof NUMBERS)[number][0], hint?: Word) => <Field label={t(k)} hint={hint && t(hint)}><input inputMode="decimal" autoComplete="off" value={nums[k]} aria-invalid={values[k] === undefined} onChange={(e) => setNums({ ...nums, [k]: e.target.value })} /></Field>;
  return (
    <div className="narrow">
      <header className="head"><div><h1>{d.user.name}</h1><p>{t('meText')}</p></div></header>
      <Form onSubmit={() => void send('PUT', '/profile', { ...dates, ...values } as Profile, t('saved'))}>
        <div className="two">{date('born')}{date('passportUntil')}</div><div className="two">{number('hsc')}{number('ielts')}</div>
        <div className="two">{number('bachelor')}{date('bachelorDone')}</div><div className="two">{number('master')}{date('masterDone')}</div>{number('workHours', 'workHint')}
        <button className="main" disabled={busy || Object.values(values).includes(undefined)}>{t('save')}</button>
      </Form>
      {!d.user.demo && <p><button className="link bad" onClick={() => setRemoving(true)}>{t('deleteAccount')}</button></p>}
      {removing && <Confirm danger title={t('deleteAccount')} text={t('deleteAccountText')} yes={t('deleteAccount')} onClose={() => setRemoving(false)} onYes={async () => { await api('DELETE', '/mine'); shell.go('/'); await shell.refresh(); }} />}
    </div>
  );
}
