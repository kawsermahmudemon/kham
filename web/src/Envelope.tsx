import type { ReactNode } from 'react';
import type { ItemKind, State } from '../../shared/check.js';

/** One small drawing and two inks for each kind of paper, so a stamp is known without reading. */
const ART: Record<ItemKind, [ground: string, ink: string, art: ReactNode]> = {
  form: ['#1d4e9e', '#dbe7fb', <path d="M13 9h14l5 5v21H13zM17 18h11M17 23h11M17 28h7" />],
  passport: ['#0f6b4f', '#d6f2e4', <path d="M8 28c8 6 20 6 26 0l-3 7H11zM21 27V9l11 14H21M18 13v12h-8z" />],
  transcript: ['#8a2b6b', '#f8dcec', <path d="M21 14c-4-4-9-4-13-3v20c4-1 9-1 13 3 4-4 9-4 13-3V11c-4-1-9-1-13 3zM21 14v20M12 17l5 1M12 22l5 1M25 18l5-1M25 23l5-1" />],
  certificate: ['#b8790a', '#fff0c9', <path d="M21 26a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15 24l-3 12 9-5 9 5-3-12M21 12l1.7 3.5 3.8.5-2.8 2.7.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.7 3.8-.5z" />],
  essay: ['#c8102e', '#ffe0df', <path d="M21 8c5 6 7 11 7 16l-5 9h-4l-5-9c0-5 2-10 7-16zM21 8v15M21 27a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 37h8" />],
  letter: ['#20242f', '#f2f4fa', <path d="M7 22c5 1 8-1 10-5 2-4 6-5 9-3l6-1-4 4c1 8-5 14-13 13l-8 6 3-8c-2-1-3-3-3-6zM26 16.5v.1M17 31l-1 5M21 30l1 5" />],
  language: ['#0b7285', '#d3f3f8', <path d="M8 10h17v14H16l-5 5v-5H8zM12 14h9M12 19h6M28 17h6v13h-3v5l-5-5h-7v-3" />],
  cv: ['#5b3a1e', '#f6e5d3', <path d="M21 20a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM9 35c0-8 5-12 12-12s12 4 12 12z" />],
  health: ['#2f7d32', '#e0f4dd', <path d="M17 9h8v8h8v8h-8v8h-8v-8H9v-8h8z" />],
  photo: ['#6a4bb0', '#e9e0fb', <path d="M9 9h24v24H9zM21 21a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM13 33c0-6 3-9 8-9s8 3 8 9" />],
  contract: ['#374a67', '#e3ebf7', <path d="M10 8h16v18H10zM14 13h8M14 18h8M13 35c3-6 5-6 6-1s4 2 6-2 4-2 7 1" />],
  visa: ['#9a3412', '#ffe8d6', <path d="M21 9c8 0 12 5 12 12s-5 12-12 12S9 28 9 21 13 9 21 9zM14 21l5 5 9-10M21 5v3M21 34v3M5 21h3M34 21h3" />],
  card: ['#14532d', '#d9f5e2', <path d="M7 13h28v18H7zM11 27c0-4 2-5 4-5s4 1 4 5M15 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM24 18h7M24 23h7M24 27h4" />],
  other: ['#a3481b', '#ffe7d8', <path d="M21 21c-6-3-6-11 0-13 6 2 6 10 0 13zM21 21c-3 6-11 6-13 0 2-6 10-6 13 0zM21 21c3-6 11-6 13 0-2 6-10 6-13 0zM21 21c6 3 6 11 0 13-6-2-6-10 0-13z" />],
};

/** The toothed edge of a stamp, drawn as half circles cut from each side. */
const EDGE = (() => {
  const [w, h, n, m] = [42, 50, 7, 8];
  const r = 1.75;
  let d = 'M0 0';
  const side = (count: number, dx: number, dy: number, len: number) => {
    const step = len / count;
    for (let i = 0; i < count; i++) d += `l${dx * (step / 2 - r)} ${dy * (step / 2 - r)}a${r} ${r} 0 0 0 ${dx * 2 * r} ${dy * 2 * r}l${dx * (step / 2 - r)} ${dy * (step / 2 - r)}`;
  };
  side(n, 1, 0, w); side(m, 0, 1, h); side(n, -1, 0, w); side(m, 0, -1, h);
  return `${d}z`;
})();

export function Stamp({ kind, state }: { kind: ItemKind; state: State }) {
  const [ground, ink, art] = ART[kind];
  return (
    <svg className="stamp" viewBox="-1 -1 44 52" data-state={state} aria-hidden="true">
      <rect className="gap" x="1.5" y="1.5" width="39" height="47" rx="1" />
      <g className="paper"><path d={EDGE} fill="#fffdf7" /><rect x="3.5" y="3.5" width="35" height="43" fill={ground} /><g fill="none" stroke={ink} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">{art}</g><path d="M7 42.5h28" stroke={ink} strokeWidth="1.2" strokeDasharray="5 2 9 2 4 2" /></g>
    </svg>
  );
}

function Postmark({ text }: { text: string }) {
  return (
    <svg className="postmark" viewBox="0 0 170 84" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="42" cy="42" r="38" /><circle cx="42" cy="42" r="27" />{[20, 32, 44, 56, 68].map((y) => <path key={y} d={`M84 ${y}q10-7 20 0t20 0 20 0 20 0`} />)}</g>
      <text x="42" y="46.5" textAnchor="middle">{text}</text>
    </svg>
  );
}

export interface EnvelopeProps {
  name: string; lines: string[]; foot: string; urgent?: boolean;
  /** The words in the postmark. Null while the envelope is still on the desk. */
  posted: string | null;
  stamps: { id: string; kind: ItemKind; state: State; label: string }[];
  onStamp?: (id: string) => void;
}
/** A brown office envelope with an airmail edge. */
export function Envelope({ name, lines, foot, urgent, posted, stamps, onStamp }: EnvelopeProps) {
  return (
    <div className="envelope" data-posted={posted !== null}>
      <div className="face">
        <div className="stamps">{stamps.map((s) => onStamp
          ? <button key={s.id} className="spot" aria-label={s.label} title={s.label} onClick={() => onStamp(s.id)}><Stamp kind={s.kind} state={s.state} /></button>
          : <span key={s.id} className="spot" title={s.label}><Stamp kind={s.kind} state={s.state} /></span>)}
          {posted !== null && <Postmark text={posted.length > 9 ? '✓' : posted} />}</div>
        <div className="address"><b>{name}</b>{lines.filter(Boolean).map((l) => <span key={l}>{l}</span>)}</div>
        <p className="foot-line" data-urgent={urgent}>{foot}</p>
      </div>
    </div>
  );
}
