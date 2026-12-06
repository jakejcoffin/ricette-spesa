import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { PICKER_EMOJI } from '../lib/emoji';

/* ---------------- Icons (stroke, 24px) ---------------- */
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
export const Icon = {
  back: () => (<svg viewBox="0 0 24 24" {...S}><path d="M15 5l-7 7 7 7" /></svg>),
  chev: () => (<svg viewBox="0 0 24 24" {...S} className="chev"><path d="M9 5l7 7-7 7" /></svg>),
  search: () => (<svg viewBox="0 0 24 24" {...S}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>),
  clock: () => (<svg viewBox="0 0 24 24" {...S} width="16" height="16"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>),
  home: () => (<svg viewBox="0 0 24 24" {...S}><path d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" /></svg>),
  book: () => (<svg viewBox="0 0 24 24" {...S}><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" /><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3" /><path d="M9 7h6" /></svg>),
  cart: () => (<svg viewBox="0 0 24 24" {...S}><path d="M3 4h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2" /><circle cx="9.5" cy="19.5" r="1.3" /><circle cx="17" cy="19.5" r="1.3" /></svg>),
  card: () => (<svg viewBox="0 0 24 24" {...S}><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M7 10v4M9.5 10v4M12 10v4M15 10v4M17.5 10v4" /></svg>),
  gear: () => (<svg viewBox="0 0 24 24" {...S}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>),
  heart: ({ filled }: { filled?: boolean }) => (<svg viewBox="0 0 24 24" {...S} fill={filled ? '#e5484d' : 'none'} stroke={filled ? '#e5484d' : 'currentColor'}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>),
  timer: () => (<svg viewBox="0 0 24 24" {...S}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 1.5M9.5 2.5h5" /></svg>),
  chef: () => (<svg viewBox="0 0 24 24" {...S}><path d="M7 14v5.5a.5.5 0 0 0 .5.5h9a.5.5 0 0 0 .5-.5V14" /><path d="M7 14a4 4 0 0 1-1-7.8A4.5 4.5 0 0 1 12 4a4.5 4.5 0 0 1 6 2.2A4 4 0 0 1 17 14z" /><path d="M7 17h10" /></svg>),
  people: () => (<svg viewBox="0 0 24 24" {...S}><path d="M7 3v7a2 2 0 0 0 2 2v9M11 3v7a2 2 0 0 1-2 2M9 3v6" /><path d="M16 21V3c2.2 1 3.5 3.5 3.5 7H16" /></svg>),
  flame: () => (<svg viewBox="0 0 24 24" {...S}><path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 3.5-3 6-1-1-1.5-2-1.5-3C7.5 10 6 12.5 6 15a6 6 0 0 0 6 6z" /></svg>),
  moon: () => (<svg viewBox="0 0 24 24" {...S}><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" /></svg>),
  more: () => (<svg viewBox="0 0 24 24" {...S}><circle cx="5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="19" cy="12" r="1.2" /></svg>),
  plus: () => (<svg viewBox="0 0 24 24" {...S} strokeWidth={2.2}><path d="M12 5v14M5 12h14" /></svg>),
  check: () => (<svg viewBox="0 0 24 24" {...S} strokeWidth={2.6}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>),
  close: () => (<svg viewBox="0 0 24 24" {...S}><path d="M6 6l12 12M18 6L6 18" /></svg>),
  edit: () => (<svg viewBox="0 0 24 24" {...S}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></svg>),
  camera: () => (<svg viewBox="0 0 24 24" {...S}><path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>),
  sparkle: () => (<svg viewBox="0 0 24 24" {...S}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" /></svg>),
  columns: () => (<svg viewBox="0 0 24 24" {...S}><rect x="3" y="4" width="5" height="16" rx="1.5" /><rect x="10" y="4" width="5" height="16" rx="1.5" /><rect x="17" y="4" width="4" height="16" rx="1.5" /></svg>),
  rows: () => (<svg viewBox="0 0 24 24" {...S}><path d="M4 6h16M4 12h16M4 18h16" /></svg>),
  up: () => (<svg viewBox="0 0 24 24" {...S}><path d="M6 15l6-6 6 6" /></svg>),
  down: () => (<svg viewBox="0 0 24 24" {...S}><path d="M6 9l6 6 6-6" /></svg>),
  trash: () => (<svg viewBox="0 0 24 24" {...S}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>),
};

/* ---------------- Bottom sheet ---------------- */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="grabber" />
        {title && <h2 className="h2">{title}</h2>}
        {children}
      </div>
    </div>
  );
}

/* ---------------- Emoji picker ---------------- */
export function EmojiPicker({ value, onChange }: { value: string; onChange: (e: string) => void }) {
  const [custom, setCustom] = useState('');
  return (
    <div>
      <div className="emoji-grid">
        {PICKER_EMOJI.map((e) => (
          <button type="button" key={e} className={e === value ? 'sel' : ''} onClick={() => onChange(e)}>
            {e}
          </button>
        ))}
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <input
          className="input grow"
          placeholder="Oppure incolla un'emoji…"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
        />
        <button type="button" className="btn sm" disabled={!custom.trim()} onClick={() => onChange(custom.trim())}>
          Usa
        </button>
      </div>
    </div>
  );
}

/* ---------------- Toast ---------------- */
let toastFn: ((msg: string) => void) | null = null;
export function toast(msg: string) {
  toastFn?.(msg);
}
export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    let t: number | undefined;
    toastFn = (m) => {
      setMsg(m);
      clearTimeout(t);
      t = window.setTimeout(() => setMsg(null), 2400);
    };
    const onErr = (e: Event) => toastFn?.('⚠️ ' + (e as CustomEvent).detail);
    window.addEventListener('rs-error', onErr);
    return () => {
      toastFn = null;
      window.removeEventListener('rs-error', onErr);
    };
  }, []);
  return msg ? <div className="toast">{msg}</div> : null;
}

/* ---------------- FLIP animation for re-ordered lists ---------------- */
/** Elements with data-flip="key" inside `ref` glide to their new position when the list re-orders. */
export function useFlip(ref: RefObject<HTMLElement | null>) {
  const prev = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const next = new Map<string, number>();
    root.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
      const key = el.dataset.flip!;
      const top = el.offsetTop;
      next.set(key, top);
      const before = prev.current.get(key);
      if (before !== undefined && Math.abs(before - top) > 2) {
        el.animate([{ transform: `translateY(${before - top}px)` }, { transform: 'none' }], {
          duration: 380,
          easing: 'cubic-bezier(.2,.8,.2,1)',
        });
      }
    });
    prev.current = next;
  });
}

export function minutesLabel(min: number) {
  if (!min) return '—';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function Spinner({ dark }: { dark?: boolean }) {
  return <span className={'spinner' + (dark ? ' dark' : '')} />;
}
