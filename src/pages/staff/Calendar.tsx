import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ChevronLeft, ChevronRight, Video, CheckCircle2, XCircle, UserX, Check } from 'lucide-react';
import { useDB } from '../../data/store';
import { setAppointmentStatus } from '../../data/api';
import { useSession, useT } from '../../lib/session';
import { Avatar, Badge, Button, Card, Modal, PageHeader, Select, Tabs, cx, toast } from '../../components/ui';
import { MonthCalendar } from '../patient/Appointments';
import { apptTone, JoinButton, serviceName } from '../../components/appointments';
import { addDays, fmtDate, fmtDayNum, fmtTime, fmtWeekday, sameDay, startOfDay, toDigits } from '../../lib/format';
import { apptStatusLabel } from '../../lib/i18n';
import type { Appointment } from '../../data/types';

const H0 = 9, H1 = 20, ROW = 56; // px per hour

export function ClinicCalendar() {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const [mode, setMode] = useState<'day' | 'week' | 'month'>('week');
  const [dentist, setDentist] = useState(user!.role === 'dentist' ? user!.id : 'all');
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()));
  const [open, setOpen] = useState<Appointment | null>(null);
  const appts = db.appointments.filter((a) => (dentist === 'all' || a.dentistId === dentist) && !['cancelled', 'declined'].includes(a.status));
  // Week starts Saturday (Iranian week)
  const weekStart = addDays(anchor, -((anchor.getDay() + 1) % 7));
  const days = mode === 'day' ? [anchor] : Array.from({ length: 6 }, (_, i) => addDays(weekStart, i)); // Sat–Thu
  const Prev = lang === 'fa' ? ChevronRight : ChevronLeft, Next = lang === 'fa' ? ChevronLeft : ChevronRight;
  const step = mode === 'day' ? 1 : 7;
  const dentistUsers = db.users.filter((u) => u.role === 'dentist');

  return (
    <div>
      <PageHeader title={t('calendarTitle')} icon={<CalendarDays size={22} />} />
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <Tabs value={mode} onChange={setMode} items={[{ value: 'day', label: t('day') }, { value: 'week', label: t('week') }, { value: 'month', label: t('calendarView') }]} />
        <Select value={dentist} onChange={(e) => setDentist(e.target.value)} className="!w-auto">
          <option value="all">{t('all')} — {t('dentist')}</option>
          {dentistUsers.map((d) => <option key={d.id} value={d.id}>{L(d.name)}</option>)}
        </Select>
        {mode !== 'month' && (
          <div className="flex items-center gap-1 ms-auto">
            <Button variant="ghost" size="sm" onClick={() => setAnchor(addDays(anchor, -step))}><Prev size={18} /></Button>
            <Button variant="secondary" size="sm" onClick={() => setAnchor(startOfDay(new Date()))}>{t('today')}</Button>
            <Button variant="ghost" size="sm" onClick={() => setAnchor(addDays(anchor, step))}><Next size={18} /></Button>
            <span className="text-sm font-medium ms-2">{fmtDate(days[0].toISOString(), lang, 'long')}{days.length > 1 && ` — ${fmtDate(days[days.length - 1].toISOString(), lang)}`}</span>
          </div>
        )}
      </div>

      {mode === 'month' ? <MonthCalendar appts={appts} showPatient /> : (
        <Card className="overflow-x-auto">
          <div className="min-w-[720px]" style={{ display: 'grid', gridTemplateColumns: `56px repeat(${days.length}, 1fr)` }}>
            <div />
            {days.map((d) => (
              <div key={d.toISOString()} className={cx('text-center py-3 border-b border-ink-100 dark:border-ink-800', sameDay(d, new Date()) && 'text-brand-600')}>
                <div className="text-xs text-ink-400">{fmtWeekday(d, lang, 'long')}</div>
                <div className={cx('text-lg font-bold mx-auto w-9 h-9 grid place-items-center rounded-2xl', sameDay(d, new Date()) && 'bg-brand-600 text-white')}>{fmtDayNum(d, lang)}</div>
              </div>
            ))}
            <div className="relative" style={{ height: (H1 - H0) * ROW }}>
              {Array.from({ length: H1 - H0 }, (_, i) => <div key={i} className="absolute end-2 text-[10px] text-ink-400 tabular-nums" style={{ top: i * ROW - 6 }}>{toDigits(`${H0 + i}:00`, lang)}</div>)}
            </div>
            {days.map((d) => {
              const hours = db.settings.hours.find((h) => h.day === d.getDay());
              const list = appts.filter((a) => sameDay(new Date(a.start), d));
              const closeH = hours ? Number(hours.close.split(':')[0]) : H0;
              return (
                <div key={d.toISOString()} className="relative border-s border-ink-100 dark:border-ink-800" style={{ height: (H1 - H0) * ROW }}>
                  {Array.from({ length: H1 - H0 }, (_, i) => <div key={i} className="absolute inset-x-0 border-t border-ink-100/70 dark:border-ink-800/70" style={{ top: i * ROW }} />)}
                  {closeH < H1 && <div className="absolute inset-x-0 bottom-0 bg-[repeating-linear-gradient(135deg,transparent,transparent_6px,rgba(124,58,237,.06)_6px,rgba(124,58,237,.06)_12px)]" style={{ top: (closeH - H0) * ROW }} />}
                  {sameDay(d, new Date()) && (() => { const n = new Date(); const y = (n.getHours() + n.getMinutes() / 60 - H0) * ROW; return y > 0 && y < (H1 - H0) * ROW ? <div className="absolute inset-x-0 h-0.5 bg-rose-500 z-10" style={{ top: y }}><span className="absolute -start-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-500" /></div> : null; })()}
                  {list.map((a) => {
                    const s = new Date(a.start);
                    const top = (s.getHours() + s.getMinutes() / 60 - H0) * ROW;
                    const p = db.users.find((u) => u.id === a.patientId);
                    const doc = db.users.find((u) => u.id === a.dentistId);
                    return (
                      <button key={a.id} onClick={() => setOpen(a)} style={{ top: top + 1, height: Math.max((a.duration / 60) * ROW - 3, 22), ['--h' as string]: doc?.avatarHue ?? 270 }}
                        className={cx('absolute inset-x-1 rounded-xl px-2 py-1 text-start text-[11px] leading-tight overflow-hidden ring-1 transition hover:z-20 hover:shadow-soft',
                          a.status === 'requested' ? 'bg-amber-50 ring-amber-300 text-amber-900 border-dashed dark:bg-amber-900/30 dark:text-amber-100'
                            : a.status === 'completed' ? 'bg-ink-100 ring-ink-200 text-ink-600 dark:bg-ink-800 dark:ring-ink-700 dark:text-ink-300'
                              : a.status === 'noShow' ? 'bg-rose-50 ring-rose-200 text-rose-800 line-through'
                                : 'bg-brand-50 ring-brand-200 text-brand-900 dark:bg-brand-900/40 dark:ring-brand-800 dark:text-brand-100')}>
                        <span className="font-semibold flex items-center gap-1 truncate" title={L(serviceName(db, a.service))}>{a.mode === 'video' && <Video size={10} />}{fmtTime(a.start, lang)} · {L(p?.name)}</span>
                        {a.duration >= 45 && <span className="block opacity-75 truncate">{L(serviceName(db, a.service))}{dentist === 'all' && ` · ${L(doc?.name).replace(/^دکتر |^Dr\. /, '')}`}</span>}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </Card>
      )}
      {open && <ApptModal a={db.appointments.find((x) => x.id === open.id)!} onClose={() => setOpen(null)} />}
    </div>
  );
}

function ApptModal({ a, onClose }: { a: Appointment; onClose: () => void }) {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const p = db.users.find((u) => u.id === a.patientId)!;
  const d = db.users.find((u) => u.id === a.dentistId)!;
  const act = (s: Appointment['status']) => { setAppointmentStatus(a.id, s, user!.id); toast(apptStatusLabel(s, lang)); onClose(); };
  const future = new Date(a.start).getTime() > Date.now();
  return (
    <Modal open onClose={onClose} title={L(serviceName(db, a.service))}
      footer={<div className="flex flex-wrap gap-2 justify-end">
        {a.status === 'requested' && <><Button icon={<Check size={16} />} onClick={() => act('confirmed')}>{t('approve')}</Button><Button variant="secondary" onClick={() => act('declined')}>{t('decline')}</Button></>}
        {a.status === 'confirmed' && !future && <><Button icon={<CheckCircle2 size={16} />} onClick={() => act('completed')}>{t('appt_completed')}</Button><Button variant="secondary" icon={<UserX size={16} />} onClick={() => act('noShow')}>{t('appt_noShow')}</Button></>}
        {['requested', 'confirmed'].includes(a.status) && <Button variant="danger" icon={<XCircle size={16} />} onClick={() => act('cancelled')}>{t('cancelAppt')}</Button>}
      </div>}>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Avatar name={p.name} hue={p.avatarHue} size={48} />
          <div className="flex-1"><Link to={`/admin/patients/${p.id}`} className="font-semibold hover:text-brand-600">{L(p.name)}</Link><p className="text-xs text-ink-500" dir="ltr">{toDigits(p.phone, lang)}</p></div>
          <Badge tone={apptTone(a.status)}>{apptStatusLabel(a.status, lang)}</Badge>
        </div>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-ink-500 text-xs">{t('date')}</dt><dd className="font-medium">{fmtDate(a.start, lang, 'long')}</dd></div>
          <div><dt className="text-ink-500 text-xs">{t('time')}</dt><dd className="font-medium">{fmtTime(a.start, lang)} · {toDigits(a.duration, lang)} {t('minutes')}</dd></div>
          <div><dt className="text-ink-500 text-xs">{t('dentist')}</dt><dd className="font-medium">{L(d.name)}</dd></div>
          <div><dt className="text-ink-500 text-xs">{t('visitType')}</dt><dd className="font-medium">{a.mode === 'video' ? t('video') : t('inPerson')}</dd></div>
        </dl>
        {a.reason && <p className="text-sm bg-ink-50 dark:bg-ink-800 rounded-2xl p-3">{a.reason}</p>}
        {!!a.painLevel && <Badge tone={a.painLevel >= 7 ? 'rose' : 'amber'}>{t('painLevel')}: {toDigits(a.painLevel, lang)}/{toDigits(10, lang)}</Badge>}
        <JoinButton a={a} />
      </div>
    </Modal>
  );
}
