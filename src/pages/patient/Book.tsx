import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, CalendarPlus, ChevronLeft, ChevronRight, Video, Building2, Sparkles, ImagePlus, CheckCircle2, Phone, MessageSquareText, ScanLine, X, AlertTriangle, Link2 } from 'lucide-react';
import { useDB } from '../../data/store';
import { consultFee, freeSlots, isOnline, requestAppointment, type Attachment } from '../../data/api';
import { usePatientId, useSession, useT } from '../../lib/session';
import { Avatar, Badge, Button, Card, Field, PageHeader, Textarea, cx, toast } from '../../components/ui';
import { addDays, fmtDate, fmtDayNum, fmtMoney, fmtNum, fmtTime, fmtWeekday, startOfDay } from '../../lib/format';
import { modeLabel } from '../../lib/i18n';
import { readImage } from '../../lib/image';
import type { ApptMode, ServiceId } from '../../data/types';
import { BOOKABLE_SERVICES, CONSULT_MODES, URGENT_SERVICES, on } from '../../lib/features';
import { XrayLinkFields } from '../../components/XrayLink';

export const MODE_ICON: Record<ApptMode, typeof Video> = { inPerson: Building2, video: Video, phone: Phone, chat: MessageSquareText };
// In person only when in-person booking is switched on; online kinds come from the feature switches.
const MODES: ApptMode[] = [...(on('inPersonBooking') ? ['inPerson' as const] : []), ...CONSULT_MODES];

const SVC_ICON: Partial<Record<ServiceId, string>> = {
  checkup: '🩺', emergency: '⚡', implant: '🔩', ortho: '😁', cosmetic: '✨', laminate: '💎', bleaching: '🤍', rootCanal: '🦷',
  surgery: '🏥', gum: '🌸', pediatric: '🧸', filling: '🔧', crown: '👑', prosthesis: '🦴', scaling: '🪥',
};

export function Book() {
  const pid = usePatientId();
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const [step, setStep] = useState(0);
  const [service, setService] = useState<ServiceId | null>(null);
  const [params] = useSearchParams();
  const wanted = params.get('dentist'); // from "book with this dentist" after a referral
  const [dentistId, setDentistId] = useState<string>(wanted ?? 'any');
  const [day, setDay] = useState<Date>(() => startOfDay(new Date()));
  const [slot, setSlot] = useState<{ at: Date; dentistId: string } | null>(null);
  const [mode, setMode] = useState<ApptMode>(MODES[0]);
  const [reason, setReason] = useState('');
  const [pain, setPain] = useState(0);
  const [files, setFiles] = useState<Attachment[]>([]);
  const online = isOnline(mode);
  const hasXray = files.some((f) => f.xray || f.url);
  const addFiles = async (list: FileList | null, xray: boolean) => {
    for (const f of Array.from(list ?? [])) {
      try { const dataUrl = await readImage(f); setFiles((x) => [...x, { name: f.name, dataUrl, mime: 'image/jpeg', xray }]); }
      catch { toast(t('tooLarge'), 'warn'); }
    }
  };
  const [done, setDone] = useState(false);

  const team = db.patients.find((p) => p.id === pid)?.careTeam ?? [];
  const dentists = db.dentists.filter((d) => !service || d.services.includes(service))
    .sort((a, b) => Number(team.includes(b.id)) - Number(team.includes(a.id)));
  const days = useMemo(() => Array.from({ length: 21 }, (_, i) => addDays(startOfDay(new Date()), i)), []);
  const svc = db.settings.services.find((s) => s.id === service);

  const slotsFor = (d: Date) => {
    const ids = dentistId === 'any' ? dentists.map((x) => x.id) : [dentistId];
    const map = new Map<number, string>();
    for (const id of ids) for (const s of freeSlots(db, id, d, mode)) if (!map.has(s.getTime())) map.set(s.getTime(), id);
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]).map(([ts, id]) => ({ at: new Date(ts), dentistId: id }));
  };
  const slots = slotsFor(day);
  const open = (d: Date) => online
    ? (dentistId === 'any' ? dentists : dentists.filter((x) => x.id === dentistId)).some((x) => x.videoHours.some((h) => h.day === d.getDay()))
    : db.settings.hours.some((h) => h.day === d.getDay());

  const steps = [t('stepReason'), t('stepDentist'), t('stepTime'), t('stepDetails'), t('stepConfirm')];
  const canNext = [!!service, true, !!slot, true, true][step];
  const Prev = lang === 'fa' ? ChevronRight : ChevronLeft, Next = lang === 'fa' ? ChevronLeft : ChevronRight;

  if (done) {
    return (
      <Card className="max-w-xl mx-auto p-8 text-center animate-fade-up">
        <div className="mx-auto grid place-items-center h-16 w-16 rounded-3xl bg-emerald-50 text-emerald-600"><CheckCircle2 size={34} /></div>
        <h2 className="text-xl font-bold mt-4">{t('bookingSent')}</h2>
        <p className="text-ink-500 mt-2 text-sm">{online ? t('videoSentSub') : t('bookingSentSub')}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Link to="/appointments"><Button>{t('nav_appointments')}</Button></Link>
          <Button variant="secondary" onClick={() => { setDone(false); setStep(0); setSlot(null); setService(null); setReason(''); setPain(0); setFiles([]); }}>{t('nav_book')}</Button>
        </div>
      </Card>
    );
  }

  return (
    <div>
      <PageHeader title={t('bookTitle')} icon={<CalendarPlus size={22} />} />
      {/* Stepper */}
      <ol className="flex items-center gap-2 mb-6 overflow-x-auto scrollbar-none">
        {steps.map((s, i) => (
          <li key={s} className="flex items-center gap-2 shrink-0">
            <button disabled={i > step} onClick={() => setStep(i)} className={cx('flex items-center gap-2 h-9 ps-1.5 pe-3 rounded-full text-sm transition',
              i === step ? 'bg-brand-600 text-white shadow-glow' : i < step ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200' : 'bg-ink-100 dark:bg-ink-800 text-ink-400')}>
              <span className={cx('grid place-items-center h-6 w-6 rounded-full text-xs font-bold', i === step ? 'bg-white/20' : i < step ? 'bg-brand-600 text-white' : 'bg-white dark:bg-ink-700')}>
                {i < step ? <Check size={13} /> : fmtNum(i + 1, lang)}
              </span>{s}
            </button>
            {i < steps.length - 1 && <span className="w-6 h-px bg-ink-200 dark:bg-ink-700" />}
          </li>
        ))}
      </ol>

      <Card className="p-5 sm:p-6 animate-fade-up" key={step}>
        {step === 0 && (
          <div className={cx('grid gap-3', on('inPersonBooking') ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5' : 'sm:grid-cols-2')}>
            {!on('inPersonBooking') && db.settings.services.filter((s) => BOOKABLE_SERVICES.includes(s.id)).map((s) => {
              const urgent = URGENT_SERVICES.includes(s.id);
              return (
                <button key={s.id} data-testid={`svc-${s.id}`} onClick={() => {
                  setService(s.id); setSlot(null); setMode(MODES[0]);
                  setDentistId(wanted && db.dentists.find((d) => d.id === wanted)?.services.includes(s.id) ? wanted : 'any');
                }}
                  className={cx('p-5 rounded-3xl text-start ring-1 transition hover:-translate-y-0.5 flex gap-4',
                    service === s.id ? (urgent ? 'ring-2 ring-rose-500 bg-rose-50 dark:bg-rose-900/20' : 'ring-2 ring-brand-500 bg-brand-50 dark:bg-brand-900/30') : 'ring-ink-100 dark:ring-ink-800 hover:ring-brand-300')}>
                  <span className={cx('grid place-items-center h-14 w-14 shrink-0 rounded-2xl text-3xl', urgent ? 'bg-rose-100 dark:bg-rose-900/40' : 'bg-brand-100 dark:bg-brand-900/40')}>{SVC_ICON[s.id]}</span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{L(s.name)}</span>
                    <span className="block text-xs text-ink-500 mt-1 leading-relaxed">{t(urgent ? 'svcSub_emergency' : 'svcSub_consult')}</span>
                    <span className="flex flex-wrap items-center gap-2 mt-2.5">
                      <span className="inline-flex items-center gap-1 text-[11px] text-brand-600"><Video size={12} />{modeLabel('video', lang)}</span>
                      <span className="text-xs font-semibold text-brand-700 dark:text-brand-300">{t('feeLabel', { fee: fmtMoney(consultFee(db, s.id, 'video'), lang) })}</span>
                    </span>
                  </span>
                </button>
              );
            })}
            {svc && URGENT_SERVICES.includes(svc.id) && <p className="col-span-full flex gap-2 text-xs rounded-2xl bg-rose-50 dark:bg-rose-900/20 text-rose-800 dark:text-rose-200 p-3 leading-relaxed" data-testid="emergency-warn"><AlertTriangle size={15} className="shrink-0" />{t('emergencyWarn')}</p>}
            {svc && !on('inPersonBooking') && <div className="col-span-full"><p className="text-xs text-ink-500 leading-relaxed">{t('videoPayNote')}</p><XrayNotice /></div>}
            {on('inPersonBooking') && db.settings.services.map((s) => (
              <button key={s.id} onClick={() => {
                setService(s.id); setSlot(null);
                // Video-capable consultations ask in person or online first; everything else goes straight on.
                if (!s.video) { setMode('inPerson'); setStep(1); }
                setDentistId(wanted && db.dentists.find((d) => d.id === wanted)?.services.includes(s.id) ? wanted : 'any');
              }}
                className={cx('p-4 rounded-3xl text-start ring-1 transition hover:-translate-y-0.5',
                  service === s.id ? 'ring-2 ring-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'ring-ink-100 dark:ring-ink-800 hover:ring-brand-300')}>
                <span className="text-2xl">{SVC_ICON[s.id]}</span>
                <span className="block font-medium text-sm mt-2">{L(s.name)}</span>
                {s.video && <span className="inline-flex items-center gap-1 text-[11px] text-brand-600 mt-1"><Video size={11} />{t('videoAvailable')}</span>}
              </button>
            ))}
            {on('inPersonBooking') && svc?.video && MODES.length > 1 && (
              <div className="col-span-full mt-2 rounded-3xl bg-ink-50 dark:bg-ink-800/60 p-4">
                <p className="text-sm font-medium mb-3">{t('visitTypeQ')}</p>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {MODES.map((m) => {
                    const Icon = MODE_ICON[m];
                    return (
                      <button key={m} onClick={() => { setMode(m); setSlot(null); }} aria-pressed={mode === m} data-testid={`mode-${m}`}
                        className={cx('p-4 rounded-2xl ring-1 text-start transition bg-white dark:bg-ink-900', mode === m ? 'ring-2 ring-brand-500' : 'ring-ink-200 dark:ring-ink-700')}>
                        <Icon size={20} className="text-brand-600" />
                        <span className="block font-medium text-sm mt-2">{modeLabel(m, lang)}</span>
                        <span className="block text-[11px] text-ink-500 mt-0.5 leading-snug">{t(`modeSub_${m}`)}</span>
                        {isOnline(m) && <span className="block text-xs font-semibold text-brand-700 dark:text-brand-300 mt-2">{t('feeLabel', { fee: fmtMoney(consultFee(db, svc.id, m), lang) })}</span>}
                      </button>
                    );
                  })}
                </div>
                {online && <p className="text-xs text-ink-500 mt-3 leading-relaxed">{t('videoPayNote')}</p>}
                {online && <XrayNotice />}
              </div>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <DentistOption selected={dentistId === 'any'} onClick={() => { setDentistId('any'); setSlot(null); setStep(2); }}
              icon={<span className="grid place-items-center h-12 w-12 rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-white"><Sparkles size={20} /></span>}
              title={t('anyDentist')} sub="" />
            {dentists.map((d) => {
              const u = db.users.find((x) => x.id === d.id)!;
              const off = online && !d.videoHours.length;
              return (
                <DentistOption key={d.id} selected={dentistId === d.id} disabled={off} onClick={() => { setDentistId(d.id); setSlot(null); setStep(2); }}
                  icon={<Avatar name={u.name} hue={u.avatarHue} size={48} />} title={L(u.name)} sub={off ? t('noVideoHours') : L(d.specialty)}
                  badge={team.includes(d.id) ? t('yourDentist') : undefined} />
              );
            })}
          </div>
        )}

        {step === 2 && (
          <div>
            <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-none -mx-1 px-1">
              {days.map((d) => {
                const isOpen = open(d);
                const sel = d.getTime() === day.getTime();
                return (
                  <button key={d.toISOString()} disabled={!isOpen} onClick={() => { setDay(d); setSlot(null); }}
                    className={cx('shrink-0 w-16 py-2.5 rounded-2xl text-center transition ring-1',
                      sel ? 'bg-brand-600 text-white ring-brand-600 shadow-glow' : isOpen ? 'ring-ink-100 dark:ring-ink-800 hover:ring-brand-300' : 'opacity-40 ring-transparent')}>
                    <span className="block text-[11px]">{fmtWeekday(d, lang)}</span>
                    <span className="block text-lg font-bold">{fmtDayNum(d, lang)}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-sm font-medium mt-3 mb-3">{fmtDate(day.toISOString(), lang, 'long')}</p>
            {!open(day) ? <p className="text-sm text-ink-500">{t('closedDay')}</p> : slots.length === 0 ? <p className="text-sm text-ink-500">{t('noSlots')}</p> : (
              <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-8 gap-2">
                {slots.map((s) => {
                  const sel = slot?.at.getTime() === s.at.getTime();
                  return (
                    <button key={s.at.getTime()} onClick={() => setSlot(s)}
                      className={cx('h-11 rounded-xl text-sm font-medium tabular-nums ring-1 transition', sel ? 'bg-brand-600 text-white ring-brand-600' : 'ring-ink-200 dark:ring-ink-700 hover:ring-brand-400 hover:text-brand-700')}>
                      {fmtTime(s.at.toISOString(), lang)}
                    </button>
                  );
                })}
              </div>
            )}
            {slot && dentistId === 'any' && (
              <p className="text-xs text-ink-500 mt-3">{t('dentist')}: <b>{L(db.users.find((u) => u.id === slot.dentistId)?.name)}</b></p>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              {!svc?.video && on('inPersonBooking') && <p className="text-xs text-ink-500 bg-ink-50 dark:bg-ink-800 rounded-xl p-3">{t('videoConsultOnly')}</p>}
              {online && <XrayNotice />}
              <Field label={<>{t('describe')} <span className="text-ink-400">({t('optional')})</span></>}>
                <Textarea value={reason} onChange={(e) => setReason(e.target.value)} />
              </Field>
            </div>
            <div className="space-y-4">
              <Field label={<>{t('painLevel')}: <b className="text-brand-700">{fmtNum(pain, lang)}/{fmtNum(10, lang)}</b></>}>
                <input type="range" min={0} max={10} value={pain} onChange={(e) => setPain(+e.target.value)} className="w-full accent-brand-600" />
                <div className="flex justify-between text-lg mt-1" dir="ltr"><span>😊</span><span>😐</span><span>😣</span><span>😫</span></div>
              </Field>
              <Field label={<span className="flex items-center gap-2">{t('attachXray')} {online ? <Badge tone="amber">{t('recommended')}</Badge> : <span className="text-ink-400">({t('optional')})</span>}</span>}>
                <div className="grid grid-cols-2 gap-2">
                  {([[true, 'addXray', ScanLine], [false, 'addPhoto', ImagePlus]] as const).map(([xray, label, Icon]) => (
                    <label key={label} className={cx('flex items-center gap-2 p-3 rounded-2xl ring-1 ring-dashed cursor-pointer text-sm transition',
                      xray && online && !hasXray ? 'ring-amber-400 bg-amber-50/60 dark:bg-amber-900/10' : 'ring-ink-300 dark:ring-ink-600 hover:bg-ink-50 dark:hover:bg-ink-800')}>
                      <Icon size={18} className="text-brand-500 shrink-0" />{t(label)}
                      <input type="file" accept="image/*" multiple className="hidden" data-testid={xray ? 'upload-xray' : 'upload-photo'}
                        onChange={(e) => { addFiles(e.target.files, xray); e.target.value = ''; }} />
                    </label>
                  ))}
                </div>
                <p className="text-[11px] text-ink-400 mt-1.5">{t('attachHint')}</p>
                {files.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {files.map((f, i) => f.url ? (
                      <div key={i} className="relative flex items-center gap-2 h-16 max-w-[15rem] rounded-xl ring-1 ring-ink-200 dark:ring-ink-700 px-3 text-xs" data-testid="attached-link">
                        <Link2 size={16} className="text-brand-500 shrink-0" />
                        <span className="min-w-0"><span className="block font-medium truncate">{f.source || t('xrayLink')}</span><span className="block text-ink-400 truncate font-en" dir="ltr">{new URL(f.url).host}</span></span>
                        <button onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={t('removeFile')}
                          className="absolute -top-1.5 -end-1.5 h-5 w-5 grid place-items-center rounded-full bg-rose-600 text-white"><X size={12} /></button>
                      </div>
                    ) : (
                      <div key={i} className="relative">
                        <img src={f.dataUrl} alt={f.name} className="h-16 w-16 rounded-xl object-cover ring-1 ring-ink-200 dark:ring-ink-700" />
                        {f.xray && <span className="absolute bottom-1 start-1 rounded bg-ink-900/80 text-white text-[9px] px-1">X-ray</span>}
                        <button onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={t('removeFile')}
                          className="absolute -top-1.5 -end-1.5 h-5 w-5 grid place-items-center rounded-full bg-rose-600 text-white"><X size={12} /></button>
                      </div>
                    ))}
                  </div>
                )}
              </Field>
              <details className="rounded-2xl ring-1 ring-ink-100 dark:ring-ink-800 p-3" open={files.some((f) => f.url)}>
                <summary className="text-sm font-medium cursor-pointer flex items-center gap-2"><Link2 size={15} className="text-brand-500" />{t('orAddLink')}</summary>
                <p className="text-[11px] text-ink-500 mt-2 mb-3 leading-relaxed">{t('xrayLinkHint')}</p>
                <XrayLinkFields compact onAdd={(v) => setFiles((x) => [...x, { name: v.source ?? 'link', url: v.url, source: v.source, xray: true }])} />
              </details>
            </div>
          </div>
        )}

        {step === 4 && slot && svc && (
          <div className="max-w-lg space-y-3">
            <Summary label={t('stepReason')} value={<>{SVC_ICON[svc.id]} {L(svc.name)}</>} />
            <Summary label={t('dentist')} value={L(db.users.find((u) => u.id === slot.dentistId)?.name)} />
            <Summary label={t('date')} value={fmtDate(slot.at.toISOString(), lang, 'long')} />
            <Summary label={t('time')} value={fmtTime(slot.at.toISOString(), lang)} />
            <Summary label={t('visitType')} value={<Badge tone="brand">{modeLabel(mode, lang)}</Badge>} />
            {online && <Summary label={t('fee')} value={fmtMoney(consultFee(db, svc.id, mode), lang)} />}
            {pain > 0 && <Summary label={t('painLevel')} value={`${fmtNum(pain, lang)}/${fmtNum(10, lang)}`} />}
            {files.length > 0 && <Summary label={t('attachments')} value={t('filesAttached', { n: fmtNum(files.length, lang) })} />}
            {online && !hasXray && <p className="flex gap-2 text-xs rounded-2xl bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-200 p-3 leading-relaxed"><AlertTriangle size={15} className="shrink-0" />{t('noXrayWarn')}</p>}
            <p className="text-sm rounded-2xl bg-brand-50/70 dark:bg-brand-900/20 text-brand-800 dark:text-brand-200 p-3 mt-2 leading-relaxed">{online ? t('videoPayNote') : t('awaitingEstimate')}</p>
            <p className="text-xs text-ink-500 pt-2">{t('cancelWindow', { h: fmtNum(db.settings.cancelWindowHours, lang) })}</p>
          </div>
        )}
      </Card>

      <div className="flex justify-between mt-5">
        <Button variant="secondary" disabled={step === 0} onClick={() => setStep(step - 1)} icon={<Prev size={16} />}>{t('back')}</Button>
        {step < 4 ? (
          <Button disabled={!canNext} onClick={() => setStep(step + 1)}>{t('next')}<Next size={16} /></Button>
        ) : (
          <Button onClick={() => {
            requestAppointment({ patientId: pid, dentistId: slot!.dentistId, service: service!, start: slot!.at.toISOString(), mode, reason: reason.trim() || undefined, painLevel: pain || undefined, byUserId: user!.id, attachments: files });
            setDone(true);
          }} icon={<Check size={16} />}>{t('confirm')}</Button>
        )}
      </div>
    </div>
  );
}

/** Shown before an online consultation is booked: an X-ray helps the dentist. */
function XrayNotice() {
  const { t } = useT();
  return (
    <div className="mt-3 flex gap-3 rounded-2xl bg-amber-50 dark:bg-amber-900/20 ring-1 ring-amber-200 dark:ring-amber-800/50 p-3" data-testid="xray-notice">
      <ScanLine size={20} className="text-amber-600 shrink-0 mt-0.5" />
      <div><p className="text-sm font-semibold text-amber-900 dark:text-amber-100">{t('xrayNoticeTitle')}</p><p className="text-xs text-amber-800 dark:text-amber-200 mt-0.5 leading-relaxed">{t('xrayNotice')}</p></div>
    </div>
  );
}

function DentistOption({ selected, onClick, icon, title, sub, badge, disabled }: { selected: boolean; onClick: () => void; icon: React.ReactNode; title: string; sub: string; badge?: string; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} className={cx('flex items-center gap-3 p-4 rounded-3xl ring-1 text-start transition hover:-translate-y-0.5 disabled:opacity-45 disabled:hover:translate-y-0 disabled:cursor-not-allowed',
      selected ? 'ring-2 ring-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'ring-ink-100 dark:ring-ink-800 hover:ring-brand-300')}>
      {icon}
      <span className="min-w-0"><span className="flex items-center gap-2 font-semibold text-sm">{title}{badge && <Badge tone="brand">{badge}</Badge>}</span><span className="block text-xs text-ink-500 line-clamp-2">{sub}</span></span>
    </button>
  );
}

function Summary({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 border-b border-ink-100 dark:border-ink-800">
      <span className="text-sm text-ink-500">{label}</span><span className="text-sm font-medium text-end">{value}</span>
    </div>
  );
}
