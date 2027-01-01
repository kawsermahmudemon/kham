import { useState } from 'react';
import { CATALOGUE, type Listed } from '../../../shared/catalogue.js';
import { check, LEVELS, sumUp, type Finding, type Level } from '../../../shared/check.js';
import { useI18n } from '../i18n.js';
import { Icon, Tabs } from '../ui.js';
import type { PageProps } from './Desk.js';

export function Find({ d, shell, send, busy }: PageProps) {
  const { t, lang, num, day } = useI18n();
  const [level, setLevel] = useState<Level>(d.profile.bachelor !== null ? 'master' : 'bachelor');
  const known = Object.values(d.profile).some((v) => v !== null);
  const list = CATALOGUE.filter((c) => c.levels.includes(level)).map((c) => { const findings = check(c.rules[level] ?? [], level, d.profile, c.deadline?.day ?? d.today); return { c, findings, verdict: sumUp(findings) }; });
  const order = { yes: 0, unknown: 1, no: 2 };
  const onlyNotes = (f: Finding[]) => f.every((x) => x.rule.rule === 'note');
  const rule = ({ rule: r, have }: Finding): [string, string | null] => {
    const yours = (x: string) => t('yours', { x });
    const empty = yours(t('notFilled'));
    switch (r.rule) {
      case 'note': return [r[lang], null];
      case 'under': return [t('ru_under', { n: num(r.age) }), have === null ? empty : yours(t('years', { n: num(Number(have)) }))];
      case 'bornFrom': return [t('ru_bornFrom', { d: `${day(r.day)} ${num(Number(r.day.slice(0, 4))).replace(/,/g, '')}` }), have === null ? empty : yours(String(num(Number(String(have).slice(0, 4)))).replace(/,/g, ''))];
      case 'marks': return [t('ru_marks', { n: num(r.percent) }), have === null ? empty : yours(t('about', { n: num(Number(have), 1) }))];
      case 'finished': return [t('ru_finished'), have === null ? empty : null];
      case 'work': return [t('ru_work', { n: num(r.hours) }), have === null ? empty : yours(num(Number(have)))];
      case 'degreeAtMost': return [t('ru_degreeAtMost', { n: num(r.years) }), have === null ? empty : yours(t('years', { n: num(Number(have)) }))];
      case 'degreeAtLeast': return [t('ru_degreeAtLeast', { n: num(r.years) }), have === null ? empty : yours(t('years', { n: num(Number(have)) }))];
      case 'ielts': return [t('ru_ielts', { n: num(r.band, 1) }), have === null ? empty : yours(num(Number(have), 1))];
    }
  };
  const take = async (c: Listed) => {
    const seen: Record<string, number> = {};
    const items = c.items.map((kind) => { seen[kind] = (seen[kind] ?? 0) + 1; return { kind, title: `${t(`i_${kind}`)}${seen[kind] > 1 ? ` ${num(seen[kind])}` : ''}` }; });
    if (await send('POST', '/applications', { listed: c.id, name: c.name, country: c.country[lang], place: '', level, link: c.source, deadline: c.deadline?.day ?? null, clock: c.deadline?.clock ?? '23:59', note: '', items }, t('saved'))) shell.go('/');
  };
  return (
    <>
      <header className="head"><div><h1>{t('find')}</h1><p>{t(known ? 'checkedFor' : 'fillMe')} {!known && <button className="link" onClick={() => shell.go('/me')}>{t('me')}</button>}</p></div>
        <Tabs label={t('level')} value={level} onChange={setLevel} options={LEVELS.map((l) => [l, t(`l_${l}`)])} /></header>
      <p className="strip">{t('rulesNote')}</p>
      <ul className="found-list">{list.sort((a, b) => Number(a.c.closed ?? false) - Number(b.c.closed ?? false) || order[a.verdict] - order[b.verdict]).map(({ c, findings, verdict }) => {
        const taken = d.applications.some((a) => a.listed === c.id);
        return (
          <li key={c.id}><header><div><h2>{c.name}</h2><p>{c.country[lang]}. {c.when[lang]}</p></div><p className="verdict" data-verdict={verdict}><Icon name={verdict} /> {t(onlyNotes(findings) ? 'v_notes' : `v_${verdict}`)}{c.closed && <small>{t('roundOver')}</small>}</p></header>
            <ul>{findings.map((f, i) => { const [text, yours] = rule(f); return <li key={i} data-verdict={f.rule.rule === 'note' ? 'note' : f.verdict}>{f.rule.rule !== 'note' && <Icon name={f.verdict} />}<span>{text}{yours && <small>{yours}</small>}</span></li>; })}</ul>
            <footer className="row between"><span><a href={c.source} target="_blank" rel="noopener noreferrer"><Icon name="out" /> {t('officialPage')}</a> <small>{t('checkedOn', { d: day(c.checked) })}</small></span>
              {taken ? <span className="hint">{t('taken')}</span> : <button className="main" disabled={busy} onClick={() => void take(c)}>{t('take')}</button>}</footer></li>
        );
      })}</ul>
      <p className="hint">{t('notListed')} {t('percentNote')}</p>
    </>
  );
}
