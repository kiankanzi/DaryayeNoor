import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, ChevronLeft, ChevronRight, Star, XCircle, RefreshCw, CalendarPlus } from 'lucide-react';
import { useDB } from '../../data/store';
import { freeSlots, rateAppointment, requestReschedule, setAppointmentStatus } from '../../data/api';
import { usePatientId, useSession, useT } from '../../lib/session';
import { Badge, Button, Card, Empty, Modal, PageHeader, Stars, Tabs, Textarea, cx, toast } from '../../components/ui';
import { ApptRow, FollowUpButton, IcsButton, JoinButton, PayButton, apptTone, serviceName } from '../../components/appointments';
import { addDays, fmtDate, fmtDayNum, fmtMonthYear, fmtNum, fmtTime, fmtWeekday, monthGrid, sameDay, shiftMonth, startOfDay, weekdayHeaders } from '../../lib/format';
import type { Appointment } from '../../data/types';
import { apptStatusLabel } from '../../lib/i18n';

export function Appointments() {
  const pid = usePatientId();
  const { t, lang } = useT();
  const db = useDB((d) => d);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [rate, setRate] = useState<Appointment | null>(null);
  const [resched, setResched] = useState<Appointment | null>(null);
  const mine = db.appointments.filter((a) => a.patientId === pid);
  const now = Date.now();
  const upcoming = mine.filter((a) => new Date(a.start).getTime() + a.duration * 60000 > now && ['requested', 'awaitingPayment', 'confirmed'].includes(a.status)).sort((a, b) => a.start.localeCompare(b.start));
  const past = mine.filter((a) => !upcoming.includes(a)).sort((a, b) => b.start.localeCompare(a.start));
  const list = tab === 'upcoming' ? upcoming : past;
  const windowMs = db.settings.cancelWindowHours * 3600_000;

  return (
    <div>
      <PageHeader title={t('nav_appointments')} icon={<CalendarClock size={22} />}
        action={<Link to="/book"><Button icon={<CalendarPlus size={16} />}>{t('nav_book')}</Button></Link>} />
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <Tabs value={tab} onChange={setTab} items={[{ value: 'upcoming', label: t('upcoming'), count: upcoming.length }, { value: 'past', label: t('past') }]} />
        <Tabs value={view} onChange={setView} items={[{ value: 'list', label: t('listView') }, { value: 'calendar', label: t('calendarView') }]} />
      </div>

      {view === 'calendar' ? <MonthCalendar appts={mine} /> : (
        <Card className="divide-y divide-ink-100 dark:divide-ink-800">
          {list.length === 0 && <Empty text={tab === 'upcoming' ? t('noUpcoming') : undefined} />}
          {list.map((a) => {
            const lateForChange = new Date(a.start).getTime() - now < windowMs;
            return (
              <div key={a.id}>
                <ApptRow a={a} actions={
                  tab === 'upcoming' ? (
                    <>
                      <PayButton a={a} />
                      <JoinButton a={a} />
                      {a.status !== 'awaitingPayment' && <IcsButton a={a} />}
                      <Button size="sm" variant="ghost" disabled={lateForChange || a.status === 'awaitingPayment'} icon={<RefreshCw size={14} />} onClick={() => setResched(a)}>{t('reschedule')}</Button>
                      <Button size="sm" variant="ghost" disabled={lateForChange} className="text-rose-600" icon={<XCircle size={14} />}
                        onClick={() => { if (confirm(t('cancelConfirm'))) { setAppointmentStatus(a.id, 'cancelled', pid); toast(t('appt_cancelled')); } }}>{t('cancelAppt')}</Button>
                    </>
                  ) : a.status === 'completed' ? (
                    <>
                      <FollowUpButton a={a} />
                      {a.rating ? <Stars value={a.rating.stars} size={16} /> : <Button size="sm" variant="soft" icon={<Star size={14} />} onClick={() => setRate(a)}>{t('rateVisit')}</Button>}
                    </>
                  ) : null
                } />
                {a.notes && <p className="px-4 pb-4 -mt-2 text-xs text-ink-500 ps-[5.5rem]">{lang === 'fa' ? a.notes.fa : a.notes.en}</p>}
              </div>
            );
          })}
        </Card>
      )}
      {tab === 'upcoming' && <p className="text-xs text-ink-500 mt-3">{t('cancelWindow', { h: fmtNum(db.settings.cancelWindowHours, lang) })}</p>}

      <RateModal appt={rate} onClose={() => setRate(null)} />
      <RescheduleModal appt={resched} onClose={() => setResched(null)} />
    </div>
  );
}

function RateModal({ appt, onClose }: { appt: Appointment | null; onClose: () => void }) {
  const { t } = useT();
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  return (
    <Modal open={!!appt} onClose={onClose} title={t('rateVisit')}
      footer={<Button disabled={!stars} onClick={() => { rateAppointment(appt!.id, stars, comment || undefined); toast(t('thanksRating')); setStars(0); setComment(''); onClose(); }}>{t('send')}</Button>}>
      <div className="text-center py-2"><Stars value={stars} onChange={setStars} size={36} /></div>
      <Textarea placeholder={t('yourComment')} value={comment} onChange={(e) => setComment(e.target.value)} className="mt-4" />
    </Modal>
  );
}

function RescheduleModal({ appt, onClose }: { appt: Appointment | null; onClose: () => void }) {
  const { t, lang } = useT();
  const { user } = useSession();
  const db = useDB((d) => d);
  const [day, setDay] = useState(() => addDays(startOfDay(new Date()), 1));
  const [slot, setSlot] = useState<Date | null>(null);
  if (!appt) return null;
  const days = Array.from({ length: 14 }, (_, i) => addDays(startOfDay(new Date()), i + 1));
  const slots = freeSlots(db, appt.dentistId, day, appt.mode);
  return (
    <Modal open onClose={onClose} title={t('reschedule')} wide
      footer={<Button disabled={!slot} onClick={() => { requestReschedule(appt.id, slot!.toISOString(), user!.id); toast(t('bookingSent')); onClose(); }}>{t('confirm')}</Button>}>
      <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-none">
        {days.map((d) => (
          <button key={d.toISOString()} onClick={() => { setDay(d); setSlot(null); }} className={cx('shrink-0 w-14 py-2 rounded-2xl text-center ring-1', sameDay(d, day) ? 'bg-brand-600 text-white ring-brand-600' : 'ring-ink-200 dark:ring-ink-700')}>
            <span className="block text-[10px]">{fmtWeekday(d, lang)}</span><span className="block font-bold">{fmtDayNum(d, lang)}</span>
          </button>
        ))}
      </div>
      {slots.length === 0 ? <p className="text-sm text-ink-500 py-4">{t('noSlots')}</p> : (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 mt-2">
          {slots.map((s) => (
            <button key={s.getTime()} onClick={() => setSlot(s)} className={cx('h-10 rounded-xl text-sm ring-1', slot?.getTime() === s.getTime() ? 'bg-brand-600 text-white ring-brand-600' : 'ring-ink-200 dark:ring-ink-700')}>{fmtTime(s.toISOString(), lang)}</button>
          ))}
        </div>
      )}
    </Modal>
  );
}

export function MonthCalendar({ appts, showPatient }: { appts: Appointment[]; showPatient?: boolean }) {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const [anchor, setAnchor] = useState(() => new Date());
  const [sel, setSel] = useState<Date>(() => startOfDay(new Date()));
  const cells = monthGrid(anchor, lang);
  const Prev = lang === 'fa' ? ChevronRight : ChevronLeft, Next = lang === 'fa' ? ChevronLeft : ChevronRight;
  const onDay = (d: Date) => appts.filter((a) => sameDay(new Date(a.start), d));
  const selAppts = onDay(sel).sort((a, b) => a.start.localeCompare(b.start));
  return (
    <div className="grid lg:grid-cols-[1.4fr_1fr] gap-5">
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <Button variant="ghost" size="sm" onClick={() => setAnchor(shiftMonth(anchor, -1, lang))}><Prev size={18} /></Button>
          <span className="font-semibold">{fmtMonthYear(anchor, lang)}</span>
          <Button variant="ghost" size="sm" onClick={() => setAnchor(shiftMonth(anchor, 1, lang))}><Next size={18} /></Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-ink-400 mb-1">{weekdayHeaders(lang).map((w) => <span key={w}>{w}</span>)}</div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (!d) return <span key={i} />;
            const list = onDay(d);
            const isSel = sameDay(d, sel), isToday = sameDay(d, new Date());
            return (
              <button key={i} onClick={() => setSel(d)} className={cx('aspect-square rounded-2xl flex flex-col items-center justify-center gap-1 text-sm transition',
                isSel ? 'bg-brand-600 text-white shadow-glow' : isToday ? 'ring-1 ring-brand-400 text-brand-700' : 'hover:bg-ink-100 dark:hover:bg-ink-800', d.getDay() === 5 && !isSel && 'text-rose-400')}>
                {fmtDayNum(d, lang)}
                <span className="flex gap-0.5 h-1.5">{list.slice(0, 3).map((a) => <span key={a.id} className={cx('h-1.5 w-1.5 rounded-full', isSel ? 'bg-white' : a.status === 'requested' ? 'bg-amber-400' : a.status === 'confirmed' ? 'bg-brand-500' : 'bg-ink-300')} />)}</span>
              </button>
            );
          })}
        </div>
      </Card>
      <Card className="p-5">
        <p className="font-semibold mb-3">{fmtDate(sel.toISOString(), lang, 'long')}</p>
        {selAppts.length === 0 && <Empty />}
        <div className="space-y-2">
          {selAppts.map((a) => {
            const who = db.users.find((u) => u.id === (showPatient ? a.patientId : a.dentistId));
            return (
              <div key={a.id} className="flex items-center gap-3 p-3 rounded-2xl bg-ink-50 dark:bg-ink-800/60">
                <span className="text-sm font-bold tabular-nums text-brand-700 dark:text-brand-300 w-12">{fmtTime(a.start, lang)}</span>
                <span className="flex-1 min-w-0"><span className="block text-sm font-medium truncate">{L(serviceName(db, a.service))}</span><span className="block text-xs text-ink-500 truncate">{L(who?.name)}</span></span>
                <Badge tone={apptTone(a.status)}>{apptStatusLabel(a.status, lang)}</Badge>
              </div>
            );
          })}
        </div>
        <p className="sr-only">{t('calendarView')}</p>
      </Card>
    </div>
  );
}
