import { useEffect, useRef, useState } from 'react';
import { File as FileIcon } from 'lucide-react';
import { useDB } from '../data/store';
import { useT } from '../lib/session';
import { XRay } from './teeth/XRay';
import { fmtDate } from '../lib/format';
import { docKindLabel } from '../lib/i18n';
import type { DocItem, DocMark } from '../data/types';

/** Marks are stored in a 1600×900 box laid over a 16:9 stage, so they line up on every screen size. */
export const STAGE_W = 1600;
export const STAGE_H = 900;
export const MARK_COLORS = ['#f43f5e', '#facc15', '#22d3ee', '#a3e635', '#ffffff'];
export type Tool = DocMark['kind'];
type Pt = [number, number];
type Draft = Omit<DocMark, 'id' | 'at' | 'docId' | 'byUserId' | 'appointmentId'>;

/**
 * A patient document on a 16:9 stage with the marks drawn on it.
 * Pass `tool` and `onMark` to let the viewer draw (staff in a video visit); without them it is read-only.
 */
export function DocStage({ doc, marks, tool, color = MARK_COLORS[0], onMark, filter, className, style }: {
  doc: DocItem; marks: DocMark[]; tool?: Tool | null; color?: string;
  onMark?: (m: Draft) => void; filter?: string; className?: string; style?: React.CSSProperties;
}) {
  return (
    <div style={style} className={'relative aspect-video w-full overflow-hidden rounded-3xl bg-black select-none ' + (className ?? '')}>
      <DocContent doc={doc} filter={filter} />
      <MarksLayer marks={marks} tool={tool ?? null} color={color} onMark={onMark} />
    </div>
  );
}

function DocContent({ doc, filter }: { doc: DocItem; filter?: string }) {
  const { L, lang } = useT();
  const db = useDB((d) => d);
  if (doc.kind.startsWith('xray')) {
    const records = db.toothRecords.filter((r) => r.patientId === doc.patientId);
    const dentition = db.patients.find((p) => p.id === doc.patientId)?.dentition ?? 'adult';
    return <XRay kind={doc.kind} records={records} asOf={doc.date} teeth={doc.teeth} dentition={dentition} filter={filter} />;
  }
  if (doc.dataUrl && doc.mime?.startsWith('image/')) {
    return <img src={doc.dataUrl} alt={L(doc.title)} className="absolute inset-0 h-full w-full object-contain" draggable={false} />;
  }
  if (doc.kind === 'upload') {
    return (
      <div className="absolute inset-0 grid place-items-center text-white/80 text-center p-6">
        <div><FileIcon size={48} className="mx-auto opacity-60" /><p className="mt-3 text-sm">{L(doc.title)}</p></div>
      </div>
    );
  }
  // Text documents: laid out on a fixed 800×450 page scaled to the stage, so marks keep their place.
  const dentist = db.users.find((u) => u.id === doc.dentistId);
  return (
    <Scaled>
      <div className="h-full w-full bg-white text-ink-900 p-8 overflow-hidden" dir={lang === 'fa' ? 'rtl' : 'ltr'}>
        <div className="flex items-center gap-3 pb-3 border-b border-ink-100">
          <img src="./brand/logo.svg" className="h-9 w-9 rounded-xl" alt="" />
          <div className="leading-tight"><p className="font-bold text-sm">{L(db.settings.clinicName)}</p><p className="text-[10px] text-ink-500">{docKindLabel(doc.kind, lang)} · {fmtDate(doc.date, lang)}</p></div>
        </div>
        <p className="font-semibold mt-4">{L(doc.title)}</p>
        <p className="whitespace-pre-wrap text-[13px] leading-7 mt-2 line-clamp-[10]">{L(doc.body)}</p>
        {dentist && <p className="text-xs mt-3 text-end text-ink-500">{L(dentist.name)}</p>}
      </div>
    </Scaled>
  );
}

function Scaled({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(() => setK(el.clientWidth / 800));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="absolute inset-0">
      <div style={{ width: 800, height: 450, transform: `scale(${k})`, transformOrigin: 'top left' }} className="absolute top-0 left-0">{children}</div>
    </div>
  );
}

function MarksLayer({ marks, tool, color, onMark }: { marks: DocMark[]; tool: Tool | null; color: string; onMark?: (m: Draft) => void }) {
  const { t } = useT();
  const svg = useRef<SVGSVGElement>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [textAt, setTextAt] = useState<Pt | null>(null);
  const [text, setText] = useState('');
  const drawing = !!tool && !!onMark;

  const at = (e: React.PointerEvent): Pt => {
    const r = svg.current!.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * STAGE_W), Math.round(((e.clientY - r.top) / r.height) * STAGE_H)];
  };
  const down = (e: React.PointerEvent) => {
    if (!drawing) return;
    e.preventDefault();
    const p = at(e);
    if (tool === 'text') { setTextAt(p); setText(''); return; }
    svg.current!.setPointerCapture(e.pointerId);
    setDraft({ kind: tool!, color, points: tool === 'pen' ? [p] : [p, p] });
  };
  const move = (e: React.PointerEvent) => {
    if (!draft) return;
    const p = at(e);
    if (draft.kind === 'pen') {
      const last = draft.points[draft.points.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 6) setDraft({ ...draft, points: [...draft.points, p] });
    } else setDraft({ ...draft, points: [draft.points[0], p] });
  };
  const up = () => {
    if (!draft) return;
    const [a, b] = [draft.points[0], draft.points[draft.points.length - 1]];
    const big = draft.kind === 'pen' ? draft.points.length > 1 : Math.hypot(b[0] - a[0], b[1] - a[1]) > 12;
    if (big) onMark?.(draft);
    setDraft(null);
  };
  const commitText = () => {
    if (textAt && text.trim()) onMark?.({ kind: 'text', color, points: [textAt], text: text.trim() });
    setTextAt(null); setText('');
  };

  return (
    <>
      <svg ref={svg} viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} preserveAspectRatio="none" direction="ltr"
        className={'absolute inset-0 h-full w-full ' + (drawing ? 'cursor-crosshair touch-none' : 'pointer-events-none')}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDraft(null)} data-testid="marks-layer">
        {marks.map((m) => <MarkShape key={m.id} m={m} />)}
        {draft && <MarkShape m={draft} />}
      </svg>
      {textAt && (
        <form className="absolute z-10 flex gap-1" style={{ left: `${(textAt[0] / STAGE_W) * 100}%`, top: `${(textAt[1] / STAGE_H) * 100}%` }}
          onSubmit={(e) => { e.preventDefault(); commitText(); }}>
          <input autoFocus value={text} onChange={(e) => setText(e.target.value)} onBlur={commitText} placeholder={t('enterText')}
            onKeyDown={(e) => { if (e.key === 'Escape') { setTextAt(null); setText(''); } }}
            className="w-56 rounded-lg bg-ink-950/90 text-white text-sm px-2 py-1 placeholder:text-white/40 focus:outline-none" style={{ boxShadow: `0 0 0 2px ${color}` }} />
        </form>
      )}
    </>
  );
}

/** Read-only marks over any 16:9 image (used by the X-ray viewer, which has its own zoom). */
export function MarksOverlay({ marks }: { marks: DocMark[] }) {
  return (
    <svg viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} preserveAspectRatio="none" direction="ltr" className="absolute inset-0 h-full w-full pointer-events-none">
      {marks.map((m) => <MarkShape key={m.id} m={m} />)}
    </svg>
  );
}

function MarkShape({ m }: { m: Draft }) {
  const sw = 7;
  const common = { stroke: m.color, strokeWidth: sw, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const shadow = { ...common, stroke: 'rgba(0,0,0,.45)', strokeWidth: sw + 5 };
  const [a, b] = [m.points[0], m.points[m.points.length - 1]];
  if (m.kind === 'pen') {
    const d = m.points.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');
    return <g><path d={d} {...shadow} /><path d={d} {...common} /></g>;
  }
  if (m.kind === 'circle') {
    const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, rx = Math.abs(b[0] - a[0]) / 2, ry = Math.abs(b[1] - a[1]) / 2;
    return <g><ellipse cx={cx} cy={cy} rx={rx} ry={ry} {...shadow} /><ellipse cx={cx} cy={cy} rx={rx} ry={ry} {...common} /></g>;
  }
  if (m.kind === 'arrow') {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), h = 34;
    const head = [b, [b[0] - h * Math.cos(ang - 0.45), b[1] - h * Math.sin(ang - 0.45)], [b[0] - h * Math.cos(ang + 0.45), b[1] - h * Math.sin(ang + 0.45)]];
    const pts = head.map((p) => p.join(',')).join(' ');
    return (
      <g>
        <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} {...shadow} />
        <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} {...common} />
        <polygon points={pts} fill={m.color} stroke="rgba(0,0,0,.45)" strokeWidth={3} />
      </g>
    );
  }
  return (
    <text x={a[0]} y={a[1]} fill={m.color} fontSize={42} fontWeight={700} fontFamily="Vazirmatn, Inter, sans-serif"
      stroke="rgba(0,0,0,.7)" strokeWidth={8} paintOrder="stroke" dominantBaseline="hanging">{m.text}</text>
  );
}
