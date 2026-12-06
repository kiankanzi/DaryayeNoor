import { useId, useMemo } from 'react';
import { BuccalTooth, ToothDefs } from './ToothSvg';
import { ADULT_LOWER, ADULT_UPPER, PRIMARY_LOWER, PRIMARY_UPPER, dims, emptyState, isPatientLeft, isUpper, toothStates } from '../../lib/teeth';
import type { DocKind, ToothRecord } from '../../data/types';

interface Props {
  kind: DocKind; // xray-pano | xray-pa | xray-bw
  records: ToothRecord[];
  asOf: string;
  teeth?: number[];
  dentition: 'adult' | 'primary';
  filter?: string; // CSS filter for brightness/contrast/invert
}

/**
 * Sample radiograph rendered from the patient's own chart, so the image matches the records.
 * Radiopaque materials (fillings, crowns, implants, root fillings) show white, as on a real film.
 * Real images from the clinic's imaging system replace this later.
 */
export function XRay({ kind, records, asOf, teeth, dentition, filter }: Props) {
  const p = 'x' + useId().replace(/:/g, '');
  const states = useMemo(() => toothStates(records, new Date(asOf), false), [records, asOf]);
  const upperAll = dentition === 'adult' ? ADULT_UPPER : PRIMARY_UPPER;
  const lowerAll = dentition === 'adult' ? ADULT_LOWER : PRIMARY_LOWER;

  let up = upperAll, lo = lowerAll;
  if (kind !== 'xray-pano' && teeth?.length) {
    const focus = teeth[0];
    const row = isUpper(focus) ? upperAll : lowerAll;
    if (kind === 'xray-pa') {
      const i = row.indexOf(focus);
      const sel = row.slice(Math.max(0, i - 1), i + 2);
      up = isUpper(focus) ? sel : []; lo = isUpper(focus) ? [] : sel;
    } else {
      up = upperAll.filter((t) => teeth.includes(t));
      lo = lowerAll.filter((t) => teeth.includes(t));
      const opp = (t: number) => ({ 1: 4, 2: 3, 3: 2, 4: 1, 5: 8, 6: 7, 7: 6, 8: 5 } as Record<number, number>)[Math.floor(t / 10)] * 10 + (t % 10);
      if (!up.length) up = upperAll.filter((t) => lo.map(opp).includes(t));
      if (!lo.length) lo = lowerAll.filter((t) => up.map(opp).includes(t));
    }
  }

  const layout = (row: number[]) => {
    const total = row.reduce((a, t) => a + dims(t).w + 0.6, 0);
    let x = -total / 2;
    return row.map((t) => { const w = dims(t).w; const cx = x + w / 2; x += w + 0.6; return { t, cx }; });
  };
  const U = layout(up), Lw = layout(lo);
  const pano = kind === 'xray-pano';
  const bw = kind === 'xray-bw';
  const halfW = Math.max(U.length ? -U[0].cx : 0, Lw.length ? -Lw[0].cx : 0) + (pano ? 14 : 6);
  const curve = (x: number) => (pano ? (x * x) / 260 : 0); // smile curve of a panoramic film
  const top = up.length ? (bw ? -14 : -32) : -4, bottom = lo.length ? (bw ? 14 : 32) : 4;

  return (
    <svg viewBox={`${-halfW} ${top} ${halfW * 2} ${bottom - top}`} className="w-full h-full block" direction="ltr"
      style={{ background: '#050507', filter }} preserveAspectRatio="xMidYMid meet">
      <ToothDefs p={p} />
      <defs>
        <filter id={`${p}-film`}>
          <feGaussianBlur stdDeviation="0.25" />
        </filter>
        <filter id={`${p}-noise`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.6  0 0 0 0 0.6  0 0 0 0 0.6  0 0 0 0.22 0" />
        </filter>
        <radialGradient id={`${p}-bone`} cx="0.5" cy="0.5" r="0.6">
          <stop offset="0" stopColor="#5b5b60" /><stop offset="1" stopColor="#1b1b1f" />
        </radialGradient>
      </defs>
      {/* jaw bone */}
      {pano ? (
        <g opacity={0.9}>
          <path d={`M ${-halfW + 3} ${top + 6} Q 0 ${top + 18} ${halfW - 3} ${top + 6} L ${halfW - 6} -2 Q 0 6 ${-halfW + 6} -2 Z`} fill={`url(#${p}-bone)`} />
          <path d={`M ${-halfW + 2} 2 Q 0 10 ${halfW - 2} 2 L ${halfW - 8} ${bottom - 3} Q 0 ${bottom + 4} ${-halfW + 8} ${bottom - 3} Z`} fill={`url(#${p}-bone)`} />
          <ellipse cx={-halfW + 7} cy={top + 6} rx={4} ry={3} fill="#2a2a30" />
          <ellipse cx={halfW - 7} cy={top + 6} rx={4} ry={3} fill="#2a2a30" />
        </g>
      ) : (
        <rect x={-halfW} y={top} width={halfW * 2} height={bottom - top} fill={`url(#${p}-bone)`} opacity={0.85} />
      )}
      <g filter={`url(#${p}-film)`}>
        {U.map(({ t, cx }) => {
          const d = dims(t), m = isPatientLeft(t) ? -1 : 1;
          return <g key={t} transform={`translate(${cx} ${-0.8 - d.ch + curve(cx)}) scale(${m} 1)`}><BuccalTooth fdi={t} state={states.get(t) ?? emptyState()} p={p} xray /></g>;
        })}
        {Lw.map(({ t, cx }) => {
          const d = dims(t), m = isPatientLeft(t) ? -1 : 1;
          return <g key={t} transform={`translate(${cx} ${0.8 + d.ch + curve(cx)}) scale(${m} -1)`}><BuccalTooth fdi={t} state={states.get(t) ?? emptyState()} p={p} xray /></g>;
        })}
      </g>
      <rect x={-halfW} y={top} width={halfW * 2} height={bottom - top} filter={`url(#${p}-noise)`} />
      <text x={-halfW + 1.5} y={bottom - 1.5} fontSize={2} fill="#9a9a9a" fontFamily="Inter Variable, monospace">R</text>
      <text x={halfW - 1.5} y={bottom - 1.5} fontSize={2} fill="#9a9a9a" textAnchor="end" fontFamily="Inter Variable, monospace">DARYAYE NOOR · SAMPLE</text>
    </svg>
  );
}
