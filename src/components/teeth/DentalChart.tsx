import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarRange, HeartPulse, Sparkles, ScanLine, Plus, Clock, Layers, History as HistoryIcon, AlertTriangle } from 'lucide-react';
import { useDB } from '../../data/store';
import { addToothRecord } from '../../data/api';
import { useSession, useT } from '../../lib/session';
import { ToothChart, type ChartView } from './ToothChart';
import { BuccalTooth, OcclusalTooth, ToothDefs } from './ToothSvg';
import { COLORS, applyFindings, dims, emptyState, isPatientLeft, isUpper, toothLabel, toothStates, type Numbering } from '../../lib/teeth';
import { FindingForm, FindingsLegend, FindingsList } from './Findings';
import { Badge, Button, Card, Empty, Field, Input, Select, Tabs, Textarea, cx, toast } from '../ui';
import { fmtDate, fmtMoney, toDigits } from '../../lib/format';
import { allProcedures, procLabel, surfaceLabel } from '../../lib/i18n';
import type { Procedure, Surface, ToothRecord } from '../../data/types';
import { on } from '../../lib/features';

export function DentalChart({ patientId, editable }: { patientId: string; editable?: boolean }) {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const patient = db.patients.find((p) => p.id === patientId);
  const allRecords = db.toothRecords.filter((r) => r.patientId === patientId);
  const [view, setView] = useState<ChartView>('front');
  const [dentition, setDentition] = useState<'adult' | 'primary'>(patient?.dentition ?? 'adult');
  const [numbering, setNumbering] = useState<Numbering>('fdi');
  const [proc, setProc] = useState<Procedure | ''>('');
  const [selected, setSelected] = useState<number | null>(null);

  // time travel: from the first record to today
  const doneDates = allRecords.filter((r) => r.status === 'done').map((r) => new Date(r.date).getTime());
  const minT = doneDates.length ? Math.min(...doneDates) - 86400_000 * 7 : Date.now() - 365 * 86400_000;
  const maxT = Date.now();
  const [asOfT, setAsOfT] = useState(maxT);
  const isNow = asOfT >= maxT - 86400_000;

  const records = proc ? allRecords.filter((r) => r.procedure === proc) : allRecords;
  const findings = db.findings.filter((f) => f.patientId === patientId);
  const states = useMemo(() => applyFindings(toothStates(records, new Date(asOfT), isNow), findings, new Date(asOfT)), [records, findings, asOfT, isNow]);
  const stops = Array.from(new Set(allRecords.filter((r) => r.status === 'done').map((r) => r.date.slice(0, 10)))).sort();

  const timeline = records.filter((r) => isNow || new Date(r.date).getTime() <= asOfT).sort((a, b) => b.date.localeCompare(a.date));
  const usedProcs = Array.from(new Set(allRecords.map((r) => r.procedure)));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Tabs value={view} onChange={setView} items={[{ value: 'front', label: t('viewFront') }, { value: 'arch', label: t('viewArch') }]} />
        <Tabs value={dentition} onChange={setDentition} items={[{ value: 'adult', label: t('adult') }, { value: 'primary', label: t('primary') }]} />
        <Tabs value={numbering} onChange={setNumbering} items={[{ value: 'fdi', label: 'FDI' }, { value: 'universal', label: 'Universal' }]} />
        <Select value={proc} onChange={(e) => setProc(e.target.value as Procedure | '')} className="!w-auto !py-1.5 !rounded-2xl">
          <option value="">{t('allTreatments')}</option>
          {usedProcs.map((p) => <option key={p} value={p}>{procLabel(p, lang)}</option>)}
        </Select>
      </div>

      <div className="grid xl:grid-cols-[1fr_380px] gap-5">
        <Card className="p-3 sm:p-5">
          <ToothChart states={states} view={view} dentition={dentition} numbering={numbering} selected={selected} onSelect={setSelected} lang={lang}
            labels={{ upper: t('upperJaw'), lower: t('lowerJaw'), right: t('patientRight'), left: t('patientLeft') }} />
          {/* time travel */}
          <div className="mt-4 px-2">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-ink-600 dark:text-ink-300 inline-flex items-center gap-1.5"><CalendarRange size={14} className="text-brand-500" />{t('timeTravel')}</span>
              <span className="flex items-center gap-2">
                <Badge tone={isNow ? 'green' : 'brand'}>{isNow ? t('now') : fmtDate(new Date(asOfT).toISOString(), lang)}</Badge>
                {!isNow && <button className="text-brand-600" onClick={() => setAsOfT(maxT)}>{t('now')}</button>}
              </span>
            </div>
            <div className="relative">
              <input type="range" min={minT} max={maxT} step={86400_000} value={asOfT} onChange={(e) => setAsOfT(+e.target.value)} className="w-full accent-brand-600" dir="ltr" aria-label={t('timeTravel')} />
              <div className="relative h-3" dir="ltr">
                {stops.map((s) => {
                  const pct = ((new Date(s).getTime() - minT) / (maxT - minT)) * 100;
                  return <button key={s} onClick={() => setAsOfT(new Date(s).getTime() + 3600_000 * 13)} title={fmtDate(s, lang)} className="absolute top-0 h-2.5 w-1 rounded-full bg-brand-300 hover:bg-brand-600 -translate-x-1/2" style={{ left: `${pct}%` }} />;
                })}
              </div>
            </div>
          </div>
          <Legend />
          <FindingsLegend />
        </Card>

        <ToothPanel patientId={patientId} tooth={selected} numbering={numbering} records={allRecords} editable={editable} stateNow={states.get(selected ?? -1)} />
      </div>

      <Card>
        <div className="px-5 pt-5 pb-3 flex items-center gap-2"><AlertTriangle size={16} className="text-brand-500" /><h3 className="font-semibold">{t('findingsTitle')}</h3></div>
        <div className="px-5 pb-5"><FindingsList patientId={patientId} editable={editable} numbering={numbering} onTooth={(n) => { setSelected(n); window.scrollTo({ top: 0, behavior: 'smooth' }); }} /></div>
      </Card>

      <Card>
        <div className="px-5 pt-5 pb-3 flex items-center gap-2"><HistoryIcon size={16} className="text-brand-500" /><h3 className="font-semibold">{t('toothHistory')}</h3></div>
        <div className="px-5 pb-5">
          {timeline.length === 0 && <Empty />}
          <ol className="relative border-s-2 border-brand-100 dark:border-ink-800 ms-2 space-y-4">
            {timeline.map((r) => <TimelineItem key={r.id} r={r} numbering={numbering} onTooth={(n) => { setSelected(n); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />)}
          </ol>
        </div>
      </Card>
      <p className="text-[11px] text-ink-400">{L(patient ? { fa: 'شماره‌گذاری FDI؛ نمای بیمار رو به شما (راست بیمار در سمت چپ تصویر).', en: 'FDI numbering; the patient faces you (patient’s right on the left of the image).' } : undefined)}</p>
    </div>
  );
}

function TimelineItem({ r, numbering, onTooth }: { r: ToothRecord; numbering: Numbering; onTooth: (n: number) => void }) {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const dentist = db.users.find((u) => u.id === r.dentistId);
  return (
    <li className="ms-5">
      <span className="absolute -start-[7px] mt-1.5 h-3 w-3 rounded-full ring-4 ring-white dark:ring-ink-900" style={{ background: procColor(r.procedure) }} />
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-sm">{procLabel(r.procedure, lang)}</span>
        {r.tooth ? <button onClick={() => onTooth(r.tooth)} className="text-xs px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200 hover:bg-brand-100">{t('tooth')} {toDigits(toothLabel(r.tooth, numbering), lang)}</button>
          : <Badge>{t('wholeMouth')}</Badge>}
        {r.status === 'planned' && <Badge tone="brand">{t('planned')}</Badge>}
        {r.surfaces?.length ? <span className="text-xs text-ink-500">{r.surfaces.join('')}</span> : null}
      </div>
      <p className="text-xs text-ink-500 mt-0.5">{fmtDate(r.date, lang)} · {L(dentist?.name)}{r.material ? ` · ${L(r.material)}` : ''}</p>
      {r.notes && <p className="text-sm text-ink-600 dark:text-ink-300 mt-1">{L(r.notes)}</p>}
    </li>
  );
}

export function procColor(p: Procedure) {
  const m: Partial<Record<Procedure, string>> = {
    filling: COLORS.filling, rootCanal: COLORS.rootCanal, pulpotomy: COLORS.pulpotomy, crown: COLORS.crown, bridge: COLORS.crown, veneer: COLORS.veneer,
    implant: COLORS.implant, extraction: COLORS.missing, sealant: COLORS.sealant, watch: COLORS.watch, boneGraft: COLORS.boneGraft,
  };
  return m[p] ?? COLORS.planned;
}

function Legend() {
  const { t, lang } = useT();
  const items: [string, string, boolean?][] = [
    [COLORS.enamel, lang === 'fa' ? 'سالم' : 'Healthy'], [COLORS.filling, procLabel('filling', lang)], [COLORS.rootCanal, procLabel('rootCanal', lang)],
    [COLORS.crown, procLabel('crown', lang)], [COLORS.veneer, procLabel('veneer', lang)], [COLORS.implant, procLabel('implant', lang)],
    [COLORS.sealant, procLabel('sealant', lang)], [COLORS.missing, lang === 'fa' ? 'کشیده‌شده / غایب' : 'Extracted / missing', true],
    [COLORS.watch, procLabel('watch', lang)], [COLORS.planned, t('planned'), true],
  ];
  return (
    <div className="mt-4 pt-4 border-t border-ink-100 dark:border-ink-800 flex flex-wrap gap-x-4 gap-y-2 px-2">
      {items.map(([c, l, dashed]) => (
        <span key={l} className="inline-flex items-center gap-1.5 text-xs text-ink-600 dark:text-ink-300">
          <span className="h-3 w-3 rounded" style={{ background: dashed ? 'transparent' : c, border: `1.5px ${dashed ? 'dashed' : 'solid'} ${c === COLORS.enamel ? COLORS.outline : c}` }} />{l}
        </span>
      ))}
    </div>
  );
}

function ToothPanel({ patientId, tooth, numbering, records, editable, stateNow }: { patientId: string; tooth: number | null; numbering: Numbering; records: ToothRecord[]; editable?: boolean; stateNow?: ReturnType<typeof emptyState> }) {
  const { t, L, lang } = useT();
  const { user } = useSession();
  const db = useDB((d) => d);
  const p = 'd' + useId().replace(/:/g, '');
  const [adding, setAdding] = useState(false);
  const [finding, setFinding] = useState(false);
  const [form, setForm] = useState<{ procedure: Procedure; surfaces: Surface[]; status: 'done' | 'planned'; notes: string; cost: string }>({ procedure: 'filling', surfaces: [], status: 'done', notes: '', cost: '' });

  if (!tooth) {
    return (
      <Card className="p-6 grid place-items-center text-center">
        <div>
          <span className="mx-auto grid place-items-center h-14 w-14 rounded-3xl bg-brand-50 dark:bg-brand-900/30 text-brand-600"><Layers size={24} /></span>
          <p className="font-semibold mt-3">{t('chartTitle')}</p>
          <p className="text-sm text-ink-500 mt-1">{t('chartSub')}</p>
        </div>
      </Card>
    );
  }
  const state = stateNow ?? emptyState();
  const list = records.filter((r) => r.tooth === tooth).sort((a, b) => b.date.localeCompare(a.date));
  const d = dims(tooth);
  const mirror = isPatientLeft(tooth) ? -1 : 1;
  const up = isUpper(tooth);
  const lastProc = list.find((r) => r.status === 'done')?.procedure;
  const care = lastProc ? db.kb.find((a) => a.category === 'care' && a.procedures?.includes(lastProc)) : undefined;
  const xrays = db.documents.filter((doc) => doc.patientId === patientId && doc.kind.startsWith('xray') && (doc.teeth?.includes(tooth) || doc.kind === 'xray-pano'));
  const pad = 3;

  return (
    <Card className="p-5 space-y-4 animate-fade-up" key={tooth}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-ink-500">{t('tooth')}</p>
          <p className="text-3xl font-extrabold text-brand-700 dark:text-brand-300">{toDigits(toothLabel(tooth, numbering), lang)}</p>
        </div>
        <div className="flex flex-wrap gap-1 justify-end max-w-[60%]">
          {state.missing && !state.implant && <Badge>{lang === 'fa' ? 'غایب' : 'Missing'}</Badge>}
          {state.implant && <Badge tone="slate">{procLabel('implant', lang)}</Badge>}
          {state.crown && <Badge tone="amber">{procLabel('crown', lang)}</Badge>}
          {state.veneer && <Badge tone="teal">{procLabel('veneer', lang)}</Badge>}
          {state.rootCanal && <Badge tone="rose">{procLabel('rootCanal', lang)}</Badge>}
          {state.fillings.length > 0 && <Badge tone="blue">{procLabel('filling', lang)} {state.fillings.join('')}</Badge>}
          {state.watch && <Badge tone="amber">{procLabel('watch', lang)}</Badge>}
          {state.planned.map((pp) => <Badge key={pp} tone="brand">{t('planned')}: {procLabel(pp, lang)}</Badge>)}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-3xl bg-gradient-to-b from-brand-50/60 to-white dark:from-ink-800 dark:to-ink-900 ring-1 ring-ink-100 dark:ring-ink-800 p-2">
          <p className="text-[10px] text-ink-400 text-center">{t('buccal')}</p>
          <svg viewBox={`${-d.w / 2 - pad} ${up ? -d.rl - pad - 1 : -d.ch - pad - 1} ${d.w + pad * 2} ${d.ch + d.rl + pad * 2 + 2}`} className="w-full h-44" direction="ltr">
            <ToothDefs p={p} />
            <g transform={`scale(${mirror} ${up ? 1 : -1})`}><BuccalTooth fdi={tooth} state={state} p={p} /></g>
          </svg>
        </div>
        <div className="rounded-3xl bg-gradient-to-b from-brand-50/60 to-white dark:from-ink-800 dark:to-ink-900 ring-1 ring-ink-100 dark:ring-ink-800 p-2">
          <p className="text-[10px] text-ink-400 text-center">{t('occlusal')}</p>
          <svg viewBox={`${-Math.max(d.w, d.bl) / 2 - 1.5} ${-Math.max(d.w, d.bl) / 2 - 1.5} ${Math.max(d.w, d.bl) + 3} ${Math.max(d.w, d.bl) + 3}`} className="w-full h-44" direction="ltr">
            <ToothDefs p={p + 'o'} />
            <g transform={`scale(${mirror} 1)`}>
              <OcclusalTooth fdi={tooth} state={state} p={p + 'o'} showLetters activeSurfaces={adding ? form.surfaces : undefined}
                onSurface={adding ? (s) => setForm((f) => ({ ...f, surfaces: f.surfaces.includes(s) ? f.surfaces.filter((x) => x !== s) : [...f.surfaces, s] })) : undefined} />
            </g>
          </svg>
        </div>
      </div>

      {editable && (adding ? (
        <div className="rounded-3xl ring-1 ring-brand-200 dark:ring-brand-800 p-4 space-y-3 bg-brand-50/40 dark:bg-brand-900/10">
          <Field label={t('selectProcedure')}>
            <Select value={form.procedure} onChange={(e) => setForm({ ...form, procedure: e.target.value as Procedure })}>
              {allProcedures.map((pp) => <option key={pp} value={pp}>{procLabel(pp, lang)}</option>)}
            </Select>
          </Field>
          {['filling', 'sealant', 'watch'].includes(form.procedure) && (
            <p className="text-xs text-ink-500">{t('surfaces')}: {form.surfaces.length ? form.surfaces.map((s) => surfaceLabel(s, lang)).join('، ') : (lang === 'fa' ? 'روی سطح‌ها در نمای جونده بزنید' : 'tap surfaces in the occlusal view')}</p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Field label={t('status')}>
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'done' | 'planned' })}>
                <option value="done">{t('done')}</option><option value="planned">{t('planned')}</option>
              </Select>
            </Field>
            <Field label={t('cost')}><Input inputMode="numeric" dir="ltr" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value.replace(/\D/g, '') })} /></Field>
          </div>
          <Field label={t('notes')}><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="!min-h-[60px]" /></Field>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={() => setAdding(false)}>{t('cancel')}</Button>
            <Button size="sm" onClick={() => {
              addToothRecord({ patientId, tooth, procedure: form.procedure, surfaces: form.surfaces.length ? form.surfaces : undefined, dentistId: user!.role === 'dentist' ? user!.id : db.patients.find((x) => x.id === patientId)!.primaryDentistId, status: form.status, notes: form.notes ? { fa: form.notes, en: form.notes } : undefined, cost: form.cost ? +form.cost : undefined });
              toast(t('recorded')); setAdding(false); setForm({ procedure: 'filling', surfaces: [], status: 'done', notes: '', cost: '' });
            }}>{t('save')}</Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-2">
          <Button variant="soft" className="w-full" icon={<Plus size={16} />} onClick={() => setAdding(true)}>{t('addTreatment')}</Button>
          {finding ? <FindingForm patientId={patientId} tooth={tooth} numbering={numbering} onDone={() => setFinding(false)} />
            : <Button variant="secondary" className="w-full" icon={<AlertTriangle size={16} />} onClick={() => setFinding(true)}>{t('addFinding')}</Button>}
        </div>
      ))}

      {db.findings.some((f) => f.patientId === patientId && f.tooth === tooth) && (
        <div>
          <p className="text-sm font-semibold mb-2 flex items-center gap-1.5"><AlertTriangle size={14} className="text-brand-500" />{t('findingsTitle')}</p>
          <FindingsList patientId={patientId} tooth={tooth} editable={editable} numbering={numbering} compact />
        </div>
      )}

      <div>
        <p className="text-sm font-semibold mb-2 flex items-center gap-1.5"><Clock size={14} className="text-brand-500" />{t('toothHistory')}</p>
        {list.length === 0 ? <p className="text-sm text-ink-500">{t('noToothHistory')}</p> : (
          <ul className="space-y-2.5">
            {list.map((r) => {
              const dn = db.users.find((u) => u.id === r.dentistId);
              return (
                <li key={r.id} className={cx('rounded-2xl p-3 ring-1', r.status === 'planned' ? 'ring-dashed ring-brand-300 bg-brand-50/50 dark:bg-brand-900/10' : 'ring-ink-100 dark:ring-ink-800')}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-medium"><span className="h-2.5 w-2.5 rounded-full" style={{ background: procColor(r.procedure) }} />{procLabel(r.procedure, lang)}</span>
                    <span className="text-[11px] text-ink-500">{fmtDate(r.date, lang)}</span>
                  </div>
                  <div className="text-xs text-ink-500 mt-1 space-y-0.5">
                    <p>{L(dn?.name)}{r.status === 'planned' && <> · <b className="text-brand-600">{t('planned')}</b></>}</p>
                    {r.surfaces?.length ? <p>{t('surfaces')}: {r.surfaces.map((s) => surfaceLabel(s, lang)).join('، ')}</p> : null}
                    {r.material && <p>{t('material')}: {L(r.material)}</p>}
                    {r.cost ? <p>{t('cost')}: {fmtMoney(r.cost, lang)}</p> : null}
                    {r.notes && <p className="text-ink-600 dark:text-ink-300">{L(r.notes)}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {!editable && (
        <div className="grid gap-2">
          {on('care') && care && <Link to={`/care#${care.id}`} className="flex items-center gap-2 text-sm p-3 rounded-2xl bg-rose-50/70 dark:bg-rose-900/10 text-rose-800 dark:text-rose-200 hover:bg-rose-50"><HeartPulse size={16} />{L(care.title)}</Link>}
          {on('assistant') && <Link to={`/ai?tooth=${tooth}`} className="flex items-center gap-2 text-sm p-3 rounded-2xl bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-200 hover:bg-brand-100"><Sparkles size={16} />{t('askAIAbout')}</Link>}
          {on('records') && xrays.length > 0 && <Link to={`/records?tooth=${tooth}`} className="flex items-center gap-2 text-sm p-3 rounded-2xl bg-ink-50 dark:bg-ink-800 hover:bg-ink-100"><ScanLine size={16} />{t('relatedXrays')} ({toDigits(xrays.length, lang)})</Link>}
        </div>
      )}
    </Card>
  );
}
