import { useMemo, useState } from 'react';
import { Check, Plus, RotateCcw, Trash2, AlertTriangle, GitCompareArrows } from 'lucide-react';
import { useDB } from '../../data/store';
import { addFinding, deleteFinding, resolveFinding } from '../../data/api';
import { useSession, useT } from '../../lib/session';
import { ToothChart } from './ToothChart';
import { DIFFERENCE_KINDS, DIFF_COLOR, SEVERITY_COLORS, applyFindings, isDifference, toothLabel, toothStates, type Numbering } from '../../lib/teeth';
import { Badge, Button, Field, Input, Select, cx, toast } from '../ui';
import { fmtDate, toDigits } from '../../lib/format';
import { findingLabel, severityLabel, surfaceLabel } from '../../lib/i18n';
import type { FindingKind, ProblemKind, Severity, Surface, ToothFinding } from '../../data/types';

export const PROBLEM_KINDS: ProblemKind[] = ['cavity', 'crack', 'fracture', 'abscess', 'gumDisease', 'recession', 'wear', 'sensitivity', 'mobility', 'stain', 'impacted', 'other'];
const SURFACE_KINDS: FindingKind[] = ['cavity', 'crack', 'fracture', 'wear', 'stain'];
const SEVERITIES: Severity[] = ['mild', 'moderate', 'severe'];
const RANK: Record<Severity, number> = { mild: 1, moderate: 2, severe: 3 };

export const sevTone = (s?: Severity) => (s === 'severe' ? 'rose' : s === 'moderate' ? 'amber' : 'amber') as 'rose' | 'amber';

/** Who records the finding: the dentist themself, or (for an admin) the consulting or primary dentist. */
function useRecorder(patientId: string, dentistId?: string) {
  const { user } = useSession();
  const db = useDB((d) => d);
  if (user?.role === 'dentist') return user.id;
  return dentistId ?? db.patients.find((p) => p.id === patientId)?.primaryDentistId ?? db.dentists[0].id;
}

/** The form to record a problem (with severity) or a difference from the chart on one tooth. */
export function FindingForm({ patientId, tooth, appointmentId, dentistId, numbering = 'fdi', onDone }: {
  patientId: string; tooth: number; appointmentId?: string; dentistId?: string; numbering?: Numbering; onDone?: () => void;
}) {
  const { user } = useSession();
  const { t, lang } = useT();
  const recorder = useRecorder(patientId, dentistId);
  const [kind, setKind] = useState<FindingKind>('cavity');
  const [severity, setSeverity] = useState<Severity>('moderate');
  const [surfaces, setSurfaces] = useState<Surface[]>([]);
  const [note, setNote] = useState('');
  const diff = isDifference(kind);
  const save = () => {
    addFinding({ patientId, tooth, kind, severity: diff ? undefined : severity, surfaces: SURFACE_KINDS.includes(kind) && surfaces.length ? surfaces : undefined, note: note.trim() || undefined, dentistId: recorder, appointmentId }, user!.id);
    toast(t('findingSaved'));
    setNote(''); setSurfaces([]);
    onDone?.();
  };
  return (
    <div className="rounded-3xl ring-1 ring-brand-200 dark:ring-brand-800 p-4 space-y-3 bg-brand-50/40 dark:bg-brand-900/10" data-testid="finding-form">
      <p className="text-sm font-semibold">{t('tooth')} {toDigits(toothLabel(tooth, numbering), lang)}</p>
      <Field label={t('findingKind')}>
        <Select value={kind} onChange={(e) => setKind(e.target.value as FindingKind)} data-testid="finding-kind">
          <optgroup label={t('problems')}>{PROBLEM_KINDS.map((k) => <option key={k} value={k}>{findingLabel(k, lang)}</option>)}</optgroup>
          <optgroup label={t('differences')}>{DIFFERENCE_KINDS.map((k) => <option key={k} value={k}>{findingLabel(k, lang)}</option>)}</optgroup>
        </Select>
      </Field>
      {diff ? <p className="text-xs text-ink-500">{t('differencesHint')}</p> : (
        <Field label={t('severity')}>
          <div className="grid grid-cols-3 gap-1.5" role="radiogroup">
            {SEVERITIES.map((s) => (
              <button key={s} type="button" role="radio" aria-checked={severity === s} onClick={() => setSeverity(s)} data-testid={`sev-${s}`}
                className={cx('h-9 rounded-xl text-sm ring-1 flex items-center justify-center gap-1.5 transition', severity === s ? 'ring-2 font-semibold bg-white dark:bg-ink-900' : 'ring-ink-200 dark:ring-ink-700')}
                style={severity === s ? { boxShadow: `0 0 0 2px ${SEVERITY_COLORS[s]}` } : undefined}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: SEVERITY_COLORS[s] }} />{severityLabel(s, lang)}
              </button>
            ))}
          </div>
        </Field>
      )}
      {SURFACE_KINDS.includes(kind) && (
        <Field label={t('surfaces')}>
          <div className="flex flex-wrap gap-1.5">
            {(['M', 'O', 'D', 'B', 'L'] as Surface[]).map((s) => (
              <button key={s} type="button" aria-pressed={surfaces.includes(s)} onClick={() => setSurfaces(surfaces.includes(s) ? surfaces.filter((x) => x !== s) : [...surfaces, s])}
                className={cx('h-8 px-2.5 rounded-lg text-xs ring-1', surfaces.includes(s) ? 'bg-brand-600 text-white ring-brand-600' : 'ring-ink-200 dark:ring-ink-700')}>{surfaceLabel(s, lang)}</button>
            ))}
          </div>
        </Field>
      )}
      <Field label={<>{t('notes')} <span className="text-ink-400">({t('optional')})</span></>}><Input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      <Button size="sm" className="w-full" icon={<Plus size={15} />} onClick={save}>{t('addFinding')}</Button>
    </div>
  );
}

/** Open problems (worst first), differences from the chart, and resolved items. */
export function FindingsList({ patientId, tooth, editable, highlight, numbering = 'fdi', onTooth, compact }: {
  patientId: string; tooth?: number | null; editable?: boolean; highlight?: string; numbering?: Numbering; onTooth?: (n: number) => void; compact?: boolean;
}) {
  const { t, lang } = useT();
  const db = useDB((d) => d);
  const [showResolved, setShowResolved] = useState(false);
  const all = db.findings.filter((f) => f.patientId === patientId && (!tooth || f.tooth === tooth));
  const open = all.filter((f) => !f.resolvedAt);
  const problems = open.filter((f) => !isDifference(f.kind)).sort((a, b) => RANK[b.severity ?? 'mild'] - RANK[a.severity ?? 'mild'] || b.date.localeCompare(a.date));
  const diffs = open.filter((f) => isDifference(f.kind)).sort((a, b) => b.date.localeCompare(a.date));
  const resolved = all.filter((f) => f.resolvedAt);
  if (!all.length) return <p className="text-sm text-ink-500">{t('noFindings')}</p>;
  const row = (f: ToothFinding) => <FindingRow key={f.id} f={f} editable={editable} isNew={highlight ? f.appointmentId === highlight : Date.now() - new Date(f.date).getTime() < 7 * 86400_000} numbering={numbering} onTooth={tooth ? undefined : onTooth} />;
  return (
    <div className={cx('space-y-4', compact && 'space-y-3')} data-testid="findings-list">
      {problems.length > 0 && <div><p className="text-xs font-semibold text-ink-500 mb-2 flex items-center gap-1.5"><AlertTriangle size={13} />{t('problems')}</p><ul className="space-y-2">{problems.map(row)}</ul></div>}
      {diffs.length > 0 && <div><p className="text-xs font-semibold text-ink-500 mb-2 flex items-center gap-1.5"><GitCompareArrows size={13} />{t('differences')}</p><ul className="space-y-2">{diffs.map(row)}</ul></div>}
      {resolved.length > 0 && (
        <div>
          <button className="text-xs text-ink-500 hover:text-brand-600" onClick={() => setShowResolved(!showResolved)}>{t('findingResolved')} ({toDigits(resolved.length, lang)})</button>
          {showResolved && <ul className="space-y-2 mt-2 opacity-70">{resolved.map(row)}</ul>}
        </div>
      )}
    </div>
  );
}

function FindingRow({ f, editable, isNew, numbering, onTooth }: { f: ToothFinding; editable?: boolean; isNew: boolean; numbering: Numbering; onTooth?: (n: number) => void }) {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const dentist = db.users.find((u) => u.id === f.dentistId);
  const diff = isDifference(f.kind);
  const color = diff ? DIFF_COLOR : SEVERITY_COLORS[f.severity ?? 'mild'];
  return (
    <li className="flex items-start gap-3 rounded-2xl p-3 ring-1 ring-ink-100 dark:ring-ink-800 bg-white/60 dark:bg-ink-900/40">
      <button onClick={() => onTooth?.(f.tooth)} disabled={!onTooth} className="shrink-0 grid place-items-center h-10 w-10 rounded-xl text-sm font-bold text-white" style={{ background: color }} aria-label={`${t('tooth')} ${f.tooth}`}>
        {toDigits(toothLabel(f.tooth, numbering), lang)}
      </button>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-medium">{findingLabel(f.kind, lang)}</span>
          {f.severity && <Badge tone={sevTone(f.severity)}><span className="h-2 w-2 rounded-full" style={{ background: SEVERITY_COLORS[f.severity] }} />{severityLabel(f.severity, lang)}</Badge>}
          {diff && <Badge tone="blue">{t('differsLegend')}</Badge>}
          {f.surfaces?.length ? <span className="text-xs text-ink-500">{f.surfaces.map((s) => surfaceLabel(s, lang)).join('، ')}</span> : null}
          {isNew && !f.resolvedAt && <Badge tone="brand">{t('newBadge')}</Badge>}
        </div>
        {f.note && <p className="text-xs text-ink-600 dark:text-ink-300 mt-0.5">{f.note}</p>}
        <p className="text-[11px] text-ink-400 mt-0.5">{fmtDate(f.date, lang)} · {L(dentist?.name)}</p>
      </div>
      {editable && (
        <div className="flex gap-1 shrink-0">
          <button onClick={() => resolveFinding(f.id, user!.id, !f.resolvedAt)} title={f.resolvedAt ? t('reopen') : t('markResolved')} aria-label={f.resolvedAt ? t('reopen') : t('markResolved')}
            className="p-1.5 rounded-lg text-ink-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20">{f.resolvedAt ? <RotateCcw size={15} /> : <Check size={15} />}</button>
          <button onClick={() => deleteFinding(f.id, user!.id)} title={t('delete')} aria-label={t('delete')}
            className="p-1.5 rounded-lg text-ink-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20"><Trash2 size={15} /></button>
        </div>
      )}
    </li>
  );
}

/** Chart + form + list, used in the consultation room: the dentist taps a tooth and records what they see; the patient watches it update. */
export function FindingsBoard({ patientId, appointmentId, dentistId, editable }: { patientId: string; appointmentId?: string; dentistId?: string; editable?: boolean }) {
  const { t, lang } = useT();
  const db = useDB((d) => d);
  const [tooth, setTooth] = useState<number | null>(null);
  const patient = db.patients.find((p) => p.id === patientId);
  const records = db.toothRecords.filter((r) => r.patientId === patientId);
  const findings = db.findings.filter((f) => f.patientId === patientId);
  const states = useMemo(() => applyFindings(toothStates(records, new Date(), true), findings), [records, findings]);
  return (
    <div className="grid lg:grid-cols-[1.4fr_1fr] gap-5">
      <div>
        <div className="rounded-3xl ring-1 ring-ink-100 dark:ring-ink-800 p-3">
          <ToothChart states={states} view="front" dentition={patient?.dentition ?? 'adult'} numbering="fdi" selected={tooth} onSelect={setTooth} lang={lang}
            labels={{ upper: t('upperJaw'), lower: t('lowerJaw'), right: t('patientRight'), left: t('patientLeft') }} />
          <FindingsLegend />
        </div>
        {editable && !tooth && <p className="text-sm text-ink-500 mt-3">{t('pickTooth')}</p>}
      </div>
      <div className="space-y-4">
        {editable && tooth && <FindingForm key={tooth} patientId={patientId} tooth={tooth} appointmentId={appointmentId} dentistId={dentistId} />}
        <FindingsList patientId={patientId} editable={editable} highlight={appointmentId} onTooth={setTooth} compact />
      </div>
    </div>
  );
}

export function FindingsLegend() {
  const { t, lang } = useT();
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 px-2 text-xs text-ink-600 dark:text-ink-300">
      {SEVERITIES.map((s) => <span key={s} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: SEVERITY_COLORS[s] }} />{severityLabel(s, lang)}</span>)}
      <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rotate-45" style={{ background: DIFF_COLOR }} />{t('differsLegend')}</span>
      <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded" style={{ background: '#7c2d12' }} />{t('cavityLegend')}</span>
    </div>
  );
}
