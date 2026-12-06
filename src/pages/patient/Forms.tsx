import { useState } from 'react';
import { FileSignature, ClipboardCheck, ScrollText, CheckCircle2 } from 'lucide-react';
import { useDB } from '../../data/store';
import { submitForm } from '../../data/api';
import { usePatientId, useT } from '../../lib/session';
import { Badge, Button, Card, Field, Input, Modal, PageHeader, SignaturePad, Toggle, toast } from '../../components/ui';
import { fmtDate } from '../../lib/format';
import type { TKey } from '../../lib/i18n';

const YESNO = ['heart', 'diabetes', 'bloodThinners', 'thyroid', 'pregnant', 'smoker'] as const;

export function Forms() {
  const pid = usePatientId();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const forms = db.forms.filter((f) => f.patientId === pid);
  const [open, setOpen] = useState<'medicalHistory' | 'consent' | null>(null);
  const last = (k: string) => forms.filter((f) => f.kind === k).sort((a, b) => b.at.localeCompare(a.at))[0];
  const cards = [
    { kind: 'medicalHistory' as const, title: t('medicalHistory'), icon: <ClipboardCheck size={22} />, desc: lang === 'fa' ? 'بیماری‌ها، داروها و حساسیت‌ها — قبل از هر درمان به‌روز کنید.' : 'Conditions, medications and allergies — keep it up to date before treatment.' },
    { kind: 'consent' as const, title: t('consentForm'), icon: <ScrollText size={22} />, desc: lang === 'fa' ? 'رضایت‌نامه عمومی درمان با امضای دیجیتال.' : 'General treatment consent with a digital signature.' },
  ];
  return (
    <div>
      <PageHeader title={t('formsTitle')} icon={<FileSignature size={22} />} />
      <div className="grid md:grid-cols-2 gap-5">
        {cards.map((c) => {
          const l = last(c.kind);
          return (
            <Card key={c.kind} className="p-6 flex flex-col">
              <div className="flex items-start gap-4">
                <span className="grid place-items-center h-12 w-12 rounded-2xl bg-brand-50 dark:bg-brand-900/30 text-brand-600">{c.icon}</span>
                <div className="flex-1">
                  <h3 className="font-semibold">{c.title}</h3>
                  <p className="text-sm text-ink-500 mt-1">{c.desc}</p>
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between">
                {l ? <Badge tone="green"><CheckCircle2 size={12} />{t('submitted')} · {fmtDate(l.at, lang)}</Badge> : <Badge tone="amber">{lang === 'fa' ? 'تکمیل نشده' : 'Not completed'}</Badge>}
                <Button variant={l ? 'secondary' : 'primary'} onClick={() => setOpen(c.kind)}>{l ? t('edit') : t('fillForm')}</Button>
              </div>
            </Card>
          );
        })}
      </div>
      {open === 'medicalHistory' && <MedicalForm onClose={() => setOpen(null)} prev={last('medicalHistory')?.answers} />}
      {open === 'consent' && <ConsentForm onClose={() => setOpen(null)} />}
      <p className="sr-only">{L(undefined)}</p>
    </div>
  );

  function MedicalForm({ onClose, prev }: { onClose: () => void; prev?: Record<string, string | boolean> }) {
    const [a, setA] = useState<Record<string, string | boolean>>(prev ?? {});
    const [sig, setSig] = useState<string | null>(null);
    return (
      <Modal open onClose={onClose} title={t('medicalHistory')} wide
        footer={<Button disabled={!sig} onClick={() => { submitForm({ patientId: pid, kind: 'medicalHistory', title: { fa: 'پرسشنامه سوابق پزشکی', en: 'Medical history questionnaire' }, answers: a, signature: sig! }); toast(t('submitted')); onClose(); }}>{t('submit')}</Button>}>
        <div className="space-y-3">
          {YESNO.map((k) => (
            <div key={k} className="flex items-center justify-between gap-4 py-2 border-b border-ink-100 dark:border-ink-800">
              <span className="text-sm">{t(`q_${k}` as TKey)}</span>
              <Toggle checked={!!a[k]} onChange={(v) => setA({ ...a, [k]: v })} label={a[k] ? t('yes') : t('no')} />
            </div>
          ))}
          <Field label={t('q_allergies')}><Input value={String(a.allergies ?? '')} onChange={(e) => setA({ ...a, allergies: e.target.value })} /></Field>
          <Field label={t('q_meds')}><Input value={String(a.meds ?? '')} onChange={(e) => setA({ ...a, meds: e.target.value })} /></Field>
          <SignaturePad onChange={setSig} />
          {!sig && <p className="text-xs text-ink-400">{t('signatureRequired')}</p>}
        </div>
      </Modal>
    );
  }

  function ConsentForm({ onClose }: { onClose: () => void }) {
    const [agree, setAgree] = useState(false);
    const [sig, setSig] = useState<string | null>(null);
    return (
      <Modal open onClose={onClose} title={t('consentForm')}
        footer={<Button disabled={!agree || !sig} onClick={() => { submitForm({ patientId: pid, kind: 'consent', title: { fa: 'رضایت‌نامه درمان', en: 'Treatment consent' }, answers: { agree: true }, signature: sig! }); toast(t('submitted')); onClose(); }}>{t('submit')}</Button>}>
        <p className="text-sm leading-7 bg-ink-50 dark:bg-ink-800 rounded-2xl p-4">{t('consentText')}</p>
        <label className="flex items-center gap-2 mt-4 text-sm"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="accent-brand-600 h-4 w-4" />{t('agree')}</label>
        <div className="mt-4"><SignaturePad onChange={setSig} /></div>
      </Modal>
    );
  }
}
