import { memo } from 'react';
import { buccalGeom, implantGeom, occlusalGeom, surfaceZones } from '../../lib/toothGeometry';
import { CAVITY_COLOR, COLORS, emptyState, type ToothState } from '../../lib/teeth';
import type { Surface } from '../../data/types';

/** Shared gradients/filters. Render once inside each <svg>. `p` prefixes ids so several SVGs can coexist. */
export function ToothDefs({ p }: { p: string }) {
  return (
    <defs>
      <linearGradient id={`${p}-enamel`} x1="0" x2="1">
        <stop offset="0" stopColor={COLORS.enamelShade} />
        <stop offset="0.35" stopColor={COLORS.enamel} />
        <stop offset="0.65" stopColor={COLORS.enamel} />
        <stop offset="1" stopColor={COLORS.enamelShade} />
      </linearGradient>
      <linearGradient id={`${p}-root`} x1="0" x2="1">
        <stop offset="0" stopColor={COLORS.rootShade} />
        <stop offset="0.5" stopColor={COLORS.root} />
        <stop offset="1" stopColor={COLORS.rootShade} />
      </linearGradient>
      <linearGradient id={`${p}-crown`} x1="0" x2="1">
        <stop offset="0" stopColor="#d97706" />
        <stop offset="0.45" stopColor="#fcd34d" />
        <stop offset="1" stopColor="#d97706" />
      </linearGradient>
      <linearGradient id={`${p}-veneer`} x1="0" x2="1">
        <stop offset="0" stopColor="#0d9488" />
        <stop offset="0.5" stopColor="#5eead4" />
        <stop offset="1" stopColor="#0d9488" />
      </linearGradient>
      <linearGradient id={`${p}-implant`} x1="0" x2="1">
        <stop offset="0" stopColor="#475569" />
        <stop offset="0.5" stopColor="#cbd5e1" />
        <stop offset="1" stopColor="#475569" />
      </linearGradient>
      <radialGradient id={`${p}-occ`} cx="0.5" cy="0.45" r="0.65">
        <stop offset="0" stopColor={COLORS.enamel} />
        <stop offset="1" stopColor={COLORS.enamelShade} />
      </radialGradient>
      <linearGradient id={`${p}-gloss`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <filter id={`${p}-glow`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="0.9" result="b" />
        <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
  );
}

interface BuccalProps {
  fdi: number;
  state?: ToothState;
  p: string; // defs prefix
  selected?: boolean;
  xray?: boolean;
  showPlanned?: boolean;
}

/** One tooth seen from the cheek side, in local coordinates (crown toward +y). */
export const BuccalTooth = memo(function BuccalTooth({ fdi, state = emptyState(), p, selected, xray, showPlanned = true }: BuccalProps) {
  const g = buccalGeom(fdi);
  const clip = `${p}-c${fdi}`;
  const hw = g.w / 2;
  const sel = selected ? 'var(--sel, #7c3aed)' : undefined;
  const outline = xray ? 'none' : sel ?? COLORS.outline;
  const sw = selected ? 0.45 : 0.22;

  if (state.missing && !state.implant) {
    if (xray) return null;
    return (
      <g opacity={0.55}>
        {g.roots.map((r, i) => <path key={i} d={r} fill="none" stroke={COLORS.missing} strokeWidth={0.25} strokeDasharray="0.8 0.6" />)}
        <path d={g.crown} fill="none" stroke={sel ?? COLORS.missing} strokeWidth={selected ? 0.5 : 0.25} strokeDasharray="0.8 0.6" />
        <path d={`M ${-hw * 0.5} ${g.ch * 0.25} L ${hw * 0.5} ${g.ch * 0.75} M ${hw * 0.5} ${g.ch * 0.25} L ${-hw * 0.5} ${g.ch * 0.75}`} stroke={COLORS.missing} strokeWidth={0.35} strokeLinecap="round" />
        {showPlanned && state.planned.length > 0 && <PlannedRing g={g} />}
      </g>
    );
  }

  const X = xray
    ? { enamel: '#d9d9d9', dentin: '#a8a8a8', root: '#9a9a9a', pulp: '#3a3a3a', metal: '#ffffff', fill: '#f5f5f5' }
    : null;

  const crownFill = X ? X.enamel : state.crown ? `url(#${p}-crown)` : state.veneer ? `url(#${p}-veneer)` : `url(#${p}-enamel)`;
  const radiopaqueCrown = X && state.crown;

  return (
    <g filter={selected && !xray ? `url(#${p}-glow)` : undefined}>
      <clipPath id={clip}><path d={g.crown} /></clipPath>
      {/* roots or implant */}
      {state.implant ? (
        <ImplantShape fdi={fdi} p={p} xray={!!xray} />
      ) : (
        g.roots.map((r, i) => (
          <path key={i} d={r} fill={X ? X.root : `url(#${p}-root)`} stroke={outline} strokeWidth={sw}
            opacity={g.roots.length === 2 && i === 0 && g.roots.length > 1 && fdiIsUpperMolar(fdi) ? 0.75 : 1} />
        ))
      )}
      {/* pulp (x-ray shows it dark; chart shows it when treated) */}
      {!state.implant && X && !state.rootCanal && <path d={g.pulp} fill={X.pulp} opacity={0.75} />}
      {!state.implant && X && !state.rootCanal && g.canals.map((c, i) => <path key={i} d={c} stroke={X.pulp} strokeWidth={0.6} fill="none" opacity={0.6} />)}
      {/* crown */}
      {(!state.implant || state.crown) && (
        <path d={g.crown} fill={radiopaqueCrown ? X!.metal : crownFill} stroke={outline} strokeWidth={state.crown && !X ? 0.35 : sw} />
      )}
      {state.implant && !state.crown && !X && (
        <rect x={-g.cw * 0.25} y={0} width={g.cw * 0.5} height={1.6} rx={0.5} fill="#94a3b8" stroke={outline} strokeWidth={0.2} />
      )}
      {/* gloss highlight */}
      {!X && (!state.implant || state.crown) && (
        <path d={g.crown} fill={`url(#${p}-gloss)`} opacity={0.5} clipPath={`url(#${clip})`} transform={`translate(${-hw * 0.25},0) scale(0.45,1)`} />
      )}
      {/* root canal */}
      {state.rootCanal && !state.implant && (
        <g>
          <path d={g.pulp} fill={X ? X.metal : COLORS.rootCanal} opacity={X ? 0.95 : 0.85} />
          {g.canals.map((c, i) => <path key={i} d={c} stroke={X ? X.metal : COLORS.rootCanal} strokeWidth={X ? 0.75 : 0.65} fill="none" strokeLinecap="round" />)}
        </g>
      )}
      {state.pulpotomy && !state.rootCanal && <path d={g.pulp} fill={X ? X.fill : COLORS.pulpotomy} opacity={0.9} />}
      {/* fillings */}
      {!state.crown && state.fillings.length > 0 && (
        <g clipPath={`url(#${clip})`}>
          {state.fillings.map((s) => <FillingPatch key={s} s={s} hw={hw} ch={g.ch} color={X ? X.fill : COLORS.filling} />)}
        </g>
      )}
      {!X && !state.crown && state.cavities.length > 0 && (
        <g clipPath={`url(#${clip})`}>
          {state.cavities.map((s) => <FillingPatch key={s} s={s} hw={hw} ch={g.ch} color={CAVITY_COLOR} />)}
        </g>
      )}
      {state.sealant && !state.crown && (
        <g clipPath={`url(#${clip})`}><rect x={-hw} y={g.ch * 0.9} width={g.w} height={g.ch * 0.2} fill={X ? '#cfcfcf' : COLORS.sealant} opacity={0.85} /></g>
      )}
      {state.boneGraft && !X && (
        <g fill={COLORS.boneGraft} opacity={0.8}>
          {[-0.6, -0.2, 0.25, 0.6].map((k, i) => <circle key={i} cx={k * g.cw} cy={-g.rl * (0.55 + (i % 2) * 0.2)} r={0.55} />)}
        </g>
      )}
      {showPlanned && !X && state.planned.length > 0 && <PlannedRing g={g} />}
    </g>
  );
});

function fdiIsUpperMolar(fdi: number) {
  const q = Math.floor(fdi / 10), pos = fdi % 10;
  return [1, 2].includes(q) ? pos >= 6 : [5, 6].includes(q) ? pos >= 4 : false;
}

function PlannedRing({ g }: { g: ReturnType<typeof buccalGeom> }) {
  return (
    <g fill="none" stroke={COLORS.planned} strokeWidth={0.35} strokeDasharray="1 0.7">
      <path d={g.crown} transform="scale(1.12)" />
    </g>
  );
}

function FillingPatch({ s, hw, ch, color }: { s: Surface; hw: number; ch: number; color: string }) {
  switch (s) {
    case 'M': return <rect x={hw * 0.5} y={ch * 0.3} width={hw * 0.7} height={ch * 0.8} rx={0.8} fill={color} opacity={0.9} />;
    case 'D': return <rect x={-hw * 1.2} y={ch * 0.3} width={hw * 0.7} height={ch * 0.8} rx={0.8} fill={color} opacity={0.9} />;
    case 'O': return <rect x={-hw * 0.6} y={ch * 0.8} width={hw * 1.2} height={ch * 0.35} rx={0.8} fill={color} opacity={0.9} />;
    case 'B': return <ellipse cx={0} cy={ch * 0.4} rx={hw * 0.4} ry={ch * 0.18} fill={color} opacity={0.9} />;
    case 'L': return <ellipse cx={0} cy={ch * 0.55} rx={hw * 0.3} ry={ch * 0.14} fill="none" stroke={color} strokeWidth={0.5} strokeDasharray="0.6 0.4" />;
  }
}

function ImplantShape({ fdi, p, xray }: { fdi: number; p: string; xray: boolean }) {
  const im = implantGeom(fdi);
  return (
    <g>
      <path d={im.body} fill={xray ? '#ffffff' : `url(#${p}-implant)`} stroke={xray ? 'none' : '#334155'} strokeWidth={0.2} />
      {im.threads.map((t, i) => <path key={i} d={t} stroke={xray ? '#9a9a9a' : '#334155'} strokeWidth={0.28} />)}
      <path d={im.abutment} fill={xray ? '#ffffff' : '#94a3b8'} stroke={xray ? 'none' : '#334155'} strokeWidth={0.2} />
    </g>
  );
}

interface OcclusalProps {
  fdi: number;
  state?: ToothState;
  p: string;
  selected?: boolean;
  activeSurfaces?: Surface[]; // edit-mode selection
  onSurface?: (s: Surface) => void;
  showLetters?: boolean;
}

/** Chewing-surface view with the five surfaces (M, D, B, L, O). Mesial +x, buccal −y. */
export const OcclusalTooth = memo(function OcclusalTooth({ fdi, state = emptyState(), p, selected, activeSurfaces, onSurface, showLetters }: OcclusalProps) {
  const g = occlusalGeom(fdi);
  const z = surfaceZones(g.w, g.bl);
  const clip = `${p}-o${fdi}`;
  const outline = selected ? 'var(--sel, #7c3aed)' : COLORS.outline;
  const inner = `scale(0.5)`;
  const zoneFill = (s: Surface) =>
    activeSurfaces?.includes(s) ? 'rgba(139,92,246,0.55)'
      : state.cavities.includes(s) && !state.crown ? CAVITY_COLOR
      : state.fillings.includes(s) && !state.crown ? COLORS.filling
        : s === 'B' && state.veneer ? COLORS.veneer : 'transparent';

  if (state.missing && !state.implant) {
    return (
      <g opacity={0.6}>
        <path d={g.outline} fill="none" stroke={selected ? outline : COLORS.missing} strokeWidth={selected ? 0.5 : 0.3} strokeDasharray="0.8 0.6" />
        <path d={`M ${-g.w * 0.25} ${-g.bl * 0.25} L ${g.w * 0.25} ${g.bl * 0.25} M ${g.w * 0.25} ${-g.bl * 0.25} L ${-g.w * 0.25} ${g.bl * 0.25}`} stroke={COLORS.missing} strokeWidth={0.4} strokeLinecap="round" />
      </g>
    );
  }
  if (state.implant && !state.crown) {
    const r = Math.min(g.w, g.bl) * 0.28;
    return (
      <g>
        <path d={g.outline} fill="none" stroke={outline} strokeWidth={0.25} strokeDasharray="0.8 0.6" opacity={0.6} />
        <circle r={r} fill={`url(#${p}-implant)`} stroke="#334155" strokeWidth={0.25} />
        <path d={hexPath(r * 0.5)} fill="#475569" />
      </g>
    );
  }
  const base = state.crown ? `url(#${p}-crown)` : `url(#${p}-occ)`;
  return (
    <g filter={selected ? `url(#${p}-glow)` : undefined}>
      <clipPath id={clip}><path d={g.outline} /></clipPath>
      <path d={g.outline} fill={base} stroke={outline} strokeWidth={selected ? 0.5 : 0.25} />
      <g clipPath={`url(#${clip})`}>
        {(['M', 'D', 'B', 'L'] as const).map((s) => (
          <path key={s} d={z[s]} fill={zoneFill(s)} opacity={0.9}
            onClick={onSurface ? (e) => { e.stopPropagation(); onSurface(s); } : undefined}
            style={onSurface ? { cursor: 'pointer' } : undefined} />
        ))}
      </g>
      {!state.crown && g.grooves.map((d, i) => <path key={i} d={d} fill="none" stroke={state.sealant ? COLORS.sealant : '#b9b0cf'} strokeWidth={state.sealant ? 0.7 : 0.3} strokeLinecap="round" />)}
      <path d={g.outline} transform={inner} fill={zoneFill('O')} stroke={onSurface || showLetters ? '#b9b0cf' : 'none'} strokeWidth={0.25}
        onClick={onSurface ? (e) => { e.stopPropagation(); onSurface('O'); } : undefined} style={onSurface ? { cursor: 'pointer' } : undefined} />
      {onSurface && (['M', 'D', 'B', 'L'] as Surface[]).map((s) => {
        // zone separators
        const R = Math.max(g.w, g.bl);
        return s === 'M' ? <g key={s} clipPath={`url(#${clip})`} stroke="#b9b0cf" strokeWidth={0.2}>
          <line x1={-R} y1={-R} x2={R} y2={R} /><line x1={R} y1={-R} x2={-R} y2={R} />
        </g> : null;
      })}
      {state.rootCanal && <circle r={0.7} fill={COLORS.rootCanal} />}
      {showLetters && (
        <g fontSize={1.6} fill="#6b6385" textAnchor="middle" dominantBaseline="central" fontFamily="Inter Variable, sans-serif" style={{ pointerEvents: 'none' }}>
          <text x={g.w * 0.36} y={0}>M</text><text x={-g.w * 0.36} y={0}>D</text>
          <text x={0} y={-g.bl * 0.36}>B</text><text x={0} y={g.bl * 0.36}>L</text><text x={0} y={0}>O</text>
        </g>
      )}
    </g>
  );
});

function hexPath(r: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i;
    return `${i ? 'L' : 'M'} ${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  }).join(' ') + ' Z';
}
