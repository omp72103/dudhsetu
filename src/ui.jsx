import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useT } from './i18n.js';
import { useBackClose } from './mobile.jsx';
import { Inbox } from 'lucide-react';
import { animate, useInView } from 'framer-motion';

export const Card = ({ title, right, children, className = '' }) => (
  <section className={'card ' + className}>
    {(title || right) && <header className="card-h"><h3>{title}</h3><div className="row gap">{right}</div></header>}
    {children}
  </section>
);

export const Stat = ({ label, value, sub, tone, icon: Icon, onClick }) => (
  <div className={'stat ' + (tone || '')} onClick={onClick} role={onClick ? 'button' : undefined}>
    <div className="stat-top"><div className="stat-l">{label}</div>{Icon && <span className="stat-ic"><Icon /></span>}</div>
    <div className="stat-v">{value}</div>
    {sub && <div className="stat-s">{sub}</div>}
  </div>
);

// Number that counts up when it scrolls into view (as on the MITK ERP landing).
export function CountUp({ to, format = (v) => Math.round(v).toLocaleString('en-IN'), duration = 1.1 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, Number(to) || 0, { duration, ease: [0.22, 1, 0.36, 1], onUpdate: setV });
    return () => c.stop();
  }, [inView, to, duration]);
  return <span ref={ref}>{format(v)}</span>;
}

export const Field = ({ label, children, wide }) => (
  <label className={'field' + (wide ? ' wide' : '')}><span>{label}</span>{children}</label>
);

export const Num = React.forwardRef(({ value, onChange, step = '0.01', ...p }, ref) => (
  <input ref={ref} type="number" inputMode="decimal" step={step} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...p} />
));

export function Seg({ options, value, onChange, big }) {
  return (
    <div className={'seg' + (big ? ' big' : '')}>
      {options.map((o) => (
        <button type="button" key={o.value} className={(value === o.value ? 'on ' : '') + (o.cls || '')} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Modal({ title, onClose, children, footer }) {
  useBackClose(true, onClose); // phone back button closes the dialog
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <header className="card-h"><h3>{title}</h3><button className="btn ghost" onClick={onClose} aria-label="close">✕</button></header>
        <div className="modal-b">{children}</div>
        {footer && <footer className="modal-f">{footer}</footer>}
      </div>
    </div>
  );
}

let toastSet = null;
export function toast(msg) { toastSet && toastSet(msg); }
export function Toaster() {
  const [m, setM] = useState('');
  toastSet = (x) => { setM(x); clearTimeout(window.__tt); window.__tt = setTimeout(() => setM(''), 2200); };
  return m ? <div className="toast">{m}</div> : null;
}

export function SocietyPicker({ societies, value, onChange, autoFocus }) {
  const t = useT();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef();
  const sel = societies.find((s) => s.id === value);
  const list = useMemo(() => {
    const x = q.trim().toLowerCase();
    return societies.filter((s) => s.active !== false && (!x || s.code.startsWith(x) || s.name.toLowerCase().includes(x) || (s.village || '').toLowerCase().includes(x))).slice(0, 30);
  }, [q, societies]);
  const pick = (s) => { onChange(s.id); setQ(''); setOpen(false); };
  return (
    <div className="picker" ref={ref}>
      <input autoFocus={autoFocus} inputMode="search" placeholder={sel ? `${sel.code} · ${sel.name}` : t('search')} value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => { if (e.key === 'Enter' && list[0]) { e.preventDefault(); pick(list[0]); } }} />
      {sel && !q && <div className="picker-sel"><b>{sel.code}</b> {sel.name} <small>{sel.village}</small></div>}
      {open && list.length > 0 && (
        <ul className="picker-l">
          {list.map((s) => <li key={s.id} onMouseDown={() => pick(s)}><b>{s.code}</b> {s.name} <small>{s.village}</small></li>)}
        </ul>
      )}
    </div>
  );
}

export const Badge = ({ tone, children }) => <span className={'badge ' + (tone || '')}>{children}</span>;

export function Bars({ data, height = 150, fmt = (v) => v }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="bars" style={{ height }}>
      {data.map((d) => (
        <div className="bar-c" key={d.label} title={`${d.label}: ${fmt(d.value)}`}>
          <div className="bar-v">{fmt(d.value)}</div>
          <div className="bar" style={{ height: `${(d.value / max) * 100}%` }} />
          <div className="bar-l">{d.label}</div>
        </div>
      ))}
    </div>
  );
}

export function Empty({ text }) { const t = useT(); return <div className="empty"><Inbox />{text || t('noData')}</div>; }

// In-app confirm dialog (browser confirm() is blocked in some hosts and looks poor on phones)
let askSet = null;
export function ask(message) {
  return new Promise((resolve) => { if (askSet) askSet({ message, resolve }); else resolve(window.confirm(message)); });
}
export function ConfirmHost() {
  const t = useT();
  const [q, setQ] = useState(null);
  askSet = setQ;
  if (!q) return null;
  const done = (v) => { q.resolve(v); setQ(null); };
  return (
    <Modal title="?" onClose={() => done(false)} footer={<><button className="btn" onClick={() => done(false)}>{t('cancel')}</button><button className="btn primary" autoFocus onClick={() => done(true)}>OK</button></>}>
      <p className="ask-msg">{q.message}</p>
    </Modal>
  );
}
