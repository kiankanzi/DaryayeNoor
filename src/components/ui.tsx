import { useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { X, Inbox } from 'lucide-react';
import type { L10n } from '../data/types';
import { useT } from '../lib/session';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';
export function Button({ variant = 'primary', size = 'md', className, children, icon, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg'; icon?: ReactNode }) {
  const v: Record<BtnVariant, string> = {
    primary: 'bg-gradient-to-b from-brand-500 to-brand-700 text-white shadow-glow hover:from-brand-500 hover:to-brand-600 disabled:opacity-50',
    secondary: 'bg-white dark:bg-ink-800 text-ink-800 dark:text-ink-100 ring-1 ring-ink-200 dark:ring-ink-700 hover:bg-ink-50 dark:hover:bg-ink-700',
    ghost: 'text-ink-600 dark:text-ink-300 hover:bg-ink-100 dark:hover:bg-ink-800',
    danger: 'bg-rose-600 text-white hover:bg-rose-500',
    soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-900/40 dark:text-brand-200 dark:hover:bg-brand-900/60',
  };
  const s = { sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg', md: 'h-10 px-4 text-sm gap-2 rounded-xl', lg: 'h-12 px-6 text-base gap-2 rounded-2xl' }[size];
  return (
    <button {...rest} className={cx('inline-flex items-center justify-center font-medium transition active:scale-[.98] disabled:cursor-not-allowed whitespace-nowrap', v[variant], s, className)}>
      {icon}{children}
    </button>
  );
}

export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={cx('rounded-3xl bg-white/90 dark:bg-ink-900/80 ring-1 ring-ink-100 dark:ring-ink-800 shadow-soft backdrop-blur', className)}>{children}</div>;
}

export function CardHeader({ title, action, icon, sub }: { title: ReactNode; action?: ReactNode; icon?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
      <div className="flex items-center gap-2.5 min-w-0">
        {icon && <span className="grid place-items-center h-8 w-8 rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/50 dark:text-brand-300 shrink-0">{icon}</span>}
        <div className="min-w-0">
          <h3 className="font-semibold text-ink-900 dark:text-ink-50 truncate">{title}</h3>
          {sub && <p className="text-xs text-ink-500 dark:text-ink-400 truncate">{sub}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

type Tone = 'brand' | 'green' | 'amber' | 'rose' | 'slate' | 'blue' | 'teal';
export function Badge({ tone = 'slate', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  const t: Record<Tone, string> = {
    brand: 'bg-brand-50 text-brand-700 ring-brand-200 dark:bg-brand-900/40 dark:text-brand-200 dark:ring-brand-800',
    green: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:ring-emerald-800',
    amber: 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:ring-amber-800',
    rose: 'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:ring-rose-800',
    slate: 'bg-ink-50 text-ink-600 ring-ink-200 dark:bg-ink-800 dark:text-ink-300 dark:ring-ink-700',
    blue: 'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-900/30 dark:text-sky-300 dark:ring-sky-800',
    teal: 'bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-900/30 dark:text-teal-300 dark:ring-teal-800',
  };
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset whitespace-nowrap', t[tone], className)}>{children}</span>;
}

export function Avatar({ name, hue = 270, size = 36, className }: { name: L10n | string; hue?: number; size?: number; className?: string }) {
  const { L } = useT();
  const n = typeof name === 'string' ? name : L(name);
  const parts = n.replace(/^(دکتر|Dr\.)\s*/, '').split(/\s+/).filter(Boolean);
  const initials = (parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '');
  return (
    <span className={cx('inline-grid place-items-center rounded-full font-semibold text-white shrink-0 select-none', className)}
      style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(135deg, hsl(${hue} 80% 68%), hsl(${hue + 25} 70% 45%))` }}>
      {initials}
    </span>
  );
}

export function Modal({ open, onClose, title, children, wide, footer }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean | 'xl'; footer?: ReactNode }) {
  const { t } = useT();
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-sm animate-fade-up" onClick={onClose} />
      <div role="dialog" aria-modal="true" className={cx('relative w-full max-h-[92vh] flex flex-col bg-white dark:bg-ink-900 rounded-t-4xl sm:rounded-4xl shadow-2xl ring-1 ring-ink-100 dark:ring-ink-800 animate-fade-up',
        wide === 'xl' ? 'sm:max-w-5xl' : wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}>
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h2 className="text-lg font-semibold text-ink-900 dark:text-ink-50">{title}</h2>
          <button onClick={onClose} className="p-2 -m-2 rounded-xl text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800" aria-label={t('close')}><X size={18} /></button>
        </div>
        <div className="px-6 pb-6 overflow-y-auto">{children}</div>
        {footer && <div className="px-6 py-4 border-t border-ink-100 dark:border-ink-800 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

const fieldCls = 'w-full rounded-xl bg-white dark:bg-ink-900 ring-1 ring-ink-200 dark:ring-ink-700 px-3 py-2.5 text-sm text-ink-900 dark:text-ink-50 placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-500 transition';

export function Field({ label, children, hint }: { label: ReactNode; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-ink-600 dark:text-ink-300 mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-ink-400 mt-1">{hint}</span>}
    </label>
  );
}
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(fieldCls, p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx(fieldCls, 'min-h-[90px]', p.className)} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(fieldCls, 'pe-8', p.className)} />;

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="inline-flex items-center gap-3 text-sm text-ink-700 dark:text-ink-200">
      <span className={cx('relative h-6 w-11 rounded-full transition', checked ? 'bg-brand-600' : 'bg-ink-200 dark:bg-ink-700')}>
        <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'start-[22px]' : 'start-0.5')} />
      </span>
      {label}
    </button>
  );
}

export function Tabs<T extends string>({ value, onChange, items, className }: { value: T; onChange: (v: T) => void; items: { value: T; label: ReactNode; count?: number }[]; className?: string }) {
  return (
    <div className={cx('inline-flex p-1 rounded-2xl bg-ink-100/80 dark:bg-ink-800/80 gap-1 overflow-x-auto max-w-full', className)}>
      {items.map((it) => (
        <button key={it.value} onClick={() => onChange(it.value)}
          className={cx('px-3.5 h-8 rounded-xl text-sm font-medium transition whitespace-nowrap inline-flex items-center gap-1.5',
            value === it.value ? 'bg-white dark:bg-ink-900 text-brand-700 dark:text-brand-200 shadow-sm' : 'text-ink-500 hover:text-ink-800 dark:hover:text-ink-200')}>
          {it.label}
          {it.count !== undefined && it.count > 0 && <span className="min-w-5 h-5 px-1 rounded-full bg-brand-600 text-white text-[10px] grid place-items-center">{it.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function PageHeader({ title, sub, action, icon }: { title: ReactNode; sub?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6 animate-fade-up">
      <div className="flex items-center gap-3">
        {icon && <span className="hidden sm:grid place-items-center h-12 w-12 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-glow">{icon}</span>}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900 dark:text-ink-50">{title}</h1>
          {sub && <p className="text-sm text-ink-500 dark:text-ink-400 mt-0.5">{sub}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Empty({ text, icon }: { text?: ReactNode; icon?: ReactNode }) {
  const { t } = useT();
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 text-ink-400">
      <span className="grid place-items-center h-12 w-12 rounded-2xl bg-ink-50 dark:bg-ink-800 mb-3">{icon ?? <Inbox size={20} />}</span>
      <p className="text-sm">{text ?? t('empty')}</p>
    </div>
  );
}

export function Stat({ label, value, sub, icon, tone = 'brand' }: { label: ReactNode; value: ReactNode; sub?: ReactNode; icon?: ReactNode; tone?: 'brand' | 'green' | 'amber' | 'rose' | 'blue' }) {
  const tones = {
    brand: 'from-brand-500/15 to-brand-500/0 text-brand-600 dark:text-brand-300',
    green: 'from-emerald-500/15 to-emerald-500/0 text-emerald-600 dark:text-emerald-300',
    amber: 'from-amber-500/15 to-amber-500/0 text-amber-600 dark:text-amber-300',
    rose: 'from-rose-500/15 to-rose-500/0 text-rose-600 dark:text-rose-300',
    blue: 'from-sky-500/15 to-sky-500/0 text-sky-600 dark:text-sky-300',
  };
  return (
    <Card className="p-5 overflow-hidden relative">
      <div className={cx('absolute inset-0 bg-gradient-to-br pointer-events-none', tones[tone])} />
      <div className="relative flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-ink-500 dark:text-ink-400">{label}</p>
          <p className="text-2xl font-bold mt-1 text-ink-900 dark:text-ink-50 tabular-nums">{value}</p>
          {sub && <p className="text-xs text-ink-500 mt-1">{sub}</p>}
        </div>
        {icon && <span className={cx('grid place-items-center h-10 w-10 rounded-2xl bg-white/70 dark:bg-ink-800/70', tones[tone].split(' ').slice(2).join(' '))}>{icon}</span>}
      </div>
    </Card>
  );
}

export function Stars({ value, onChange, size = 20 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  const [hover, setHover] = useState(0);
  return (
    <span className="inline-flex gap-0.5" dir="ltr">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" disabled={!onChange} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(0)} onClick={() => onChange?.(i)}
          className={cx('leading-none transition', onChange && 'hover:scale-110')} style={{ fontSize: size, color: i <= (hover || value) ? '#f59e0b' : '#d6d3e0' }}>★</button>
      ))}
    </span>
  );
}

// ---------- Toasts ----------
type ToastItem = { id: number; text: ReactNode; tone: 'ok' | 'info' | 'warn' };
let pushToast: (t: Omit<ToastItem, 'id'>) => void = () => {};
export const toast = (text: ReactNode, tone: ToastItem['tone'] = 'ok') => pushToast({ text, tone });

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const n = useRef(0);
  useEffect(() => {
    pushToast = (t) => {
      const id = ++n.current;
      setItems((s) => [...s, { ...t, id }]);
      setTimeout(() => setItems((s) => s.filter((x) => x.id !== id)), 3500);
    };
  }, []);
  return (
    <div className="fixed bottom-4 inset-x-0 z-[60] flex flex-col items-center gap-2 pointer-events-none px-4">
      {items.map((t) => (
        <div key={t.id} className={cx('pointer-events-auto animate-fade-up rounded-2xl px-4 py-3 text-sm shadow-xl ring-1 max-w-md',
          t.tone === 'ok' ? 'bg-ink-900 text-white ring-ink-800' : t.tone === 'warn' ? 'bg-amber-50 text-amber-900 ring-amber-200' : 'bg-white text-ink-800 ring-ink-200')}>
          {t.text}
        </div>
      ))}
    </div>
  );
}

/** Canvas signature pad. Returns a PNG data URL on change. */
export function SignaturePad({ onChange, height = 140 }: { onChange: (dataUrl: string | null) => void; height?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const dirty = useRef(false);
  const { t } = useT();
  useEffect(() => {
    const c = ref.current!;
    const ratio = window.devicePixelRatio || 1;
    c.width = c.offsetWidth * ratio; c.height = height * ratio;
    const ctx = c.getContext('2d')!;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#4d175a';
  }, [height]);
  const pos = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  return (
    <div>
      <div className="relative rounded-2xl ring-1 ring-dashed ring-brand-300 bg-brand-50/40 dark:bg-ink-800/50">
        <canvas ref={ref} style={{ height, width: '100%', touchAction: 'none' }} className="block rounded-2xl cursor-crosshair"
          onPointerDown={(e) => { drawing.current = true; const ctx = ref.current!.getContext('2d')!; const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); (e.target as Element).setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { if (!drawing.current) return; const ctx = ref.current!.getContext('2d')!; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); dirty.current = true; }}
          onPointerUp={() => { drawing.current = false; if (dirty.current) onChange(ref.current!.toDataURL('image/png')); }} />
        <span className="absolute bottom-2 start-3 text-[11px] text-brand-400 pointer-events-none">{t('signHere')}</span>
      </div>
      <button type="button" className="text-xs text-ink-500 hover:text-brand-600 mt-1.5"
        onClick={() => { const c = ref.current!; c.getContext('2d')!.clearRect(0, 0, c.width, c.height); dirty.current = false; onChange(null); }}>{t('clear')}</button>
    </div>
  );
}
