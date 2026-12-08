import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ChevronLeft, ChevronRight, Video, CheckCircle2, XCircle, UserX, Check, Plus, Wallet, Pencil, Clock, CreditCard } from 'lucide-react';
import { useDB } from '../../data/store';
import { bookForPatient, canConfirm, consultFee, inVideoHours, isOnline, setAppointmentStatus, setVideoHours } from '../../data/api';
import { DURATIONS, EstimateModal } from '../../components/EstimateModal';
import { useSession, useT } from '../../lib/session';
import { Avatar, Badge, Button, Card, Field, Input, Modal, PageHeader, Select, Tabs, Textarea, cx, toast } from '../../components/ui';
import { MonthCalendar } from '../patient/Appointments';
import { apptTone, FollowUpButton, JoinButton, ModeIcon, RequestFiles, serviceName } from '../../components/appointments';
import { addDays, fmtDate, fmtDayNum, fmtMoney, fmtNum, fmtTime, fmtWeekday, sameDay, startOfDay, toDigits } from '../../lib/format';
import { apptStatusLabel, modeLabel } from '../../lib/i18n';
import type { Appointment, ApptMode, ServiceId, VideoHours } from '../../data/types';
import { BOOKABLE_SERVICES, CONSULT_MODES, on } from '../../lib/features';

const H0 = 9, H1 = 20, ROW = 56; // px per hour

export function ClinicCalendar() {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const [mode, setMode] = useState<'day' | 'week' | 'month'>('week');
  const [dentist, setDentist] = useState(user!.role === 'dentist' ? user!.id : 'all');
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()));
  const [open, setOpen] = useState<Appointment | null>(null);
  const [creating, setCreating] = useState(false);
  const appts = db.appointments.filter((a) => (dentist === 'all' || a.dentistId === dentist) && !['cancelled', 'declined', 'expired'].includes(a.status));
  const [hoursFor, setHoursFor] = useState<string | null>(null);
  const canSetHours = user!.role === 'dentist' || user!.role === 'admin';
  // Week starts Saturday (Iranian week)
  const weekStart = addDays(anchor, -((anchor.getDay() + 1) % 7));
  const days = mode === 'day' ? [anchor] : Array.from({ length: 6 }, (_, i) => addDays(weekStart, i)); // Sat–Thu
  const Prev = lang === 'fa' ? ChevronRight : ChevronLeft, Next = lang === 'fa' ? ChevronLeft : ChevronRight;
  const step = mode === 'day' ? 1 : 7;
  const dentistUsers = db.users.filter((u) => u.role === 'dentist');

  return (
    <div>
      <PageHeader title={t('calendarTitle')} icon={<CalendarDays size={22} />} action={<div className="flex flex-wrap gap-2">
        {canSetHours && <Button variant="secondary" icon={<Video size={16} />} onClick={() => setHoursFor(user!.role === 'dentist' ? user!.id : (dentist !== 'all' ? dentist : db.dentists[0].id))}>{t('videoHoursTitle')}</Button>}
        <Button icon={<Plus size={16} />} onClick={() => setCreating(true)}>{t('newAppointment')}</Button>
      </div>} />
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
                          a.status === 'awaitingPayment' ? 'bg-sky-50 ring-sky-300 text-sky-900 border-dashed dark:bg-sky-900/30 dark:text-sky-100'
                          : a.status === 'requested' ? 'bg-amber-50 ring-amber-300 text-amber-900 border-dashed dark:bg-amber-900/30 dark:text-amber-100'
                            : a.status === 'completed' ? 'bg-ink-100 ring-ink-200 text-ink-600 dark:bg-ink-800 dark:ring-ink-700 dark:text-ink-300'
                              : a.status === 'noShow' ? 'bg-rose-50 ring-rose-200 text-rose-800 line-through'
                                : 'bg-brand-50 ring-brand-200 text-brand-900 dark:bg-brand-900/40 dark:ring-brand-800 dark:text-brand-100')}>
                        <span className="font-semibold flex items-center gap-1 truncate" title={L(serviceName(db, a.service))}>{isOnline(a.mode) && <ModeIcon mode={a.mode} size={10} />}{fmtTime(a.start, lang)} · {L(p?.name)}</span>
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
      {hoursFor && <VideoHoursModal dentistId={hoursFor} onClose={() => setHoursFor(null)} />}
      {creating && <NewApptModal onClose={() => setCreating(false)} defaultDentist={dentist === 'all' ? undefined : dentist} />}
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
  const [estimating, setEstimating] = useState(false);
  if (estimating) return <EstimateModal a={a} onClose={() => setEstimating(false)} onDone={onClose} />;
  const future = new Date(a.start).getTime() > Date.now();
  return (
    <Modal open onClose={onClose} title={L(serviceName(db, a.service))}
      footer={<div className="flex flex-wrap gap-2 justify-end">
        {a.status === 'requested' && (canConfirm(db, a, user!.id)
          ? <><Button icon={<Check size={16} />} onClick={() => setEstimating(true)}>{isOnline(a.mode) && a.dentistId !== user!.id ? t('confirmForDentist') : t('approveWithEstimate')}</Button><Button variant="secondary" onClick={() => act('declined')}>{t('decline')}</Button></>
          : <Badge tone="amber"><Clock size={11} />{t('waitingDentist', { name: L(d.name) })}</Badge>)}
        {a.status === 'confirmed' && <Button variant="secondary" icon={<Pencil size={16} />} onClick={() => setEstimating(true)}>{t('editEstimate')}</Button>}
        {a.status === 'confirmed' && !future && <><Button icon={<CheckCircle2 size={16} />} onClick={() => act('completed')}>{t('appt_completed')}</Button><Button variant="secondary" icon={<UserX size={16} />} onClick={() => act('noShow')}>{t('appt_noShow')}</Button></>}
        {['requested', 'awaitingPayment', 'confirmed'].includes(a.status) && <Button variant="danger" icon={<XCircle size={16} />} onClick={() => act('cancelled')}>{t('cancelAppt')}</Button>}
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
          <div><dt className="text-ink-500 text-xs">{t('visitType')}</dt><dd className="font-medium">{modeLabel(a.mode, lang)}</dd></div>
        </dl>
        {a.estimate && (
          <p className="text-sm rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-200 p-3 flex items-center gap-2">
            <Wallet size={16} />{t('estimate')}: <b>{fmtMoney(a.estimate.price, lang)}</b> · {fmtNum(a.estimate.duration, lang)} {t('minutes')}{a.estimate.note && ` — ${a.estimate.note}`}
          </p>
        )}
        {a.payment && (
          <p className="text-sm rounded-2xl bg-sky-50 dark:bg-sky-900/20 text-sky-800 dark:text-sky-200 p-3 flex items-center gap-2">
            <CreditCard size={16} />{a.payment.paidAt ? t('paidRef', { ref: toDigits(a.payment.ref ?? '', lang) }) : t('payBy', { when: `${fmtDate(a.payment.dueBy, lang)} ${fmtTime(a.payment.dueBy, lang)}` })}
          </p>
        )}
        {a.bookedVia === 'phone' && <Badge tone="blue">{t('bookedByPhone')}</Badge>}
        {a.reason && <p className="text-sm bg-ink-50 dark:bg-ink-800 rounded-2xl p-3">{a.reason}</p>}
        {!!a.painLevel && <Badge tone={a.painLevel >= 7 ? 'rose' : 'amber'}>{t('painLevel')}: {toDigits(a.painLevel, lang)}/{toDigits(10, lang)}</Badge>}
        <RequestFiles a={a} />
        <div className="flex flex-wrap gap-2"><JoinButton a={a} /><FollowUpButton a={a} staff /></div>
      </div>
    </Modal>
  );
}

/** Staff book on a patient's behalf (phone, front desk). The booking is confirmed with its estimate. */
function NewApptModal({ onClose, defaultDentist }: { onClose: () => void; defaultDentist?: string }) {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const patients = db.users.filter((u) => u.role === 'patient' && u.active);
  const [pid, setPid] = useState(patients[0]?.id ?? '');
  const team = db.patients.find((p) => p.id === pid)?.careTeam ?? [];
  const [dentistId, setDentistId] = useState(defaultDentist ?? (user!.role === 'dentist' ? user!.id : db.dentists[0].id));
  const dentist = db.dentists.find((d) => d.id === dentistId)!;
  // With in-person booking off, the front desk books the same online consultations patients can request.
  const offered = (d: typeof dentist) => db.settings.services.filter((s) => d.services.includes(s.id) && (on('inPersonBooking') || BOOKABLE_SERVICES.includes(s.id)));
  const modes: ApptMode[] = [...(on('inPersonBooking') ? ['inPerson' as const] : []), ...CONSULT_MODES];
  const [service, setService] = useState<ServiceId>(offered(dentist)[0]?.id ?? dentist.services[0]);
  const svc = db.settings.services.find((s) => s.id === service)!;
  const [date, setDate] = useState(addDays(new Date(), 1).toISOString().slice(0, 10));
  const [time, setTime] = useState('10:00');
  const [mode, setMode] = useState<ApptMode>(modes[0]);
  const [price, setPrice] = useState(isOnline(modes[0]) ? consultFee(db, service, modes[0]) : svc.price);
  const [duration, setDuration] = useState(svc.duration);
  const [note, setNote] = useState('');
  const pickService = (id: ServiceId) => {
    const s = db.settings.services.find((x) => x.id === id)!;
    const m = s.video || !on('inPersonBooking') ? mode : 'inPerson';
    setService(id); setMode(m); setPrice(isOnline(m) ? consultFee(db, id, m) : s.price); setDuration(s.duration);
  };
  const pickMode = (m: ApptMode) => { setMode(m); setPrice(consultFee(db, service, m)); };
  const outside = isOnline(mode) && !inVideoHours(dentist.videoHours, new Date(`${date}T${time}`), duration);
  const save = () => {
    bookForPatient({ patientId: pid, dentistId, service, start: new Date(`${date}T${time}`).toISOString(), mode, estimate: { price, duration, note: note.trim() || undefined }, byUserId: user!.id });
    toast(isOnline(mode) ? t('waitingDentist', { name: L(db.users.find((u) => u.id === dentistId)?.name) }) : t('appt_confirmed')); onClose();
  };
  return (
    <Modal open onClose={onClose} wide title={t('newAppointment')} footer={<Button disabled={!pid || price <= 0 || outside} icon={<Check size={16} />} onClick={save}>{t('confirm')}</Button>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label={t('patient')}><Select value={pid} onChange={(e) => setPid(e.target.value)}>{patients.map((p) => <option key={p.id} value={p.id}>{L(p.name)}</option>)}</Select></Field>
        <Field label={t('dentist')}>
          <Select value={dentistId} onChange={(e) => { const d = db.dentists.find((x) => x.id === e.target.value)!; setDentistId(d.id); if (!offered(d).some((s) => s.id === service)) pickService(offered(d)[0]?.id ?? d.services[0]); }}>
            {db.dentists.map((d) => <option key={d.id} value={d.id}>{L(db.users.find((u) => u.id === d.id)?.name)}{team.includes(d.id) ? ` · ${t('careTeam')}` : ''}</option>)}
          </Select>
        </Field>
        <Field label={t('stepReason')}>
          <Select value={service} onChange={(e) => pickService(e.target.value as ServiceId)}>
            {offered(dentist).map((s) => <option key={s.id} value={s.id}>{L(s.name)}</option>)}
          </Select>
        </Field>
        <Field label={t('visitType')}>
          <Select value={mode} onChange={(e) => pickMode(e.target.value as ApptMode)} data-testid="new-appt-mode">
            {modes.map((m) => <option key={m} value={m} disabled={isOnline(m) && !svc.video}>{modeLabel(m, lang)}{isOnline(m) && !svc.video ? ` — ${t('videoConsultOnly').split(/[;؛]/)[0]}` : ''}</option>)}
          </Select>
        </Field>
        <Field label={t('date')} hint={fmtDate(date, lang, 'long')}><Input type="date" dir="ltr" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label={t('time')}><Input type="time" dir="ltr" step={900} value={time} onChange={(e) => setTime(e.target.value)} /></Field>
        <Field label={t('estPrice')} hint={fmtMoney(price, lang)}><Input type="number" dir="ltr" min={0} step={100000} value={price || ''} onChange={(e) => setPrice(Number(e.target.value))} /></Field>
        <Field label={t('estDuration')}><Select value={duration} onChange={(e) => setDuration(Number(e.target.value))}>{DURATIONS.map((m) => <option key={m} value={m}>{fmtNum(m, lang)} {t('minutes')}</option>)}</Select></Field>
        {isOnline(mode) && (
          <p className={cx('sm:col-span-2 text-xs rounded-xl px-3 py-2', outside ? 'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-200' : 'bg-brand-50 text-brand-800 dark:bg-brand-900/30 dark:text-brand-200')}>
            {outside ? t('outsideVideoHours') : t('phoneVideoNote')}
          </p>
        )}
        <div className="sm:col-span-2"><Field label={<>{t('estNote')} <span className="text-ink-400">({t('optional')})</span></>}><Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></Field></div>
      </div>
    </Modal>
  );
}

const WEEK = [6, 0, 1, 2, 3, 4, 5]; // Saturday first, as in Iran

/** A dentist opens the hours they take online consultations. Patients see video times only inside them. */
function VideoHoursModal({ dentistId: initial, onClose }: { dentistId: string; onClose: () => void }) {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const isAdmin = user!.role === 'admin';
  const [dentistId, setDentistId] = useState(initial);
  const current = db.dentists.find((d) => d.id === dentistId)?.videoHours ?? [];
  const [hours, setHours] = useState<VideoHours[]>(current);
  // 7 January 2024 was a Sunday (getDay 0), so 7 + day gives a date with that weekday.
  const dayName = (day: number) => new Date(2024, 0, 7 + day).toLocaleDateString(lang === 'fa' ? 'fa-IR' : 'en-GB', { weekday: 'long' });
  const get = (day: number) => hours.find((h) => h.day === day);
  const set = (day: number, patch: Partial<VideoHours> | null) => setHours((hs) => {
    const rest = hs.filter((h) => h.day !== day);
    if (patch === null) return rest;
    const cur = hs.find((h) => h.day === day) ?? { day, from: '17:00', to: '19:00' };
    return [...rest, { ...cur, ...patch }].sort((a, b) => WEEK.indexOf(a.day) - WEEK.indexOf(b.day));
  });
  const valid = hours.every((h) => h.from < h.to);
  return (
    <Modal open onClose={onClose} title={t('videoHoursTitle')}
      footer={<Button disabled={!valid} icon={<Check size={16} />} onClick={() => { setVideoHours(dentistId, hours, user!.id); toast(t('saved')); onClose(); }}>{t('save')}</Button>}>
      <p className="text-sm text-ink-500 mb-4">{t('videoHoursHint')}</p>
      {isAdmin && (
        <Field label={t('dentist')}>
          <Select value={dentistId} onChange={(e) => { setDentistId(e.target.value); setHours(db.dentists.find((d) => d.id === e.target.value)?.videoHours ?? []); }}>
            {db.dentists.map((d) => <option key={d.id} value={d.id}>{L(db.users.find((u) => u.id === d.id)?.name)}</option>)}
          </Select>
        </Field>
      )}
      <div className="mt-3 divide-y divide-ink-100 dark:divide-ink-800">
        {WEEK.map((day) => {
          const h = get(day);
          return (
            <div key={day} className="flex items-center gap-3 py-2.5" data-testid={`vh-${day}`}>
              <label className="flex items-center gap-2 w-32 cursor-pointer text-sm">
                <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={!!h} onChange={(e) => set(day, e.target.checked ? {} : null)} />
                {dayName(day)}
              </label>
              {h ? (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-ink-500">{t('vhFrom')}</span>
                  <Input type="time" dir="ltr" step={1800} value={h.from} onChange={(e) => set(day, { from: e.target.value })} className="w-28" />
                  <span className="text-ink-500">{t('vhTo')}</span>
                  <Input type="time" dir="ltr" step={1800} value={h.to} onChange={(e) => set(day, { to: e.target.value })} className="w-28" />
                </div>
              ) : <span className="text-xs text-ink-400">—</span>}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
