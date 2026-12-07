import { useId, useMemo, useState } from 'react';
import { BuccalTooth, OcclusalTooth, ToothDefs } from './ToothSvg';
import {
  ADULT_LOWER, ADULT_UPPER, PRIMARY_LOWER, PRIMARY_UPPER, COLORS, DIFF_COLOR, SEVERITY_COLORS, dims, emptyState, isPatientLeft,
  toothLabel, type Numbering, type ToothState,
} from '../../lib/teeth';

/** Severity dot (worst open problem) and a diamond where the mouth differs from the chart, either side of the tooth number. */
function FindingMarks({ st, x, y }: { st: ToothState; x: number; y: number }) {
  return (
    <>
      {st.worst && <circle cx={x - 2.2} cy={y} r={0.85} fill={SEVERITY_COLORS[st.worst]} stroke="#fff" strokeWidth={0.2} data-sev={st.worst} />}
      {st.differs && <rect x={x + 2.2 - 0.65} y={y - 0.65} width={1.3} height={1.3} fill={DIFF_COLOR} stroke="#fff" strokeWidth={0.2} transform={`rotate(45 ${x + 2.2} ${y})`} />}
    </>
  );
}
import { toDigits } from '../../lib/format';
import type { Lang } from '../../data/types';

export type ChartView = 'front' | 'arch';

interface Props {
  states: Map<number, ToothState>;
  view: ChartView;
  dentition: 'adult' | 'primary';
  numbering: Numbering;
  selected?: number | null;
  onSelect?: (fdi: number) => void;
  lang: Lang;
  labels: { upper: string; lower: string; right: string; left: string };
}

const GAP = 0.7;

export function ToothChart(props: Props) {
  const p = useId().replace(/:/g, '');
  const upper = props.dentition === 'adult' ? ADULT_UPPER : PRIMARY_UPPER;
  const lower = props.dentition === 'adult' ? ADULT_LOWER : PRIMARY_LOWER;
  const [hover, setHover] = useState<number | null>(null);
  return props.view === 'front'
    ? <FrontView {...props} p={p} upper={upper} lower={lower} hover={hover} setHover={setHover} />
    : <ArchView {...props} p={p} upper={upper} lower={lower} hover={hover} setHover={setHover} />;
}

interface LayoutProps extends Props { p: string; upper: number[]; lower: number[]; hover: number | null; setHover: (n: number | null) => void }

function rowLayout(teeth: number[]) {
  const widths = teeth.map((t) => dims(t).w);
  const total = widths.reduce((a, b) => a + b, 0) + GAP * (teeth.length - 1) + 0.8;
  let x = -total / 2;
  return teeth.map((t, i) => {
    const cx = x + widths[i] / 2;
    x += widths[i] + GAP + (i === teeth.length / 2 - 1 ? 0.8 : 0); // midline gap
    return { t, cx };
  });
}

function FrontView({ states, upper, lower, p, selected, onSelect, numbering, lang, labels, hover, setHover }: LayoutProps) {
  const up = rowLayout(upper), lo = rowLayout(lower);
  const maxUp = Math.max(...upper.map((t) => dims(t).ch + dims(t).rl));
  const maxLo = Math.max(...lower.map((t) => dims(t).ch + dims(t).rl));
  const halfW = Math.max(-up[0].cx, -lo[0].cx) + 7;
  const top = -maxUp - 9, bottom = maxLo + 9;
  return (
    <svg viewBox={`${-halfW} ${top} ${halfW * 2} ${bottom - top}`} className="w-full h-auto select-none" direction="ltr" role="img"
      style={{ ['--sel' as string]: '#7c3aed' }}>
      <ToothDefs p={p} />
      {/* gum line hint */}
      <path d={`M ${-halfW + 4} -3.2 Q 0 -1.6 ${halfW - 4} -3.2`} stroke="#f0a8c4" strokeOpacity={0.35} strokeWidth={4.5} fill="none" strokeLinecap="round" />
      <path d={`M ${-halfW + 4} 3.2 Q 0 1.6 ${halfW - 4} 3.2`} stroke="#f0a8c4" strokeOpacity={0.35} strokeWidth={4.5} fill="none" strokeLinecap="round" />
      <line x1={0} y1={top + 4} x2={0} y2={bottom - 4} stroke="#c4b5fd" strokeWidth={0.15} strokeDasharray="1 1" />
      <text x={-halfW + 1} y={top + 3} fontSize={2.2} fill="#9d97b0" className="font-en">{labels.right}</text>
      <text x={halfW - 1} y={top + 3} fontSize={2.2} fill="#9d97b0" textAnchor="end" className="font-en">{labels.left}</text>
      <text x={0} y={top + 3} fontSize={2.2} fill="#9d97b0" textAnchor="middle">{labels.upper}</text>
      <text x={0} y={bottom - 1} fontSize={2.2} fill="#9d97b0" textAnchor="middle">{labels.lower}</text>
      {[...up.map((r) => ({ ...r, upper: true })), ...lo.map((r) => ({ ...r, upper: false }))].map(({ t, cx, upper: u }) => {
        const d = dims(t);
        const mirror = isPatientLeft(t) ? -1 : 1;
        const y = u ? -0.6 - d.ch : 0.6 + d.ch;
        const transform = `translate(${cx} ${y}) scale(${mirror} ${u ? 1 : -1})`;
        const st = states.get(t) ?? emptyState();
        const isSel = selected === t, isHov = hover === t;
        const labelY = u ? -0.6 - d.ch - d.rl - 2.4 : 0.6 + d.ch + d.rl + 3.6;
        return (
          <g key={t} onClick={() => onSelect?.(t)} onMouseEnter={() => setHover(t)} onMouseLeave={() => setHover(null)}
            style={{ cursor: onSelect ? 'pointer' : undefined }} role="button" aria-label={`Tooth ${t}`}>
            <rect x={cx - d.w / 2 - GAP / 2} y={u ? -0.6 - d.ch - d.rl - 4 : 0} width={d.w + GAP} height={d.ch + d.rl + 4.6}
              fill={isSel ? 'rgba(139,92,246,0.10)' : isHov ? 'rgba(139,92,246,0.06)' : 'transparent'} rx={1.5} />
            <g transform={transform}><BuccalTooth fdi={t} state={st} p={p} selected={isSel} /></g>
            <text x={cx} y={labelY} fontSize={2.3} textAnchor="middle" fill={isSel ? '#7c3aed' : '#736d88'} fontWeight={isSel ? 700 : 500}>
              {toDigits(toothLabel(t, numbering), lang)}
            </text>
            {st.watch && <circle cx={cx + d.w / 2 - 0.6} cy={labelY - 0.8} r={0.7} fill={COLORS.watch} />}
            <FindingMarks st={st} x={cx} y={labelY - 0.8} />
          </g>
        );
      })}
    </svg>
  );
}

// ---------------- Arch (occlusal) view ----------------

function archPlacement(teeth: number[]) {
  // Ellipse x = A sinθ, y = −B cosθ; distribute teeth by arc length.
  const A = 1, B = 1.22, TH = 1.72, N = 600;
  const table: { th: number; s: number }[] = [];
  let s = 0, prev = { x: A * Math.sin(-TH), y: -B * Math.cos(-TH) };
  for (let i = 0; i <= N; i++) {
    const th = -TH + (2 * TH * i) / N;
    const pt = { x: A * Math.sin(th), y: -B * Math.cos(th) };
    s += Math.hypot(pt.x - prev.x, pt.y - prev.y);
    prev = pt;
    table.push({ th, s });
  }
  const L1 = s;
  const widths = teeth.map((t) => dims(t).w);
  const total = widths.reduce((a, b) => a + b, 0) + GAP * (teeth.length - 1);
  const k = total / L1;
  let acc = 0;
  return teeth.map((t, i) => {
    const center = (acc + widths[i] / 2) / k;
    acc += widths[i] + GAP;
    const row = table.find((r) => r.s >= center) ?? table[table.length - 1];
    const th = row.th;
    const x = k * A * Math.sin(th), y = -k * B * Math.cos(th);
    const angle = (Math.atan2(B * Math.sin(th), A * Math.cos(th)) * 180) / Math.PI;
    return { t, x, y, angle, th, k };
  });
}

function ArchView({ states, upper, lower, p, selected, onSelect, numbering, lang, labels, hover, setHover }: LayoutProps) {
  const up = useMemo(() => archPlacement(upper), [upper]);
  const lo = useMemo(() => archPlacement(lower), [lower]);
  const ky = up[0].k * 1.22;
  const sep = 6;
  const upShift = -(ky * Math.cos(1.72) * -1) - sep; // move upper arch so its back ends sit above the centre line
  const loShift = -upShift;
  const W = up[0].k * 1.15 + 8;
  const H = ky * 1.16 + sep + 6;
  return (
    <svg viewBox={`${-W} ${-H} ${W * 2} ${H * 2}`} className="w-full h-auto select-none max-h-[560px]" direction="ltr" role="img"
      style={{ ['--sel' as string]: '#7c3aed' }}>
      <ToothDefs p={p} />
      <text x={-W + 2} y={0.8} fontSize={2.4} fill="#9d97b0">{labels.right}</text>
      <text x={W - 2} y={0.8} fontSize={2.4} fill="#9d97b0" textAnchor="end">{labels.left}</text>
      <text x={0} y={-H + 3.5} fontSize={2.4} fill="#9d97b0" textAnchor="middle">{labels.upper}</text>
      <text x={0} y={H - 1.5} fontSize={2.4} fill="#9d97b0" textAnchor="middle">{labels.lower}</text>
      <line x1={-W + 14} y1={0} x2={W - 14} y2={0} stroke="#c4b5fd" strokeWidth={0.15} strokeDasharray="1 1" />
      {[...up.map((r) => ({ ...r, u: true })), ...lo.map((r) => ({ ...r, u: false }))].map(({ t, x, y, angle, th, u }) => {
        const mirror = isPatientLeft(t) ? -1 : 1;
        const yy = u ? y + upShift : -y + loShift;
        const rot = u ? angle : -angle;
        const transform = `translate(${x} ${yy}) rotate(${rot}) scale(${mirror} ${u ? 1 : -1})`;
        const st = states.get(t) ?? emptyState();
        const d = dims(t);
        const isSel = selected === t, isHov = hover === t;
        // label toward the inside of the arch
        const nx = -Math.sin(th) * (u ? 1 : 1), ny = Math.cos(th) * (u ? 1 : -1);
        const off = d.bl / 2 + 2.6;
        const lx = x + nx * off, ly = yy + ny * off;
        return (
          <g key={t} onClick={() => onSelect?.(t)} onMouseEnter={() => setHover(t)} onMouseLeave={() => setHover(null)}
            style={{ cursor: onSelect ? 'pointer' : undefined }} role="button" aria-label={`Tooth ${t}`}>
            <circle cx={x} cy={yy} r={Math.max(d.w, d.bl) / 2 + 0.9} fill={isSel ? 'rgba(139,92,246,0.12)' : isHov ? 'rgba(139,92,246,0.07)' : 'transparent'} />
            <g transform={transform}><OcclusalTooth fdi={t} state={st} p={p} selected={isSel} /></g>
            <text x={lx} y={ly} fontSize={2.1} textAnchor="middle" dominantBaseline="central" fill={isSel ? '#7c3aed' : '#736d88'} fontWeight={isSel ? 700 : 500}>
              {toDigits(toothLabel(t, numbering), lang)}
            </text>
            {st.watch && <circle cx={lx + 2} cy={ly - 1.2} r={0.65} fill={COLORS.watch} />}
            <FindingMarks st={st} x={lx} y={ly + 2.2} />
            {st.planned.length > 0 && (
              <circle cx={x} cy={yy} r={Math.max(d.w, d.bl) / 2 + 0.5} fill="none" stroke={COLORS.planned} strokeWidth={0.3} strokeDasharray="1 0.7" />
            )}
          </g>
        );
      })}
    </svg>
  );
}
