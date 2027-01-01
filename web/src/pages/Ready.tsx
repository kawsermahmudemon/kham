import { useState } from 'react';
import { CURRENCIES, monthly, PER, plan, type Currency, type Per } from '../../../shared/money.js';
import { COMPLAIN, danger, GOING, LIMITS, LIMITS_SOURCE, PHONES, REGISTER, SIGNS } from '../../../shared/work.js';
import type { Shell } from '../App.js';
import { useI18n } from '../i18n.js';
import { useLists, useRates } from '../site.js';
import { Field, Icon, Tabs } from '../ui.js';
import type { PageProps } from './Desk.js';
import { CvPage } from './Cv.js';
import { Report } from './Tell.js';

type Part = 'going' | 'cost' | 'safe' | 'cv';
export function Ready({ part, id, shell, p }: { part: Part; id: string | null; shell: Shell; p: PageProps | null }) {
  const { t } = useI18n();
  return (
    <>
      <Tabs label={t('ready')} value={part} onChange={(x) => shell.go(`/${x}`)} options={(['going', 'cost', 'safe', 'cv'] as const).map((x) => [x, t(`t_${x}`)])} />
      {part === 'going' ? <Going /> : part === 'cost' ? <CostPage key={id} route={id} /> : part === 'safe' ? <Safe /> : <CvPage p={p} />}
    </>
  );
}

function Going() {
  const { t, lang } = useI18n();
  return (
    <>
      <header className="head"><div><h1>{t('goingTitle')}</h1><p>{t('goingText')}</p></div></header>
      <ol className="steps path">{GOING.map((g) => <li key={g.title.en}><div><h2>{g.title[lang]}</h2><p>{g.text[lang]}</p>{g.cost && <p className="price">{g.cost[lang]}</p>}{g.link && <p><a href={g.link.href} target="_blank" rel="noopener noreferrer"><Icon name="out" /> {g.link.title[lang]}</a></p>}</div></li>)}</ol>
      <Phones />
    </>
  );
}
function Phones() {
  const { t, lang } = useI18n();
  return <section><h2>{t('phones')}</h2><ul className="lines">{PHONES.map((x) => <li key={x.number}><div><b>{x.who[lang]}</b><small>{x.when[lang]}</small></div><a className="quiet line" href={`tel:${x.dial}`}>{x.number}</a></li>)}</ul></section>;
}

const read = (s: string) => { const x = s.replace(/[০-৯]/g, (c) => String('০১২৩৪৫৬৭৮৯'.indexOf(c))).replace(/[,\s]/g, ''); return /^\d+(\.\d+)?$/.test(x) ? Number(x) : 0; };
function CostPage({ route }: { route: string | null }) {
  const { t, num, lang, day } = useI18n();
  const { routes } = useLists();
  const { rates, day: rateDay } = useRates();
  const from = (id: string) => {
    const r = routes.find((x) => x.id === id);
    const cost = r ? (r.cost.most ?? r.cost.least) : null;
    return { cost: cost === null ? '200000' : String(cost), loan: '0', pay: r?.pay ? String(r.pay.amount) : '', cur: (r?.pay?.cur ?? 'SAR') as Currency, per: (r?.pay?.per ?? 'month') as Per };
  };
  const [id, setId] = useState(route ?? '');
  const [f, setF] = useState({ interest: '9', loanMonths: '24', living: '8000', contract: '24', ...from(route ?? '') });
  const put = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  const pay = read(f.pay) > 0 ? monthly({ amount: read(f.pay), cur: f.cur, per: f.per }, rates) : 0;
  const out = plan({ cost: read(f.cost), loan: read(f.loan), interest: read(f.interest), loanMonths: read(f.loanMonths), pay, living: read(f.living), contract: read(f.contract) });
  const taka = (n: number) => t('money', { n: num(Math.round(n)) });
  const country = routes.find((r) => r.id === id)?.country.en;
  const limit = LIMITS.find((l) => l.country.en === country || (l.country.en === 'UAE' && country === 'United Arab Emirates'));
  const over = limit && read(f.cost) > limit.taka ? read(f.cost) - limit.taka : 0;
  const box = (k: 'cost' | 'loan' | 'interest' | 'loanMonths' | 'pay' | 'living' | 'contract', hint?: string) => <Field label={t(`c_${k}`)} hint={hint}><input inputMode="decimal" autoComplete="off" {...put(k)} /></Field>;
  return (
    <>
      <header className="head"><div><h1>{t('costTitle')}</h1><p>{t('costText')}</p></div></header>
      <div className="sum">
        <div className="form"><Field label={t('fromRoute')}><select value={id} onChange={(e) => { setId(e.target.value); setF({ ...f, ...from(e.target.value) }); }}><option value="">{t('noneChosen')}</option>{routes.map((r) => <option key={r.id} value={r.id}>{r.name[lang]}</option>)}</select></Field>
          <div className="two">{box('cost')}{box('loan')}</div>
          {read(f.loan) > 0 && <div className="two">{box('interest', t('c_interestHint'))}{box('loanMonths')}</div>}
          <div className="three">{box('pay')}<Field label={t('c_cur')}><select {...put('cur')}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></Field><Field label={t('c_per')}><select {...put('per')}>{PER.map((x) => <option key={x} value={x}>{t(`per_${x}`)}</option>)}</select></Field></div>
          <div className="two">{box('living')}{box('contract')}</div></div>
        <div className="result" role="status" data-verdict={pay ? out.verdict : undefined}>
          {pay > 0 && <><h2>{out.verdict === 'never' ? t('v_never') : t(`v_${out.verdict}`, { n: num(out.months!) })}</h2>{out.verdict === 'never' && <p>{t('v_neverText')}</p>}{out.installment > out.left && out.left > 0 && <p>{t('short')}</p>}</>}
          {pay === 0 ? <p>{t('needPay')}</p> : <dl>{([['out_pay', pay], ['out_left', out.left], ...(out.installment ? [['out_installment', out.installment], ['out_interest', out.totalInterest]] as const : []), ['out_saved', out.saved]] as const).map(([k, n]) => <div key={k}><dt>{t(k)}</dt><dd data-minus={n < 0}>{taka(n)}</dd></div>)}</dl>}
          {over > 0 && <p className="strip">{t('overLimit', { a: num(limit!.taka), b: num(over) })}</p>}
          <small>{t('rateNote', { c: f.cur, n: num(rates[f.cur]), d: day(rateDay) })}</small></div>
      </div>
      <section><h2>{t('limitTitle')}</h2><ul className="limits">{LIMITS.map((l) => <li key={l.country.en}><span>{l.country[lang]}</span><b>{num(l.taka)}</b></li>)}</ul><small>{t('limitText')} <a href={LIMITS_SOURCE} target="_blank" rel="noopener noreferrer">TBS</a></small></section>
    </>
  );
}

function Safe() {
  const { t, lang, num } = useI18n();
  const [a, setA] = useState<Record<number, 'yes' | 'no'>>({});
  const bad = danger(a);
  const left = SIGNS.length - Object.keys(a).length;
  return (
    <>
      <header className="head"><div><h1>{t('safeTitle')}</h1><p>{t('safeText')}</p></div></header>
      <ol className="steps signs">{SIGNS.map((s, i) => <li key={s.ask.en} data-bad={a[i] === s.danger}><div><p>{s.ask[lang]}</p>{a[i] === s.danger && <small>{s.why[lang]}</small>}</div><Tabs label={s.ask[lang]} value={a[i] ?? ('' as 'yes')} onChange={(v) => setA({ ...a, [i]: v })} options={[['yes', t('yesWord')], ['no', t('noWord')]]} /></li>)}</ol>
      <p className="strip" role="status"><b data-urgent={bad > 0}>{bad ? t('safeBad', { n: num(bad) }) : left ? t('safeLeft', { n: num(left) }) : t('safe0')}</b>{bad > 0 && left > 0 && ` ${t('safeLeft', { n: num(left) })}`}</p>
      <div className="row"><a className="main" href={REGISTER} target="_blank" rel="noopener noreferrer"><Icon name="out" /> {t('checkLicence')}</a><a className="quiet line" href={COMPLAIN} target="_blank" rel="noopener noreferrer"><Icon name="out" /> {t('complain')}</a></div>
      <p className="hint">{t('licenceHow')} {t('complainText')}</p>
      <Phones /><Report about="safe" />
    </>
  );
}
