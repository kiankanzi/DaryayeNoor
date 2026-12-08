import { useState } from 'react';
import { ClipboardList, CheckCircle2, Circle, PenLine, Pencil, Plus, Trash2, History, Eye, Flag, AlertTriangle, ChevronDown, Video } from 'lucide-react';
import { useDB, uid } from '../../data/store';
import { acceptPlan, approvePlanChanges, completePlan, savePlan } from '../../data/api';
import { usePatientId, useSession, useT } from '../../lib/session';
import { Avatar, Badge, Button, Card, Empty, Field, Input, Modal, PageHeader, Select, SignaturePad, Textarea, cx, toast } from '../../components/ui';
import { fmtDate, fmtDateTime, fmtMoney, fmtNum, relTime, toDigits } from '../../lib/format';
import { procColor } from '../../components/teeth/DentalChart';
import { allProcedures, procLabel, roleLabel, type TKey } from '../../lib/i18n';
import type { FindingKind, PlanItem, Procedure, PlanRevision, TreatmentPlan, User } from '../../data/types';
import { on } from '../../lib/features';

/** The usual treatment for each kind of finding, used to start a plan from what the dentist recorded on the chart. */
const FIX: Partial<Record<FindingKind, Procedure>> = {
  cavity: 'filling', crack: 'crown', fracture: 'crown', abscess: 'rootCanal', gumDisease: 'scaling', wear: 'crown',
  sensitivity: 'sealant', stain: 'whitening', impacted: 'extraction', missing: 'implant',
};

const total = (items: PlanItem[]) => items.reduce((s, i) => s + i.cost, 0);

/** Who may edit a plan: the dentist who owns it, or an admin. */
export function canEditPlan(user: User | null, plan: TreatmentPlan) {
  return !!user && (user.role === 'admin' || user.id === plan.dentistId);
}

export function Plans({ patientId: forced, staffView }: { patientId?: string; staffView?: boolean } = {}) {
  const self = usePatientId();
  const pid = forced ?? self;
  const { user } = useSession();
  const { t } = useT();
  const db = useDB((d) => d);
  const plans = db.plans.filter((p) => p.patientId === pid).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const patient = db.patients.find((p) => p.id === pid);
  const canCreate = staffView && (user?.role === 'admin' || (user?.role === 'dentist' && !!patient?.careTeam.includes(user.id)));
  const [editing, setEditing] = useState<TreatmentPlan | null>(null);

  const blank = (): TreatmentPlan => ({
    id: uid('plan'), patientId: pid, dentistId: user?.role === 'dentist' ? user.id : patient?.primaryDentistId ?? db.dentists[0].id,
    title: { fa: '', en: '' }, createdAt: new Date().toISOString(), status: 'proposed', items: [], revisions: [],
  });

  return (
    <div>
      {!staffView && <PageHeader title={t('plansTitle')} icon={<ClipboardList size={22} />} />}
      {canCreate && <div className="flex justify-end mb-4"><Button icon={<Plus size={16} />} onClick={() => setEditing(blank())}>{t('newPlan')}</Button></div>}
      {plans.length === 0 && <Card><Empty /></Card>}
      <div className="space-y-5">
        {plans.map((p) => <PlanCard key={p.id} plan={p} staffView={staffView} onEdit={() => setEditing(p)} />)}
      </div>
      {editing && <PlanEditor plan={editing} isNew={!db.plans.some((x) => x.id === editing.id)} onClose={() => setEditing(null)} />}
    </div>
  );
}

function PlanCard({ plan: p, staffView, onEdit }: { plan: TreatmentPlan; staffView?: boolean; onEdit: () => void }) {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const [signing, setSigning] = useState<'accept' | 'changes' | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [version, setVersion] = useState<PlanRevision | null>(null);
  const dentist = db.users.find((u) => u.id === p.dentistId)!;
  const sum = total(p.items);
  const ins = p.insuranceCover ?? 0;
  const phases = Array.from(new Set(p.items.map((i) => i.phase))).sort((a, b) => a - b);
  const doneCount = p.items.filter((i) => i.done).length;
  const editable = staffView && canEditPlan(user, p) && p.status !== 'completed';
  const lastChange = p.revisions.length > 1 ? p.revisions[p.revisions.length - 1] : null;

  return (
    <Card className="overflow-hidden animate-fade-up">
      {p.changePending && !staffView && (
        <div className="flex flex-wrap items-center gap-3 px-5 sm:px-6 py-3 bg-amber-50 dark:bg-amber-900/20 text-amber-900 dark:text-amber-100 text-sm border-b border-amber-100 dark:border-amber-900/40">
          <AlertTriangle size={16} className="shrink-0" /><span className="flex-1 min-w-[200px]">{t('planChanged')}</span>
          <Button size="sm" onClick={() => setSigning('changes')} icon={<PenLine size={14} />}>{t('approveChanges')}</Button>
        </div>
      )}
      <div className="p-5 sm:p-6 flex flex-wrap items-start justify-between gap-4 bg-gradient-to-br from-brand-50/80 to-transparent dark:from-brand-900/20">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={p.status === 'proposed' ? 'amber' : p.status === 'completed' ? 'green' : 'brand'}>{t(`plan_${p.status}` as TKey)}</Badge>
            {p.changePending && staffView && <Badge tone="amber">{t('awaitingPatient')}</Badge>}
            {lastChange && <span className="text-xs text-ink-500">{t('updated')} {relTime(lastChange.at, lang)}</span>}
          </div>
          <h2 className="text-lg font-bold mt-2">{L(p.title)}</h2>
          {p.appointmentId && (() => { const a = db.appointments.find((x) => x.id === p.appointmentId); return a ? <p className="text-xs text-brand-600 dark:text-brand-300 mt-1 inline-flex items-center gap-1"><Video size={12} />{t('suggestedInConsult', { date: fmtDate(a.start, lang) })}</p> : null; })()}
          <p className="text-sm text-ink-500 mt-1 flex items-center gap-2"><Avatar name={dentist.name} hue={dentist.avatarHue} size={22} />{L(dentist.name)} · {fmtDate(p.createdAt, lang)}</p>
        </div>
        <div className="text-end">
          <p className="text-xs text-ink-500">{t('estTotal')}</p>
          <p className="text-2xl font-bold tabular-nums">{fmtMoney(sum, lang)}</p>
          {ins > 0 && <p className="text-xs text-emerald-600">{t('insuranceCover')}: −{fmtMoney(ins, lang)}</p>}
          {ins > 0 && <p className="text-sm font-semibold mt-1">{t('yourShare')}: {fmtMoney(sum - ins, lang)}</p>}
        </div>
      </div>
      <div className="p-5 sm:p-6 grid md:grid-cols-3 gap-4">
        {phases.map((ph) => <PhaseList key={ph} phase={ph} items={p.items.filter((i) => i.phase === ph)} />)}
      </div>
      <div className="px-5 sm:px-6 pb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1 min-w-[200px]">
          <div className="h-2 rounded-full bg-ink-100 dark:bg-ink-800 overflow-hidden"><div className="h-full bg-gradient-to-r from-brand-400 to-brand-600 rounded-full" style={{ width: `${p.items.length ? (doneCount / p.items.length) * 100 : 0}%` }} /></div>
          <p className="text-xs text-ink-500 mt-1">{fmtNum(doneCount, lang)} / {fmtNum(p.items.length, lang)} {t('done')}
            {p.completedAt && <> · {t('completedOn')} {fmtDate(p.completedAt, lang)}</>}
            {!p.completedAt && p.acceptedAt && <> · {t('planAccepted')} {fmtDate(p.acceptedAt, lang)}</>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" icon={<History size={14} />} onClick={() => setShowHistory(!showHistory)}>
            {t('planHistory')} ({fmtNum(p.revisions.length, lang)}) <ChevronDown size={14} className={cx('transition', showHistory && 'rotate-180')} />
          </Button>
          {p.status === 'proposed' && !staffView && <Button icon={<PenLine size={16} />} onClick={() => setSigning('accept')}>{t('acceptPlan')}</Button>}
          {editable && <Button size="sm" variant="secondary" icon={<Pencil size={14} />} onClick={onEdit}>{t('editPlan')}</Button>}
          {editable && p.status !== 'proposed' && (
            <Button size="sm" icon={<Flag size={14} />} onClick={() => { if (confirm(t('planCompleteConfirm'))) { completePlan(p.id, user!.id); toast(t('plan_completed')); } }}>{t('markPlanComplete')}</Button>
          )}
        </div>
      </div>
      {showHistory && (
        <div className="px-5 sm:px-6 pb-6">
          <ol className="relative border-s-2 border-brand-100 dark:border-brand-900/50 ms-2 space-y-5">
            {[...p.revisions].reverse().map((r, i) => {
              const by = db.users.find((u) => u.id === r.byUserId);
              return (
                <li key={r.id} className="ps-5 relative">
                  <span className={cx('absolute -start-[7px] top-1.5 h-3 w-3 rounded-full ring-4 ring-white dark:ring-ink-900', i === 0 ? 'bg-brand-600' : 'bg-brand-300')} />
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
                    <span className="font-semibold text-ink-700 dark:text-ink-200">{t('version')} {fmtNum(p.revisions.length - i, lang)}</span>
                    <span>{fmtDateTime(r.at, lang)}</span>
                    {by && <span>· {L(by.name)} ({roleLabel(by.role, lang)})</span>}
                    <button onClick={() => setVersion(r)} className="inline-flex items-center gap-1 text-brand-600 hover:underline"><Eye size={12} />{t('viewVersion')}</button>
                  </div>
                  <ul className="mt-1.5 space-y-1">{r.changes.map((c, k) => <li key={k} className="text-sm">• {L(c)}</li>)}</ul>
                  {r.note && <p className="mt-1.5 text-sm text-ink-600 dark:text-ink-300 bg-ink-50 dark:bg-ink-800 rounded-xl px-3 py-2">«{r.note}»</p>}
                </li>
              );
            })}
          </ol>
        </div>
      )}
      {signing && <SignModal plan={p} mode={signing} onClose={() => setSigning(null)} />}
      {version && (
        <Modal open onClose={() => setVersion(null)} wide title={`${t('version')} ${fmtNum(p.revisions.indexOf(version) + 1, lang)} · ${fmtDate(version.at, lang)}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div><p className="font-semibold">{L(version.snapshot.title)}</p><Badge tone="slate">{t(`plan_${version.snapshot.status}` as TKey)}</Badge></div>
            <div className="text-end"><p className="text-xs text-ink-500">{t('estTotal')}</p><p className="text-xl font-bold tabular-nums">{fmtMoney(total(version.snapshot.items), lang)}</p>
              {!!version.snapshot.insuranceCover && <p className="text-xs text-emerald-600">{t('insuranceCover')}: −{fmtMoney(version.snapshot.insuranceCover, lang)}</p>}</div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {Array.from(new Set(version.snapshot.items.map((i) => i.phase))).sort((a, b) => a - b).map((ph) => <PhaseList key={ph} phase={ph} items={version.snapshot.items.filter((i) => i.phase === ph)} />)}
          </div>
        </Modal>
      )}
    </Card>
  );
}

function PhaseList({ phase, items }: { phase: number; items: PlanItem[] }) {
  const { t, L, lang } = useT();
  return (
    <div className="rounded-3xl ring-1 ring-ink-100 dark:ring-ink-800 p-4">
      <p className="text-xs font-semibold text-brand-600 mb-3">{t('phase')} {fmtNum(phase, lang)}</p>
      <ul className="space-y-3">
        {items.map((i) => (
          <li key={i.id} className="flex items-start gap-2.5">
            {i.done ? <CheckCircle2 size={18} className="text-emerald-500 shrink-0 mt-0.5" /> : <Circle size={18} className="text-ink-300 shrink-0 mt-0.5" />}
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-medium">{L(i.label)}</span>
              <span className="flex items-center gap-2 text-xs text-ink-500 mt-0.5">
                <span className="h-2 w-2 rounded-full" style={{ background: procColor(i.procedure) }} />
                {i.tooth ? `${t('tooth')} ${toDigits(i.tooth, lang)} · ` : ''}{fmtMoney(i.cost, lang)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PlanEditor({ plan, isNew, onClose }: { plan: TreatmentPlan; isNew: boolean; onClose: () => void }) {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const patient = db.patients.find((p) => p.id === plan.patientId);
  const [p, setP] = useState<TreatmentPlan>(structuredClone(plan));
  const [note, setNote] = useState('');
  const setItem = (id: string, patch: Partial<PlanItem>) => setP({ ...p, items: p.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
  const autoLabel = (i: Pick<PlanItem, 'procedure' | 'tooth'>, l: 'fa' | 'en') => `${procLabel(i.procedure, l)}${i.tooth ? ` ${i.tooth.toLocaleString(l === 'fa' ? 'fa-IR' : 'en', { useGrouping: false })}` : ''}`;
  const addItem = () => {
    const base = { procedure: 'filling' as const, tooth: undefined };
    setP({ ...p, items: [...p.items, { id: uid('pi'), ...base, label: { fa: autoLabel(base, 'fa'), en: autoLabel(base, 'en') }, cost: 0, phase: Math.max(1, ...p.items.map((i) => i.phase)), done: false }] });
  };
  // Open findings on the chart that the plan does not cover yet
  const fromFindings = db.findings.filter((f) => f.patientId === plan.patientId && !f.resolvedAt && FIX[f.kind]
    && !p.items.some((i) => i.tooth === f.tooth && i.procedure === FIX[f.kind]));
  const addFromFindings = () => {
    const phase = Math.max(1, ...p.items.map((i) => i.phase));
    const added = fromFindings.map((f) => {
      const base = { procedure: FIX[f.kind]!, tooth: f.tooth };
      const svc = db.settings.services.find((s) => s.id === base.procedure);
      return { id: uid('pi'), ...base, label: { fa: autoLabel(base, 'fa'), en: autoLabel(base, 'en') }, cost: svc?.price ?? 0, phase: f.severity === 'severe' ? 1 : phase, done: false };
    });
    setP({ ...p, items: [...p.items, ...added] });
  };
  const valid = (p.title.fa.trim() || p.title.en.trim()) && p.items.length > 0 && p.items.every((i) => i.cost >= 0 && (i.label.fa || i.label.en));
  const dentists = db.dentists.filter((d) => user?.role === 'admin' || d.id === user?.id || patient?.careTeam.includes(d.id));

  const save = () => {
    const title = { fa: p.title.fa || p.title.en, en: p.title.en || p.title.fa };
    savePlan({ ...p, title }, user!.id, note.trim() || undefined);
    toast(t('saved')); onClose();
  };

  return (
    <Modal open onClose={onClose} wide="xl" title={isNew ? t('newPlan') : t('editPlan')}
      footer={<Button disabled={!valid} onClick={save}>{t('save')}</Button>}>
      <div className="grid sm:grid-cols-3 gap-4">
        <Field label={t('titleFa')}><Input value={p.title.fa} onChange={(e) => setP({ ...p, title: { ...p.title, fa: e.target.value } })} /></Field>
        <Field label={t('titleEn')}><Input dir="ltr" value={p.title.en} onChange={(e) => setP({ ...p, title: { ...p.title, en: e.target.value } })} /></Field>
        <Field label={t('dentist')}>
          <Select value={p.dentistId} disabled={!isNew || user?.role !== 'admin'} onChange={(e) => setP({ ...p, dentistId: e.target.value })}>
            {dentists.map((d) => <option key={d.id} value={d.id}>{L(db.users.find((u) => u.id === d.id)?.name)}</option>)}
          </Select>
        </Field>
      </div>

      <div className="mt-5 rounded-3xl ring-1 ring-ink-100 dark:ring-ink-800 overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead><tr className="text-xs text-ink-500 bg-ink-50/60 dark:bg-ink-800/40">
            <th className="p-2.5 text-start font-medium w-16">{t('phase')}</th><th className="p-2.5 text-start font-medium w-20">{t('tooth')}</th>
            <th className="p-2.5 text-start font-medium w-40">{t('procedureCol')}</th><th className="p-2.5 text-start font-medium">{t('itemLabel')}</th>
            <th className="p-2.5 text-start font-medium w-36">{t('cost')}</th><th className="p-2.5 text-center font-medium w-14">{t('done')}</th><th className="w-10" />
          </tr></thead>
          <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
            {p.items.map((i) => (
              <tr key={i.id} className={cx(i.done && 'bg-emerald-50/40 dark:bg-emerald-900/10')}>
                <td className="p-2"><Select className="min-w-[4.5rem]" value={i.phase} onChange={(e) => setItem(i.id, { phase: Number(e.target.value) })}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{fmtNum(n, lang)}</option>)}</Select></td>
                <td className="p-2"><Input type="number" dir="ltr" min={0} max={85} value={i.tooth ?? ''} placeholder="—" onChange={(e) => {
                  const tooth = Number(e.target.value) || undefined;
                  const auto = i.label[lang] === autoLabel(i, lang);
                  setItem(i.id, { tooth, ...(auto ? { label: { fa: autoLabel({ ...i, tooth }, 'fa'), en: autoLabel({ ...i, tooth }, 'en') } } : {}) });
                }} /></td>
                <td className="p-2"><Select value={i.procedure} onChange={(e) => {
                  const procedure = e.target.value as PlanItem['procedure'];
                  const auto = i.label[lang] === autoLabel(i, lang);
                  setItem(i.id, { procedure, ...(auto ? { label: { fa: autoLabel({ ...i, procedure }, 'fa'), en: autoLabel({ ...i, procedure }, 'en') } } : {}) });
                }}>{allProcedures.filter((x) => x !== 'watch' && x !== 'exam').map((x) => <option key={x} value={x}>{procLabel(x, lang)}</option>)}</Select></td>
                <td className="p-2"><Input value={i.label[lang]} onChange={(e) => setItem(i.id, { label: { ...i.label, [lang]: e.target.value } })} /></td>
                <td className="p-2"><Input type="number" dir="ltr" min={0} step={100000} value={i.cost || ''} onChange={(e) => setItem(i.id, { cost: Number(e.target.value) })} /></td>
                <td className="p-2 text-center"><input type="checkbox" checked={i.done} onChange={(e) => setItem(i.id, { done: e.target.checked })} className="h-5 w-5 accent-emerald-600" aria-label={t('done')} /></td>
                <td className="p-2"><button onClick={() => setP({ ...p, items: p.items.filter((x) => x.id !== i.id) })} className="p-2 rounded-xl text-ink-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20" aria-label={t('delete')}><Trash2 size={15} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 border-t border-ink-100 dark:border-ink-800">
          <span className="flex flex-wrap gap-2">
            <Button size="sm" variant="soft" icon={<Plus size={14} />} onClick={addItem}>{t('addItem')}</Button>
            {fromFindings.length > 0 && <Button size="sm" variant="secondary" icon={<AlertTriangle size={14} />} onClick={addFromFindings}>{t('fromFindings')} ({fmtNum(fromFindings.length, lang)})</Button>}
          </span>
          <p className="text-sm">{t('estTotal')}: <b className="tabular-nums">{fmtMoney(total(p.items), lang)}</b></p>
        </div>
      </div>

      <div className="grid sm:grid-cols-[220px_1fr] gap-4 mt-5">
        <Field label={t('insuranceCover')} hint={p.insuranceCover ? fmtMoney(p.insuranceCover, lang) : undefined}>
          <Input type="number" dir="ltr" min={0} step={100000} value={p.insuranceCover ?? ''} onChange={(e) => setP({ ...p, insuranceCover: Number(e.target.value) || undefined })} />
        </Field>
        <Field label={<>{t('changeNote')} <span className="text-ink-400">({t('optional')})</span></>}><Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

function SignModal({ plan, mode, onClose }: { plan: TreatmentPlan; mode: 'accept' | 'changes'; onClose: () => void }) {
  const { t, L, lang } = useT();
  const [sig, setSig] = useState<string | null>(null);
  const [n, setN] = useState(1);
  const sum = total(plan.items) - (plan.insuranceCover ?? 0);
  const last = plan.revisions[plan.revisions.length - 1];
  return (
    <Modal open onClose={onClose} title={mode === 'accept' ? t('acceptPlan') : t('approveChanges')}
      footer={<Button disabled={!sig} onClick={() => {
        if (mode === 'accept') { acceptPlan(plan.id, sig!, n); toast(t('planAccepted')); } else { approvePlanChanges(plan.id, sig!); toast(t('changesApproved')); }
        onClose();
      }}>{t('confirm')}</Button>}>
      <p className="font-medium">{L(plan.title)}</p>
      {mode === 'changes' && last && (
        <div className="mt-3 rounded-2xl bg-amber-50 dark:bg-amber-900/20 p-4 text-sm">
          <ul className="space-y-1">{last.changes.map((c, i) => <li key={i}>• {L(c)}</li>)}</ul>
          {last.note && <p className="mt-2 text-ink-600 dark:text-ink-300">«{last.note}»</p>}
          <p className="mt-2 font-semibold">{t('estTotal')}: {fmtMoney(total(plan.items), lang)}</p>
        </div>
      )}
      <p className="text-sm text-ink-600 dark:text-ink-300 mt-3 leading-7 bg-ink-50 dark:bg-ink-800 rounded-2xl p-4">{t('consentText')}</p>
      {mode === 'accept' && on('payments') && (
        <div className="grid grid-cols-2 gap-3 mt-4 items-end">
          <label className="block"><span className="text-xs text-ink-500">{t('installmentsCount')}</span>
            <Select value={n} onChange={(e) => setN(+e.target.value)}>{[1, 2, 3, 4, 6].map((k) => <option key={k} value={k}>{fmtNum(k, lang)}</option>)}</Select>
          </label>
          <p className="text-sm text-end">{fmtMoney(Math.round(sum / n / 10000) * 10000, lang)} × {fmtNum(n, lang)}</p>
        </div>
      )}
      <div className="mt-4"><SignaturePad onChange={setSig} /></div>
    </Modal>
  );
}
