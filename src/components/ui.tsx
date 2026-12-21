import { useEffect, useId, useRef, type ReactNode } from 'react';

export function Sheet({ title, onClose, children, label }: { title: string; onClose: () => void; children: ReactNode; label?: string }) {
  const h = useRef<HTMLHeadingElement>(null);
  const invoker = useRef<Element | null>(null);
  useEffect(() => {
    invoker.current = document.activeElement;
    h.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      (invoker.current as HTMLElement | null)?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="sheet-back" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label ?? title}>
        <div className="page-head">
          <h2 ref={h} tabIndex={-1}>{title}</h2>
          <button onClick={onClose} aria-label={`Close ${title}`}>Close</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Confirm({ title, body, confirmLabel, onConfirm, onCancel, busy }: {
  title: string; body: ReactNode; confirmLabel: string; onConfirm: () => void; onCancel: () => void; busy?: boolean;
}) {
  return (
    <Sheet title={title} onClose={onCancel}>
      <div className="stack">
        <div>{body}</div>
        <div className="row">
          <button className="grow" onClick={onCancel}>Cancel</button>
          <button className="grow danger solid" onClick={onConfirm} disabled={busy}>{busy ? 'Working…' : confirmLabel}</button>
        </div>
      </div>
    </Sheet>
  );
}

export function Field({ label, error, children, hint }: { label: string; error?: string | null; children: (id: string, describedBy?: string) => ReactNode; hint?: string }) {
  const id = useId();
  const eid = `${id}-e`;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children(id, error ? eid : undefined)}
      {hint && !error && <div className="small">{hint}</div>}
      {error && <div className="error" id={eid} role="alert">{error}</div>}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} aria-pressed={value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card" style={{ textAlign: 'center' }}>
      <h3>{title}</h3>
      {children && <div className="muted">{children}</div>}
    </div>
  );
}

export function Loading() {
  return <p className="muted" role="status">Loading…</p>;
}

export function ProgressBar({ fraction, label }: { fraction: number | null; label: string }) {
  if (fraction === null) return null;
  const pct = Math.round(Math.min(1, Math.max(0, fraction)) * 100);
  return <div className="bar" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>;
}
