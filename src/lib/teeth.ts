import type { DifferenceKind, FindingKind, Procedure, Severity, Surface, ToothFinding, ToothRecord } from '../data/types';

export type ToothKind = 'incisor' | 'canine' | 'premolar' | 'molar';
export type Numbering = 'fdi' | 'universal';

// Viewer faces the patient: the patient's right is on the viewer's left.
export const ADULT_UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
export const ADULT_LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
export const PRIMARY_UPPER = [55, 54, 53, 52, 51, 61, 62, 63, 64, 65];
export const PRIMARY_LOWER = [85, 84, 83, 82, 81, 71, 72, 73, 74, 75];

export const quadrant = (fdi: number) => Math.floor(fdi / 10);
export const position = (fdi: number) => fdi % 10;
export const isPrimary = (fdi: number) => quadrant(fdi) >= 5;
export const isUpper = (fdi: number) => [1, 2, 5, 6].includes(quadrant(fdi));
/** Teeth on the patient's left are drawn mirrored so their mesial side faces the midline. */
export const isPatientLeft = (fdi: number) => [2, 3, 6, 7].includes(quadrant(fdi));

export function kindOf(fdi: number): ToothKind {
  const p = position(fdi);
  if (isPrimary(fdi)) return p <= 2 ? 'incisor' : p === 3 ? 'canine' : 'molar';
  return p <= 2 ? 'incisor' : p === 3 ? 'canine' : p <= 5 ? 'premolar' : 'molar';
}

export function toUniversal(fdi: number): string {
  const q = quadrant(fdi), p = position(fdi);
  if (q === 1) return String(9 - p);
  if (q === 2) return String(8 + p);
  if (q === 3) return String(25 - p);
  if (q === 4) return String(24 + p);
  const L = 'ABCDEFGHIJKLMNOPQRST';
  if (q === 5) return L[5 - p];
  if (q === 6) return L[4 + p];
  if (q === 7) return L[15 - p];
  return L[14 + p];
}

export const toothLabel = (fdi: number, n: Numbering) => (n === 'fdi' ? String(fdi) : toUniversal(fdi));

/** Approximate crown/root dimensions in millimetres (mesiodistal width, crown height, root length, buccolingual depth). */
export function dims(fdi: number) {
  const p = position(fdi);
  if (isPrimary(fdi)) {
    const up: Record<number, number[]> = { 1: [6.5, 6, 10, 5], 2: [5.2, 5.6, 11, 4.5], 3: [7, 6.5, 13, 6.5], 4: [7.3, 5.2, 10, 8.5], 5: [8.2, 5.7, 11, 9.5] };
    const lo: Record<number, number[]> = { 1: [4.2, 5, 9, 4], 2: [4.6, 5.2, 10, 4.5], 3: [5.2, 6, 11, 5.5], 4: [7.7, 6, 9.8, 7.5], 5: [9.9, 5.5, 11, 8.8] };
    const [w, ch, rl, bl] = (isUpper(fdi) ? up : lo)[p];
    return { w, ch, rl, bl };
  }
  const up: Record<number, number[]> = {
    1: [8.6, 10.5, 13, 7], 2: [6.6, 9, 13, 6], 3: [7.6, 10, 17, 8], 4: [7, 8.5, 14, 9], 5: [6.8, 8.5, 14, 9],
    6: [10.2, 7.5, 12.5, 11], 7: [9.2, 7, 12, 11], 8: [8.6, 6.5, 11, 10],
  };
  const lo: Record<number, number[]> = {
    1: [5.2, 9, 12.5, 6], 2: [5.8, 9.5, 14, 6.4], 3: [6.9, 11, 16, 7.5], 4: [7, 8.5, 14, 7.5], 5: [7.1, 8, 14.5, 8],
    6: [11.2, 7.5, 14, 10.5], 7: [10.5, 7, 13, 10], 8: [10, 7, 11, 9.5],
  };
  const [w, ch, rl, bl] = (isUpper(fdi) ? up : lo)[p];
  return { w, ch, rl, bl };
}

/** Number of roots visible on a buccal view. */
export function rootCount(fdi: number): 1 | 2 | 3 {
  const k = kindOf(fdi), up = isUpper(fdi);
  if (k === 'molar') return up ? 3 : 2;
  if (!isPrimary(fdi) && up && position(fdi) === 4) return 2;
  return 1;
}

// ---------------- State ----------------
export interface ToothState {
  missing: boolean;
  implant: boolean;
  crown: boolean;
  bridge: boolean;
  veneer: boolean;
  rootCanal: boolean;
  pulpotomy: boolean;
  sealant: boolean;
  boneGraft: boolean;
  watch: boolean;
  fillings: Surface[];
  planned: Procedure[];
  recordCount: number;
  /** From the dentist's findings: surfaces with decay, the worst open problem, and whether the mouth differs from the chart here. */
  cavities: Surface[];
  worst?: Severity;
  differs: boolean;
}

export const emptyState = (): ToothState => ({
  missing: false, implant: false, crown: false, bridge: false, veneer: false, rootCanal: false, pulpotomy: false,
  sealant: false, boneGraft: false, watch: false, fillings: [], planned: [], recordCount: 0, cavities: [], differs: false,
});

export const DIFFERENCE_KINDS: DifferenceKind[] = ['missing', 'extra', 'rotated', 'misaligned', 'unrecordedWork', 'retainedPrimary'];
export const isDifference = (k: FindingKind): k is DifferenceKind => (DIFFERENCE_KINDS as FindingKind[]).includes(k);
const RANK: Record<Severity, number> = { mild: 1, moderate: 2, severe: 3 };
export const SEVERITY_COLORS: Record<Severity, string> = { mild: '#eab308', moderate: '#f97316', severe: '#dc2626' };
export const DIFF_COLOR = '#0ea5e9';
export const CAVITY_COLOR = '#7c2d12';

/** Adds the dentist's open findings to the chart: decay is drawn on its surfaces, and teeth get a severity or difference marker. */
export function applyFindings(states: Map<number, ToothState>, findings: ToothFinding[], asOf?: Date) {
  for (const f of findings) {
    if (f.resolvedAt || (asOf && new Date(f.date) > asOf)) continue;
    let s = states.get(f.tooth);
    if (!s) { s = emptyState(); states.set(f.tooth, s); }
    if (isDifference(f.kind)) {
      s.differs = true;
      if (f.kind === 'missing') s.missing = true;
      continue;
    }
    if (f.kind === 'cavity') s.cavities = Array.from(new Set([...s.cavities, ...(f.surfaces?.length ? f.surfaces : ['O' as Surface])]));
    if (f.severity && (!s.worst || RANK[f.severity] > RANK[s.worst])) s.worst = f.severity;
  }
  return states;
}

/** Replays the records in date order to get the mouth as it was on `asOf`. */
export function toothStates(records: ToothRecord[], asOf: Date, includePlanned: boolean): Map<number, ToothState> {
  const map = new Map<number, ToothState>();
  const get = (n: number) => { let s = map.get(n); if (!s) { s = emptyState(); map.set(n, s); } return s; };
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  for (const r of sorted) {
    if (r.tooth === 0) continue;
    if (r.status === 'planned') { if (includePlanned) get(r.tooth).planned.push(r.procedure); continue; }
    if (new Date(r.date) > asOf) continue;
    const s = get(r.tooth);
    s.recordCount++;
    switch (r.procedure) {
      case 'extraction': Object.assign(s, { ...emptyState(), missing: true, recordCount: s.recordCount }); break;
      case 'implant': s.implant = true; s.missing = false; break;
      case 'crown': s.crown = true; s.fillings = []; break;
      case 'bridge': s.bridge = true; s.crown = true; break;
      case 'veneer': s.veneer = true; break;
      case 'rootCanal': s.rootCanal = true; break;
      case 'pulpotomy': s.pulpotomy = true; break;
      case 'sealant': s.sealant = true; break;
      case 'boneGraft': s.boneGraft = true; break;
      case 'watch': s.watch = true; break;
      case 'filling': s.fillings = Array.from(new Set([...s.fillings, ...(r.surfaces ?? ['O'])])); s.watch = false; break;
      default: break;
    }
  }
  return map;
}

export const COLORS = {
  enamel: '#fdfcff', enamelShade: '#e7e1f3', root: '#f1e6d2', rootShade: '#dccbae', outline: '#8e86a8',
  filling: '#3b82f6', rootCanal: '#e11d48', crown: '#f59e0b', veneer: '#14b8a6', implant: '#64748b',
  sealant: '#22c55e', watch: '#f97316', planned: '#8b5cf6', missing: '#b8b2c9', pulpotomy: '#fb7185', boneGraft: '#a78bfa',
};

export const LEGEND: { key: keyof typeof COLORS; proc: Procedure | 'healthy' | 'missing' }[] = [
  { key: 'enamel', proc: 'healthy' }, { key: 'filling', proc: 'filling' }, { key: 'rootCanal', proc: 'rootCanal' },
  { key: 'crown', proc: 'crown' }, { key: 'veneer', proc: 'veneer' }, { key: 'implant', proc: 'implant' },
  { key: 'sealant', proc: 'sealant' }, { key: 'missing', proc: 'missing' }, { key: 'watch', proc: 'watch' }, { key: 'planned', proc: 'watch' },
];
