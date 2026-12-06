import { Link } from 'react-router-dom';
import { CalendarPlus, Clock, MapPin, Video, Wallet } from 'lucide-react';
import type { Appointment, DB } from '../data/types';
import { useDB } from '../data/store';
import { useT } from '../lib/session';
import { apptStatusLabel } from '../lib/i18n';
import { download, fmtDate, fmtMoney, fmtNum, fmtTime } from '../lib/format';
import { Avatar, Badge, Button, cx } from './ui';

export const apptTone = (s: Appointment['status']) =>
  ({ requested: 'amber', confirmed: 'green', completed: 'slate', cancelled: 'rose', declined: 'rose', noShow: 'rose' } as const)[s];

export function serviceName(db: DB, id: string) {
  return db.settings.services.find((s) => s.id === id)?.name;
}

/** A video visit can be joined from 10 minutes before until the end. Demo: also allowed any time today. */
export function canJoin(a: Appointment) {
  if (a.mode !== 'video' || a.status !== 'confirmed') return false;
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
          {a.mode === 'video' && <Badge tone="brand"><Video size={11} />{t('video')}</Badge>}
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
        {!compact && a.status === 'requested' && <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-300">{t('pendingEstimate')}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function JoinButton({ a }: { a: Appointment }) {
  const { t } = useT();
  if (a.mode !== 'video' || a.status !== 'confirmed' || new Date(a.start).getTime() + a.duration * 60000 < Date.now()) return null;
  const ok = canJoin(a);
  return (
    <Link to={`/video/${a.id}`} title={ok ? undefined : t('joinSoon')}>
      <Button size="sm" variant={ok ? 'primary' : 'soft'} icon={<Video size={14} />}>{t('joinCall')}</Button>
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
