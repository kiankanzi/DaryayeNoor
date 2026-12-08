import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Clock, CreditCard, Lock, MapPin, MessageSquareText, Phone, Video, Wallet, MessagesSquare, ScanLine, Paperclip, Link2, ExternalLink } from 'lucide-react';
import { DocStage } from './AnnotatedDoc';
import type { Appointment, DB } from '../data/types';
import { useDB } from '../data/store';
import { useSession, useT } from '../lib/session';
import { consultChatWindow, isOnline, payConsultation } from '../data/api';
import { apptStatusLabel, modeLabel } from '../lib/i18n';
import { download, fmtDate, fmtMoney, fmtNum, fmtTime, toDigits } from '../lib/format';
import { Avatar, Badge, Button, Modal, cx, toast } from './ui';
import { OpenLink } from './XrayLink';

export const apptTone = (s: Appointment['status']) =>
  ({ requested: 'amber', awaitingPayment: 'blue', expired: 'slate', confirmed: 'green', completed: 'slate', cancelled: 'rose', declined: 'rose', noShow: 'rose' } as const)[s];

export function serviceName(db: DB, id: string) {
  return db.settings.services.find((s) => s.id === id)?.name;
}

export const ModeIcon = ({ mode, size = 11 }: { mode: Appointment['mode']; size?: number }) =>
  mode === 'phone' ? <Phone size={size} /> : mode === 'chat' ? <MessageSquareText size={size} /> : mode === 'video' ? <Video size={size} /> : <MapPin size={size} />;

/** An online consultation (video, phone or chat) can be opened from 10 minutes before until the end. */
export function canJoin(a: Appointment) {
  if (!isOnline(a.mode) || a.status !== 'confirmed') return false;
  const start = new Date(a.start).getTime();
  return Date.now() > start - 10 * 60_000 && Date.now() < start + a.duration * 60_000;
}

export function icsFor(a: Appointment, title: string, location: string) {
  const d = (iso: string) => iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const end = new Date(new Date(a.start).getTime() + a.duration * 60000).toISOString();
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Daryaye Noor//Portal//EN', 'BEGIN:VEVENT', `UID:${a.id}@daryayenoor`,
    `DTSTAMP:${d(new Date().toISOString())}`, `DTSTART:${d(a.start)}`, `DTEND:${d(end)}`, `SUMMARY:${title}`, `LOCATION:${location}`,
    'BEGIN:VALARM', 'TRIGGER:-PT24H', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}

export function ApptRow({ a, showPatient, actions, compact }: { a: Appointment; showPatient?: boolean; actions?: React.ReactNode; compact?: boolean }) {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const who = db.users.find((u) => u.id === (showPatient ? a.patientId : a.dentistId));
  const svc = serviceName(db, a.service);
  return (
    <div className={cx('flex flex-wrap items-center gap-3 sm:gap-4', compact ? 'py-2.5' : 'p-4')}>
      <div className="w-14 shrink-0 text-center rounded-2xl bg-brand-50 dark:bg-brand-900/30 py-1.5">
        <div className="text-[10px] text-brand-500">{fmtDate(a.start, lang, 'short').split(' ').slice(1).join(' ')}</div>
        <div className="text-lg font-bold text-brand-700 dark:text-brand-200 leading-none mt-0.5">{fmtDate(a.start, lang, 'short').split(' ')[0]}</div>
      </div>
      <div className="flex-1 min-w-[180px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-ink-900 dark:text-ink-50">{L(svc)}</span>
          <Badge tone={apptTone(a.status)}>{apptStatusLabel(a.status, lang)}</Badge>
          {isOnline(a.mode) && <Badge tone="brand"><ModeIcon mode={a.mode} />{modeLabel(a.mode, lang)}</Badge>}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-ink-500">
          <span className="inline-flex items-center gap-1"><Clock size={12} />{fmtTime(a.start, lang)} · {a.duration} {t('minutes')}</span>
          {who && <span className="inline-flex items-center gap-1.5"><Avatar name={who.name} hue={who.avatarHue} size={18} />{L(who.name)}</span>}
          {a.mode === 'inPerson' && !compact && <span className="inline-flex items-center gap-1"><MapPin size={12} />{t('clinicShort')}</span>}
        </div>
        {!compact && a.estimate && ['confirmed', 'completed'].includes(a.status) && (
          <div className="mt-1.5 inline-flex flex-wrap items-center gap-x-2 text-xs rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-200 px-2 py-1">
            <Wallet size={12} /><span>{t('estimate')}: <b>{fmtMoney(a.estimate.price, lang)}</b> · {fmtNum(a.estimate.duration, lang)} {t('minutes')}</span>
            {a.estimate.note && <span className="text-emerald-700/80 dark:text-emerald-300/80">— {a.estimate.note}</span>}
          </div>
        )}
        {!compact && a.status === 'requested' && <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-300">{isOnline(a.mode) ? t('waitingDentist', { name: L(db.users.find((u) => u.id === a.dentistId)?.name) }) : t('pendingEstimate')}</p>}
        {!compact && a.status === 'awaitingPayment' && a.payment && (
          <div className="mt-1.5 inline-flex flex-wrap items-center gap-x-2 text-xs rounded-lg bg-sky-50 dark:bg-sky-900/20 text-sky-800 dark:text-sky-200 px-2 py-1">
            <CreditCard size={12} /><b>{fmtMoney(a.payment.amount, lang)}</b><span>· {t('payBy', { when: `${fmtDate(a.payment.dueBy, lang)} ${fmtTime(a.payment.dueBy, lang)}` })}</span>
          </div>
        )}
        {!compact && a.payment?.paidAt && <p className="mt-1 text-[11px] text-ink-400">{t('paidRef', { ref: toDigits(a.payment.ref ?? '', lang) })}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function JoinButton({ a }: { a: Appointment }) {
  const { t } = useT();
  if (!isOnline(a.mode) || a.status !== 'confirmed' || new Date(a.start).getTime() + a.duration * 60000 < Date.now()) return null;
  const ok = canJoin(a);
  return (
    <Link to={`/consult/${a.id}`} title={ok ? undefined : t('joinSoon')}>
      <Button size="sm" variant={ok ? 'primary' : 'soft'} icon={<ModeIcon mode={a.mode} size={14} />}>{a.mode === 'video' ? t('joinCall') : a.mode === 'chat' ? t('openChat') : t('openConsult')}</Button>
    </Link>
  );
}

/** After an online consultation, the patient and dentist can keep chatting for a set time. */
export function FollowUpButton({ a, staff }: { a: Appointment; staff?: boolean }) {
  const { t, lang } = useT();
  const db = useDB((d) => d);
  if (!isOnline(a.mode) || a.status !== 'completed' || !a.threadId) return null;
  const w = consultChatWindow(db, a);
  if (Date.now() >= w.closes) return null;
  const until = `${fmtDate(new Date(w.closes).toISOString(), lang, 'short')} ${fmtTime(new Date(w.closes).toISOString(), lang)}`;
  return (
    <Link to={staff ? `/admin/inbox?thread=${a.threadId}` : `/chat?thread=${a.threadId}`} title={t('chatOpenUntil', { when: until })}>
      <Button size="sm" variant="soft" icon={<MessagesSquare size={14} />}>{t('followUpChat')}</Button>
    </Link>
  );
}

export function IcsButton({ a }: { a: Appointment }) {
  const { t, L } = useT();
  const db = useDB((d) => d);
  return (
    <Button size="sm" variant="ghost" icon={<CalendarPlus size={14} />}
      onClick={() => download(`daryayenoor-${a.id}.ics`, icsFor(a, `${L(db.settings.clinicName)} — ${L(serviceName(db, a.service))}`, L(db.settings.address)), 'text/calendar')}>
      {t('addToCalendar')}
    </Button>
  );
}

/** The online consultation fee, paid after the dentist confirms. Payment happens on the bank gateway's page, never in the portal. */
export function PayButton({ a }: { a: Appointment }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  if (a.status !== 'awaitingPayment' || !a.payment) return null;
  return (
    <>
      <Button size="sm" icon={<CreditCard size={14} />} onClick={() => setOpen(true)}>{t('payNow')}</Button>
      {open && <PayModal a={a} onClose={() => setOpen(false)} />}
    </>
  );
}

function PayModal({ a, onClose }: { a: Appointment; onClose: () => void }) {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const [busy, setBusy] = useState(false);
  const dentist = db.users.find((u) => u.id === a.dentistId);
  const pay = () => {
    setBusy(true);
    // Demo: stands in for the redirect to the bank gateway and its verified callback.
    setTimeout(() => { payConsultation(a.id, user!.id); toast(t('paidOk')); onClose(); }, 900);
  };
  return (
    <Modal open onClose={onClose} title={t('payTitle')}
      footer={<Button disabled={busy} icon={<Lock size={15} />} onClick={pay}>{busy ? '…' : `${t('goToGateway')} · ${fmtMoney(a.payment!.amount, lang)}`}</Button>}>
      <div className="rounded-2xl bg-ink-50 dark:bg-ink-800 p-4 text-sm space-y-1">
        <p className="font-semibold">{L(serviceName(db, a.service))} · <span className="inline-flex items-center gap-1"><ModeIcon mode={a.mode} size={13} />{modeLabel(a.mode, lang)}</span></p>
        <p className="text-ink-500">{L(dentist?.name)} · {fmtDate(a.start, lang, 'long')} · {fmtTime(a.start, lang)}</p>
        <p className="text-2xl font-bold pt-2">{fmtMoney(a.payment!.amount, lang)}</p>
        <p className="text-xs text-sky-700 dark:text-sky-300">{t('payBy', { when: `${fmtDate(a.payment!.dueBy, lang)} ${fmtTime(a.payment!.dueBy, lang)}` })}</p>
      </div>
      <p className="text-xs text-ink-500 mt-4 leading-relaxed flex gap-2"><Lock size={14} className="shrink-0 mt-0.5" />{t('payGatewayNote')}</p>
    </Modal>
  );
}

/** X-rays and photos the patient sent with a consultation request. */
export function RequestFiles({ a }: { a: Appointment }) {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const [open, setOpen] = useState<string | null>(null);
  const docs = db.documents.filter((d) => d.appointmentId === a.id && d.uploadedBy === 'patient');
  if (!docs.length) return null;
  const doc = docs.find((d) => d.id === open);
  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="request-files">
      <span className="text-xs text-ink-500 inline-flex items-center gap-1"><Paperclip size={12} />{t('filesAttached', { n: fmtNum(docs.length, lang) })}</span>
      {docs.map((d) => d.kind === 'link' ? (
        <OpenLink key={d.id} doc={d} className="h-11 px-3 rounded-xl ring-1 ring-ink-200 dark:ring-ink-700 inline-flex items-center gap-1.5 text-xs font-medium text-brand-700 dark:text-brand-300 hover:ring-brand-400">
          <Link2 size={15} /><span className="max-w-[9rem] truncate">{L(d.title)}</span><ExternalLink size={12} />
        </OpenLink>
      ) : (
        <button key={d.id} onClick={() => setOpen(d.id)} title={L(d.title)} className="h-11 w-11 rounded-xl overflow-hidden ring-1 ring-ink-200 dark:ring-ink-700 bg-ink-900 grid place-items-center text-white hover:ring-brand-400">
          {d.dataUrl ? <img src={d.dataUrl} alt="" className="h-full w-full object-cover" /> : <ScanLine size={18} />}
        </button>
      ))}
      {doc && (
        <Modal open wide="xl" onClose={() => setOpen(null)} title={L(doc.title)}>
          <DocStage doc={doc} marks={db.marks.filter((m) => m.docId === doc.id)} />
        </Modal>
      )}
    </div>
  );
}
