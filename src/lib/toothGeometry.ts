// Anatomical 2D tooth outlines, generated per tooth type from typical dimensions.
// Local coordinates (millimetres): x = mesiodistal with MESIAL at +x, y = 0 at the
// cemento-enamel junction, crown toward +y (occlusal), roots toward −y (apical).
// Upper teeth are drawn as-is (crowns pointing down in the chart); lower teeth are flipped.

import { dims, kindOf, rootCount, isPrimary, type ToothKind } from './teeth';

const f = (n: number) => Math.round(n * 100) / 100;

export interface BuccalGeom {
  crown: string;
  roots: string[]; // back-most first
  canals: string[];
  pulp: string;
  apexes: { x: number; y: number }[];
  w: number; ch: number; rl: number; cw: number;
}

export function buccalGeom(fdi: number): BuccalGeom {
  const { w, ch, rl } = dims(fdi);
  const kind = kindOf(fdi);
  const cw = w * (kind === 'molar' ? 0.8 : kind === 'incisor' ? 0.72 : 0.7);
  const crown = crownPath(kind, w, ch, cw);
  const n = rootCount(fdi);
  const lean = -w * 0.06; // apex leans distally (−x)
  const roots: string[] = [];
  const apexes: { x: number; y: number }[] = [];
  const hc = cw / 2;
  if (n === 1) {
    roots.push(singleRoot(hc, rl, lean));
    apexes.push({ x: lean, y: -rl });
  } else if (n === 2) {
    const fur = kindOf(fdi) === 'molar' ? -rl * (isPrimary(fdi) ? 0.18 : 0.28) : -rl * 0.55;
    roots.push(twoRoots(hc, rl, fur, lean, isPrimary(fdi) ? 1.25 : 1));
    apexes.push({ x: -hc * 0.62 + lean, y: -rl }, { x: hc * 0.58 + lean, y: -rl * 0.98 });
  } else {
    // upper molar: palatal root behind, two buccal roots in front
    roots.push(singleRoot(hc * 0.55, rl * 1.08, lean * 0.3));
    roots.push(twoRoots(hc, rl * 0.95, -rl * 0.3, lean, isPrimary(fdi) ? 1.3 : 1.1));
    apexes.push({ x: lean * 0.3, y: -rl * 1.08 }, { x: -hc * 0.62 + lean, y: -rl * 0.95 }, { x: hc * 0.58 + lean, y: -rl * 0.93 });
  }
  const pulpTop = ch * (kind === 'molar' ? 0.38 : 0.5);
  const pulp = `M ${f(-hc * 0.45)} ${f(-ch * 0.05)} C ${f(-hc * 0.5)} ${f(pulpTop * 0.7)}, ${f(-hc * 0.3)} ${f(pulpTop)}, 0 ${f(pulpTop)} C ${f(hc * 0.3)} ${f(pulpTop)}, ${f(hc * 0.5)} ${f(pulpTop * 0.7)}, ${f(hc * 0.45)} ${f(-ch * 0.05)} Z`;
  const canals = apexes.map((a) => `M 0 ${f(ch * 0.1)} Q ${f(a.x * 0.55)} ${f(a.y * 0.45)} ${f(a.x)} ${f(a.y + rl * 0.04)}`);
  return { crown, roots, canals, pulp, apexes, w, ch, rl, cw };
}

function crownPath(kind: ToothKind, w: number, ch: number, cw: number) {
  const hw = w / 2, hc = cw / 2;
  const p: string[] = [];
  p.push(`M ${f(-hc)} 0`);
  // distal side (−x) down to the contact area
  p.push(`C ${f(-hw * 0.98)} ${f(ch * 0.15)}, ${f(-hw * 1.03)} ${f(ch * 0.55)}, ${f(-hw * 0.9)} ${f(ch * 0.82)}`);
  if (kind === 'incisor') {
    p.push(`C ${f(-hw * 0.86)} ${f(ch * 0.95)}, ${f(-hw * 0.72)} ${f(ch)}, ${f(-hw * 0.45)} ${f(ch)}`);
    p.push(`Q ${f(-hw * 0.22)} ${f(ch * 1.025)}, 0 ${f(ch * 1.005)}`);
    p.push(`Q ${f(hw * 0.22)} ${f(ch * 1.025)}, ${f(hw * 0.45)} ${f(ch)}`);
    p.push(`C ${f(hw * 0.72)} ${f(ch)}, ${f(hw * 0.86)} ${f(ch * 0.95)}, ${f(hw * 0.9)} ${f(ch * 0.82)}`);
  } else if (kind === 'canine' || kind === 'premolar') {
    const tip = kind === 'canine' ? 1.08 : 1.04;
    p.push(`C ${f(-hw * 0.8)} ${f(ch * 0.93)}, ${f(-hw * 0.42)} ${f(ch * 0.94)}, ${f(-hw * 0.12)} ${f(ch * (tip - 0.05))}`);
    p.push(`Q ${f(hw * 0.02)} ${f(ch * tip)}, ${f(hw * 0.14)} ${f(ch * (tip - 0.055))}`);
    p.push(`C ${f(hw * 0.42)} ${f(ch * 0.92)}, ${f(hw * 0.8)} ${f(ch * 0.9)}, ${f(hw * 0.9)} ${f(ch * 0.8)}`);
  } else {
    // molar: distobuccal and mesiobuccal cusps with the buccal groove between
    p.push(`C ${f(-hw * 0.86)} ${f(ch * 0.97)}, ${f(-hw * 0.62)} ${f(ch * 1.05)}, ${f(-hw * 0.4)} ${f(ch * 1.04)}`);
    p.push(`C ${f(-hw * 0.2)} ${f(ch * 1.03)}, ${f(-hw * 0.08)} ${f(ch * 0.97)}, ${f(hw * 0.02)} ${f(ch * 0.94)}`);
    p.push(`C ${f(hw * 0.12)} ${f(ch * 0.99)}, ${f(hw * 0.24)} ${f(ch * 1.06)}, ${f(hw * 0.45)} ${f(ch * 1.05)}`);
    p.push(`C ${f(hw * 0.66)} ${f(ch * 1.04)}, ${f(hw * 0.86)} ${f(ch * 0.97)}, ${f(hw * 0.9)} ${f(ch * 0.8)}`);
  }
  // mesial side back up to the CEJ
  p.push(`C ${f(hw * 1.04)} ${f(ch * 0.55)}, ${f(hw * 0.99)} ${f(ch * 0.15)}, ${f(hc)} 0`);
  // CEJ curves toward the root in the middle
  p.push(`Q 0 ${f(-ch * 0.12)}, ${f(-hc)} 0 Z`);
  return p.join(' ');
}

function singleRoot(hc: number, rl: number, lean: number) {
  return `M ${f(-hc)} 1 C ${f(-hc * 1.02)} ${f(-rl * 0.4)}, ${f(-hc * 0.5 + lean)} ${f(-rl * 0.9)}, ${f(lean)} ${f(-rl)} C ${f(hc * 0.5 + lean)} ${f(-rl * 0.92)}, ${f(hc * 1.02)} ${f(-rl * 0.4)}, ${f(hc)} 1 Z`;
}

function twoRoots(hc: number, rl: number, fur: number, lean: number, spread: number) {
  const dA = -hc * 0.62 * spread + lean, mA = hc * 0.58 * spread + lean;
  return [
    `M ${f(-hc)} 1`,
    `C ${f(-hc * 1.05)} ${f(-rl * 0.4)}, ${f(dA - hc * 0.3)} ${f(-rl * 0.85)}, ${f(dA)} ${f(-rl)}`,
    `C ${f(dA + hc * 0.28)} ${f(-rl * 0.97)}, ${f(-hc * 0.18)} ${f(fur * 1.6)}, ${f(-hc * 0.1)} ${f(fur)}`,
    `Q 0 ${f(fur + rl * 0.07)}, ${f(hc * 0.1)} ${f(fur)}`,
    `C ${f(hc * 0.18)} ${f(fur * 1.6)}, ${f(mA - hc * 0.28)} ${f(-rl * 0.96)}, ${f(mA)} ${f(-rl * 0.98)}`,
    `C ${f(mA + hc * 0.3)} ${f(-rl * 0.85)}, ${f(hc * 1.05)} ${f(-rl * 0.4)}, ${f(hc)} 1 Z`,
  ].join(' ');
}

/** Implant fixture (screw) replacing the roots, plus abutment. */
export function implantGeom(fdi: number) {
  const { w, rl } = dims(fdi);
  const bw = Math.min(w * 0.5, 5), len = Math.min(rl * 0.85, 11.5);
  const body = `M ${f(-bw / 2)} -1 L ${f(-bw / 2)} ${f(-len * 0.8)} Q ${f(-bw / 2)} ${f(-len)}, 0 ${f(-len)} Q ${f(bw / 2)} ${f(-len)}, ${f(bw / 2)} ${f(-len * 0.8)} L ${f(bw / 2)} -1 Z`;
  const threads: string[] = [];
  for (let y = -2; y > -len * 0.85; y -= 1.3) threads.push(`M ${f(-bw / 2 - 0.5)} ${f(y)} L ${f(bw / 2 + 0.5)} ${f(y - 0.5)}`);
  const abutment = `M ${f(-bw * 0.35)} 1.6 L ${f(-bw * 0.42)} -1 L ${f(bw * 0.42)} -1 L ${f(bw * 0.35)} 1.6 Z`;
  return { body, threads, abutment, len, bw };
}

// ---------------- Occlusal (chewing-surface) outlines ----------------
// Local: x mesiodistal (mesial +x), y buccolingual (buccal −y).

export function occlusalGeom(fdi: number) {
  const { w, bl } = dims(fdi);
  const kind = kindOf(fdi);
  const hw = w / 2, hb = bl / 2;
  let outline: string, grooves: string[];
  if (kind === 'incisor') {
    outline = `M ${f(-hw)} ${f(-hb * 0.2)} C ${f(-hw)} ${f(-hb * 0.75)}, ${f(-hw * 0.55)} ${f(-hb)}, 0 ${f(-hb)} C ${f(hw * 0.55)} ${f(-hb)}, ${f(hw)} ${f(-hb * 0.75)}, ${f(hw)} ${f(-hb * 0.2)} C ${f(hw * 0.85)} ${f(hb * 0.45)}, ${f(hw * 0.35)} ${f(hb)}, 0 ${f(hb)} C ${f(-hw * 0.35)} ${f(hb)}, ${f(-hw * 0.85)} ${f(hb * 0.45)}, ${f(-hw)} ${f(-hb * 0.2)} Z`;
    grooves = [`M ${f(-hw * 0.78)} ${f(-hb * 0.45)} Q 0 ${f(-hb * 0.62)} ${f(hw * 0.78)} ${f(-hb * 0.45)}`];
  } else if (kind === 'canine') {
    outline = `M ${f(-hw)} 0 C ${f(-hw * 0.85)} ${f(-hb * 0.75)}, ${f(-hw * 0.35)} ${f(-hb)}, 0 ${f(-hb)} C ${f(hw * 0.35)} ${f(-hb)}, ${f(hw * 0.85)} ${f(-hb * 0.75)}, ${f(hw)} 0 C ${f(hw * 0.8)} ${f(hb * 0.65)}, ${f(hw * 0.35)} ${f(hb)}, 0 ${f(hb)} C ${f(-hw * 0.35)} ${f(hb)}, ${f(-hw * 0.8)} ${f(hb * 0.65)}, ${f(-hw)} 0 Z`;
    grooves = [`M ${f(-hw * 0.72)} ${f(-hb * 0.05)} L 0 ${f(-hb * 0.35)} L ${f(hw * 0.72)} ${f(-hb * 0.05)}`, `M 0 ${f(-hb * 0.35)} L 0 ${f(hb * 0.55)}`];
  } else if (kind === 'premolar') {
    outline = `M ${f(-hw)} 0 C ${f(-hw)} ${f(-hb * 0.7)}, ${f(-hw * 0.6)} ${f(-hb)}, 0 ${f(-hb)} C ${f(hw * 0.6)} ${f(-hb)}, ${f(hw)} ${f(-hb * 0.7)}, ${f(hw)} 0 C ${f(hw)} ${f(hb * 0.7)}, ${f(hw * 0.55)} ${f(hb * 0.95)}, 0 ${f(hb * 0.95)} C ${f(-hw * 0.55)} ${f(hb * 0.95)}, ${f(-hw)} ${f(hb * 0.7)}, ${f(-hw)} 0 Z`;
    grooves = [`M ${f(-hw * 0.6)} ${f(-hb * 0.02)} Q 0 ${f(hb * 0.1)} ${f(hw * 0.6)} ${f(-hb * 0.02)}`];
  } else {
    outline = `M ${f(-hw)} ${f(-hb * 0.05)} C ${f(-hw * 1.02)} ${f(-hb * 0.7)}, ${f(-hw * 0.65)} ${f(-hb)}, 0 ${f(-hb * 0.98)} C ${f(hw * 0.65)} ${f(-hb)}, ${f(hw * 1.02)} ${f(-hb * 0.7)}, ${f(hw)} ${f(-hb * 0.05)} C ${f(hw * 1.02)} ${f(hb * 0.65)}, ${f(hw * 0.62)} ${f(hb)}, 0 ${f(hb)} C ${f(-hw * 0.62)} ${f(hb)}, ${f(-hw * 1.02)} ${f(hb * 0.65)}, ${f(-hw)} ${f(-hb * 0.05)} Z`;
    grooves = [
      `M ${f(-hw * 0.62)} ${f(hb * 0.02)} Q 0 ${f(-hb * 0.08)} ${f(hw * 0.62)} ${f(hb * 0.02)}`,
      `M ${f(hw * 0.05)} ${f(-hb * 0.82)} L 0 ${f(-hb * 0.05)} L ${f(-hw * 0.12)} ${f(hb * 0.8)}`,
    ];
  }
  return { outline, grooves, w, bl };
}

/** Five surface zones for the occlusal diagram (relative to the outline, mesial +x, buccal −y). */
export function surfaceZones(w: number, bl: number) {
  const R = Math.max(w, bl);
  return {
    M: `M 0 0 L ${f(R)} ${f(-R)} L ${f(R)} ${f(R)} Z`,
    D: `M 0 0 L ${f(-R)} ${f(-R)} L ${f(-R)} ${f(R)} Z`,
    B: `M 0 0 L ${f(-R)} ${f(-R)} L ${f(R)} ${f(-R)} Z`,
    L: `M 0 0 L ${f(-R)} ${f(R)} L ${f(R)} ${f(R)} Z`,
  };
}
