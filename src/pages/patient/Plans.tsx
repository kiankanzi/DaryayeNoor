import { useState } from 'react';
import { ClipboardList, CheckCircle2, Circle, PenLine } from 'lucide-react';
import { useDB } from '../../data/store';
import { acceptPlan } from '../../data/api';
import { usePatientId, useT } from '../../lib/session';
import { Avatar, Badge, Button, Card, Empty, Modal, PageHeader, Select, SignaturePad, toast } from '../../components/ui';
import { fmtDate, fmtMoney, fmtNum, toDigits } from '../../lib/format';
import { procColor } from '../../components/teeth/DentalChart';
import type { TreatmentPlan } from '../../data/types';
import type { TKey } from '../../lib/i18n';

export function Plans({ patientId: forced, staffView }: { patientId?: string; staffView?: boolean } = {}) {
  const self = usePatientId();
  const pid = forced ?? self;
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const plans = db.plans.filter((p) => p.patientId === pid).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const [signing, setSigning] = useState<TreatmentPlan | null>(null);

  return (
    <div>
      {!staffView && <PageHeader title={t('plansTitle')} icon={<ClipboardList size={22} />} />}
      {plans.length === 0 && <Card><Empty /></Card>}
      <div className="space-y-5">
        {plans.map((p) => {
          const dentist = db.users.find((u) => u.id === p.dentistId)!;
          const total = p.items.reduce((s, i) => s + i.cost, 0);
          const ins = p.insuranceCover ?? 0;
          const phases = Array.from(new Set(p.items.map((i) => i.phase))).sort();
          const doneCount = p.items.filter((i) => i.done).length;
          return (
            <Card key={p.id} className="overflow-hidden animate-fade-up">
              <div className="p-5 sm:p-6 flex flex-wrap items-start justify-between gap-4 bg-gradient-to-br from-brand-50/80 to-transparent dark:from-brand-900/20">
                <div>
                  <div className="flex items-center gap-2"><Badge tone={p.status === 'proposed' ? 'amber' : p.status === 'completed' ? 'green' : 'brand'}>{t(`plan_${p.status}` as TKey)}</Badge><span className="text-xs text-ink-500">{fmtDate(p.createdAt, lang)}</span></div>
                  <h2 className="text-lg font-bold mt-2">{L(p.title)}</h2>
                  <p className="text-sm text-ink-500 mt-1 flex items-center gap-2"><Avatar name={dentist.name} hue={dentist.avatarHue} size={22} />{L(dentist.name)}</p>
                </div>
                <div className="text-end">
                  <p className="text-xs text-ink-500">{t('estTotal')}</p>
                  <p className="text-2xl font-bold tabular-nums">{fmtMoney(total, lang)}</p>
                  {ins > 0 && <p className="text-xs text-emerald-600">{t('insuranceCover')}: −{fmtMoney(ins, lang)}</p>}
                  {ins > 0 && <p className="text-sm font-semibold mt-1">{t('yourShare')}: {fmtMoney(total - ins, lang)}</p>}
                </div>
              </div>
              <div className="p-5 sm:p-6 grid md:grid-cols-3 gap-4">
                {phases.map((ph) => (
                  <div key={ph} className="rounded-3xl ring-1 ring-ink-100 dark:ring-ink-800 p-4">
                    <p className="text-xs font-semibold text-brand-600 mb-3">{t('phase')} {fmtNum(ph, lang)}</p>
                    <ul className="space-y-3">
                      {p.items.filter((i) => i.phase === ph).map((i) => (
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
                ))}
              </div>
              <div className="px-5 sm:px-6 pb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex-1 min-w-[200px]">
                  <div className="h-2 rounded-full bg-ink-100 dark:bg-ink-800 overflow-hidden"><div className="h-full bg-gradient-to-r from-brand-400 to-brand-600 rounded-full" style={{ width: `${(doneCount / p.items.length) * 100}%` }} /></div>
                  <p className="text-xs text-ink-500 mt-1">{fmtNum(doneCount, lang)} / {fmtNum(p.items.length, lang)} {t('done')}</p>
                </div>
                {p.status === 'proposed' && !staffView ? <Button icon={<PenLine size={16} />} onClick={() => setSigning(p)}>{t('acceptPlan')}</Button>
                  : p.acceptedAt && <span className="text-xs text-ink-500">{t('planAccepted')} · {fmtDate(p.acceptedAt, lang)}</span>}
              </div>
            </Card>
          );
        })}
      </div>
      {signing && <SignModal plan={signing} onClose={() => setSigning(null)} />}
    </div>
  );
}

function SignModal({ plan, onClose }: { plan: TreatmentPlan; onClose: () => void }) {
  const { t, L, lang } = useT();
  const [sig, setSig] = useState<string | null>(null);
  const [n, setN] = useState(1);
  const total = plan.items.reduce((s, i) => s + i.cost, 0) - (plan.insuranceCover ?? 0);
  return (
    <Modal open onClose={onClose} title={t('acceptPlan')}
      footer={<Button disabled={!sig} onClick={() => { acceptPlan(plan.id, sig!, n); toast(t('planAccepted')); onClose(); }}>{t('confirm')}</Button>}>
      <p className="font-medium">{L(plan.title)}</p>
      <p className="text-sm text-ink-600 dark:text-ink-300 mt-3 leading-7 bg-ink-50 dark:bg-ink-800 rounded-2xl p-4">{t('consentText')}</p>
      <div className="grid grid-cols-2 gap-3 mt-4 items-end">
        <label className="block"><span className="text-xs text-ink-500">{t('installmentsCount')}</span>
          <Select value={n} onChange={(e) => setN(+e.target.value)}>{[1, 2, 3, 4, 6].map((k) => <option key={k} value={k}>{fmtNum(k, lang)}</option>)}</Select>
        </label>
        <p className="text-sm text-end">{fmtMoney(Math.round(total / n / 10000) * 10000, lang)} × {fmtNum(n, lang)}</p>
      </div>
      <div className="mt-4"><SignaturePad onChange={setSig} /></div>
    </Modal>
  );
}
