import { useState } from 'react';
import { Check } from 'lucide-react';
import { useDB } from '../data/store';
import { confirmAppointment, consultFee, isOnline, setEstimate } from '../data/api';
import { useSession, useT } from '../lib/session';
import { Button, Field, Input, Modal, Select, Textarea, toast } from './ui';
import { serviceName } from './appointments';
import { fmtDate, fmtMoney, fmtNum, fmtTime } from '../lib/format';
import { modeLabel } from '../lib/i18n';
import type { Appointment } from '../data/types';

export const DURATIONS = [15, 30, 45, 60, 90, 120, 150, 180, 240];

/** Staff set the estimated price and time when confirming (or later editing) a booking. */
export function EstimateModal({ a, onClose, onDone }: { a: Appointment; onClose: () => void; onDone?: () => void }) {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const svc = db.settings.services.find((s) => s.id === a.service);
  const patient = db.users.find((u) => u.id === a.patientId);
  // Online consultations start from the fee for their type (phone and chat cost less than video).
  const fee = consultFee(db, a.service, a.mode);
  const [price, setPrice] = useState(a.estimate?.price ?? fee);
  const [duration, setDuration] = useState(a.estimate?.duration ?? a.duration);
  const [note, setNote] = useState(a.estimate?.note ?? '');
  const confirming = a.status === 'requested';
  const save = () => {
    const est = { price, duration, note: note.trim() || undefined };
    if (confirming) confirmAppointment(a.id, est, user!.id); else setEstimate(a.id, est, user!.id);
    toast(confirming ? t('appt_confirmed') : t('saved'));
    onDone?.(); onClose();
  };
  return (
    <Modal open onClose={onClose} title={confirming ? t('approveWithEstimate') : t('editEstimate')}
      footer={<Button disabled={price <= 0} icon={<Check size={16} />} onClick={save}>{confirming ? t('approve') : t('save')}</Button>}>
      <div className="rounded-2xl bg-ink-50 dark:bg-ink-800 p-3 text-sm mb-4">
        <b>{L(patient?.name)}</b> · {L(serviceName(db, a.service))}{isOnline(a.mode) && ` · ${modeLabel(a.mode, lang)}`}<br />
        <span className="text-ink-500">{fmtDate(a.start, lang, 'long')} · {fmtTime(a.start, lang)}</span>
        {a.reason && <p className="mt-1 text-ink-600 dark:text-ink-300">«{a.reason}»</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('estPrice')} hint={price > 0 ? fmtMoney(price, lang) : undefined}>
          <Input type="number" dir="ltr" min={0} step={100000} value={price || ''} onChange={(e) => setPrice(Number(e.target.value))} />
        </Field>
        <Field label={t('estDuration')}>
          <Select value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
            {DURATIONS.map((m) => <option key={m} value={m}>{fmtNum(m, lang)} {t('minutes')}</option>)}
          </Select>
        </Field>
      </div>
      {confirming && isOnline(a.mode) && (
        <p className="text-xs rounded-xl bg-brand-50 dark:bg-brand-900/30 text-brand-800 dark:text-brand-200 px-3 py-2 mb-3">{a.bookedVia === 'phone' ? t('bookedByPhone') : t('payOnlineNote')}</p>
      )}
      {svc && <p className="text-[11px] text-ink-400 mt-1">{t('defaultEstimate')}: {fmtMoney(fee, lang)}{isOnline(a.mode) && ` (${modeLabel(a.mode, lang)})`} · {fmtNum(svc.duration, lang)} {t('minutes')}</p>}
      <div className="mt-3"><Field label={<>{t('estNote')} <span className="text-ink-400">({t('optional')})</span></>}><Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></Field></div>
    </Modal>
  );
}
