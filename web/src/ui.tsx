import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ApiError } from './api.js';
import { useI18n } from './i18n.js';

// Messages that appear at the bottom of the page -----------------------------

const SayContext = createContext<(text: string, bad?: boolean) => void>(() => {});
export const useSay = () => useContext(SayContext);

export function Messages({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<{ text: string; bad: boolean; id: number } | null>(null);
  const say = useCallback((text: string, bad = false) => setMsg({ text, bad, id: Date.now() }), []);
  useEffect(() => {
    if (!msg) return;
    const timer = setTimeout(() => setMsg(null), msg.bad ? 6000 : 2500);
    return () => clearTimeout(timer);
  }, [msg]);
  return (
    <SayContext.Provider value={say}>
      {children}
      <div className="say" role="status" aria-live="polite">{msg && <p key={msg.id} data-bad={msg.bad}>{msg.text}</p>}</div>
    </SayContext.Provider>
  );
}

/** Runs something that can fail, stops double presses and explains a refusal. */
export function useAction() {
  const { error } = useI18n();
  const say = useSay();
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const run = useCallback(async (work: () => Promise<unknown>, done?: string): Promise<boolean> => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    try {
      await work();
      if (done) say(done);
      return true;
    } catch (e) {
      if (!(e instanceof ApiError)) console.error(e);
      say(error(e instanceof ApiError ? e.code : 'server'), true);
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [error, say]);
  return { busy, run };
}

// A window over the page -------------------------------------------------------

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} className="sheet" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="sheet-in">
        <header><h2 id={id}>{title}</h2><button type="button" className="icon" onClick={onClose} aria-label={t('close')}><Icon name="x" /></button></header>
        {children}
      </div>
    </dialog>
  );
}

export function Confirm({ title, text, yes, onYes, onClose, danger }: { title: string; text?: string; yes: string; onYes: () => Promise<unknown>; onClose: () => void; danger?: boolean }) {
  const { t } = useI18n();
  const { busy, run } = useAction();
  return (
    <Sheet title={title} onClose={onClose}>
      {text && <p>{text}</p>}
      <div className="row end">
        <button type="button" className="quiet" onClick={onClose}>{t('cancel')}</button>
        <button type="button" className={danger ? 'danger' : 'main'} disabled={busy} onClick={async () => { if (await run(onYes)) onClose(); }}>{yes}</button>
      </div>
    </Sheet>
  );
}

// Forms --------------------------------------------------------------------------

export function Form({ onSubmit, children, className }: { onSubmit: () => void; children: ReactNode; className?: string }) {
  return <form className={`form ${className ?? ''}`} onSubmit={(e: FormEvent) => { e.preventDefault(); onSubmit(); }}>{children}</form>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

export function Check({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="check"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}{hint && <small>{hint}</small>}</span></label>
  );
}

export function Tabs<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>)}
    </div>
  );
}

// Small drawings ---------------------------------------------------------------------

const PATHS = {
  desk: 'M3 7h18v12H3zM3 7l9 7 9-7', find: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5', papers: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7', write: 'M4 20l1-5L16 4l4 4L9 19zM13 7l4 4', me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 3.5-7 8-7s8 2 8 7',
  jobs: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', work: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', ready: 'M5 5h14v15H5zM9 3v4M15 3v4M8.5 13l2.5 2.5 4.5-4.5', office: 'M4 20V9l8-5 8 5v11M9 20v-6h6v6', sound: 'M5 10v4h3l5 4V6l-5 4zM16 9c1.5 1.5 1.5 4.5 0 6M18.5 6.5c3 3 3 8 0 11', chat: 'M4 20l1.5-4A8 8 0 1 1 9 19z',
  x: 'M6 6l12 12M18 6 6 18', plus: 'M12 5v14M5 12h14', left: 'M14.5 6l-6 6 6 6', moon: 'M19 14.5A8 8 0 0 1 9.5 5 7.5 7.5 0 1 0 19 14.5z', copy: 'M9 9h10v11H9zM15 9V4H5v11h4', day: 'M4 6h16v14H4zM4 10.5h16M8.5 3.5v4M15.5 3.5v4', out: 'M10 5H5v14h14v-5M13 4h7v7M20 4l-9 9',
  yes: 'M5 12.5l4.5 4.5L19 7.5', no: 'M6 6l12 12M18 6 6 18', unknown: 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.5v.1',
} as const;
export const Icon = ({ name }: { name: keyof typeof PATHS }) => (
  <svg viewBox="0 0 24 24" className="ico" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
);
