import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bell, CalendarClock, CalendarPlus, ClipboardList, HeartPulse, MessagesSquare, ScanLine, Smile, Sparkles, Wallet, Clock, Stethoscope } from 'lucide-react';
import { useDB } from '../../data/store';
import { usePatientId, useSession, useT } from '../../lib/session';
import { Avatar, Badge, Button, Card, CardHeader, Empty } from '../../components/ui';
import { JoinButton, ModeIcon, PayButton, serviceName } from '../../components/appointments';
import { fmtDate, fmtMoney, fmtNum, fmtTime, relTime } from '../../lib/format';
import { ToothChart } from '../../components/teeth/ToothChart';
import { toothStates } from '../../lib/teeth';
import { useMemo } from 'react';
import { modeLabel, notifKindLabel } from '../../lib/i18n';
import { linkOn, on } from '../../lib/features';
import { threadVisible } from '../../data/api';

export function PatientHome() {
  const pid = usePatientId();
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const me = db.users.find((u) => u.id === pid)!;
  const patient = db.patients.find((p) => p.id === pid);
  const Arrow = lang === 'fa' ? ArrowLeft : ArrowRight;

  const upcoming = db.appointments.filter((a) => a.patientId === pid && ['confirmed', 'awaitingPayment', 'requested'].includes(a.status) && new Date(a.start).getTime() > Date.now() - 3600_000)
    .sort((a, b) => a.start.localeCompare(b.start));
  const next = upcoming[0];
  const dentist = next && db.users.find((u) => u.id === next.dentistId);
  const unread = db.messages.filter((m) => { const th = db.threads.find((x) => x.id === m.threadId); return th?.patientId === pid && threadVisible(th) && !m.readBy.includes(user!.id) && m.from !== user!.id; }).length;
  const dueList = db.installments.filter((i) => i.patientId === pid && i.status !== 'paid').sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const due = dueList.reduce((s, i) => s + i.amount, 0);
  const toApprove = db.plans.filter((p) => p.patientId === pid && p.status === 'proposed').length;
  const plan = db.plans.find((p) => p.patientId === pid && ['inProgress', 'accepted'].includes(p.status));
  const progress = plan ? Math.round((plan.items.filter((i) => i.done).length / plan.items.length) * 100) : 0;
  const notifs = db.notifications.filter((n) => n.to === pid && linkOn(n.link)).slice(0, 4);
  const records = db.toothRecords.filter((r) => r.patientId === pid);
  const states = useMemo(() => toothStates(records, new Date(), true), [records]);

  const lastClean = records.filter((r) => r.procedure === 'scaling' && r.status === 'done').sort((a, b) => b.date.localeCompare(a.date))[0];
  const monthsSince = lastClean ? Math.floor((Date.now() - new Date(lastClean.date).getTime()) / (30 * 86400_000)) : 99;

  const quick = [
    { to: '/book', icon: <CalendarPlus size={20} />, key: 'nav_book' as const },
    { to: '/appointments', icon: <CalendarClock size={20} />, key: 'nav_appointments' as const },
    { to: '/chat', icon: <MessagesSquare size={20} />, key: 'nav_chat' as const },
    ...(on('assistant') ? [{ to: '/ai', icon: <Sparkles size={20} />, key: 'nav_ai' as const }] : []),
    { to: '/history', icon: <Smile size={20} />, key: 'nav_history' as const },
    ...(on('records') ? [{ to: '/records', icon: <ScanLine size={20} />, key: 'nav_records' as const }] : []),
    { to: '/plans', icon: <ClipboardList size={20} />, key: 'nav_plans' as const },
    ...(on('care') ? [{ to: '/care', icon: <HeartPulse size={20} />, key: 'nav_care' as const }] : []),
  ].slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="animate-fade-up">
        <p className="text-sm text-ink-500">{fmtDate(new Date().toISOString(), lang, 'long')}</p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">{t('hello')}، {L(me.name).split(' ')[0]} 👋</h1>
        <p className="text-ink-500 text-sm mt-1">{t('dashSub')}</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Next appointment hero */}
        <div className="lg:col-span-2 relative overflow-hidden rounded-4xl p-6 sm:p-7 text-white bg-gradient-to-br from-brand-500 via-brand-700 to-brand-900 shadow-glow animate-fade-up">
          <div className="absolute -top-24 -end-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-32 -start-10 h-72 w-72 rounded-full bg-gold-300/25 blur-3xl" />
          <img src="./brand/logo-mark-dark.svg" alt="" className="absolute -bottom-4 -end-6 w-64 opacity-[0.12] pointer-events-none" />
          <div className="relative">
            <p className="text-brand-100 text-sm font-medium">{t('nextAppt')}</p>
            {next ? (
              <>
                <h2 className="text-2xl sm:text-3xl font-bold mt-2">{L(serviceName(db, next.service))}</h2>
                <div className="flex flex-wrap gap-x-5 gap-y-2 mt-3 text-sm text-brand-50">
                  <span className="inline-flex items-center gap-1.5"><CalendarPlus size={16} />{fmtDate(next.start, lang, 'long')}</span>
                  <span className="inline-flex items-center gap-1.5"><Clock size={16} />{fmtTime(next.start, lang)}</span>
                  <span className="inline-flex items-center gap-1.5"><ModeIcon mode={next.mode} size={16} />{modeLabel(next.mode, lang)}</span>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {dentist && <span className="inline-flex items-center gap-2 rounded-2xl bg-white/15 px-3 py-2 text-sm backdrop-blur"><Avatar name={dentist.name} hue={dentist.avatarHue} size={28} />{L(dentist.name)}</span>}
                  {next.status === 'requested' && <Badge tone="amber">{t('appt_requested')}</Badge>}
                  {next.status === 'awaitingPayment' && <Badge tone="blue">{t('appt_awaitingPayment')}</Badge>}
                  <span className="text-sm text-brand-100">{relTime(next.start, lang)}</span>
                  <div className="ms-auto flex gap-2"><PayButton a={next} /><JoinButton a={next} /><Link to="/appointments"><Button size="sm" variant="secondary">{t('seeAll')}</Button></Link></div>
                </div>
              </>
            ) : (
              <div className="mt-3">
                <p className="text-brand-50">{t('noUpcoming')}</p>
                <Link to="/book"><Button className="mt-4" variant="secondary">{t('bookNow')}</Button></Link>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-1 gap-5">
          {on('payments') ? (
            <Link to="/payments"><Card className="p-5 h-full hover:ring-brand-200 transition">
              <div className="flex items-center justify-between"><span className="text-xs text-ink-500">{t('balanceDue')}</span><Wallet size={18} className="text-brand-500" /></div>
              <p className="text-xl font-bold mt-2 tabular-nums">{fmtMoney(due, lang)}</p>
              {dueList[0] && <p className="text-xs text-ink-500 mt-1">{t('dueOn')}: {fmtDate(dueList[0].dueDate, lang)}</p>}
            </Card></Link>
          ) : (
            <Link to="/plans"><Card className="p-5 h-full hover:ring-brand-200 transition">
              <div className="flex items-center justify-between"><span className="text-xs text-ink-500">{t('nav_plans')}</span><ClipboardList size={18} className="text-brand-500" /></div>
              <p className="text-xl font-bold mt-2">{fmtNum(toApprove, lang)} <span className="text-sm font-normal text-ink-500">{t('plansToReview')}</span></p>
            </Card></Link>
          )}
          <Link to="/chat"><Card className="p-5 h-full hover:ring-brand-200 transition">
            <div className="flex items-center justify-between"><span className="text-xs text-ink-500">{t('nav_chat')}</span><MessagesSquare size={18} className="text-brand-500" /></div>
            <p className="text-xl font-bold mt-2">{fmtNum(unread, lang)} <span className="text-sm font-normal text-ink-500">{t('unreadMsgs')}</span></p>
          </Card></Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader title={t('nav_history')} icon={<Smile size={16} />} action={<Link to="/history" className="text-sm text-brand-600 inline-flex items-center gap-1">{t('seeAll')}<Arrow size={14} /></Link>} />
          <Link to="/history" className="block px-3 pb-3">
            <ToothChart states={states} view="front" dentition={patient?.dentition ?? 'adult'} numbering="fdi" lang={lang}
              labels={{ upper: t('upperJaw'), lower: t('lowerJaw'), right: t('patientRight'), left: t('patientLeft') }} />
          </Link>
        </Card>

        <div className="space-y-5">
          {plan && (
            <Card className="p-5">
              <div className="flex items-center justify-between"><span className="text-sm font-semibold">{t('treatmentProgress')}</span><Stethoscope size={18} className="text-brand-500" /></div>
              <p className="text-sm text-ink-600 dark:text-ink-300 mt-2">{L(plan.title)}</p>
              <div className="mt-3 h-2.5 rounded-full bg-ink-100 dark:bg-ink-800 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${progress}%` }} /></div>
              <div className="flex justify-between text-xs text-ink-500 mt-1.5"><span>{fmtNum(plan.items.filter((i) => i.done).length, lang)} / {fmtNum(plan.items.length, lang)}</span><span>{fmtNum(progress, lang)}{lang === 'fa' ? '٪' : '%'}</span></div>
            </Card>
          )}
          <Card>
            <CardHeader title={t('reminders')} icon={<Bell size={16} />} />
            <div className="px-5 pb-5 space-y-3">
              {on('inPersonBooking') && monthsSince >= 2 && (
                <Link to="/book" className="flex gap-3 p-3 rounded-2xl bg-amber-50 dark:bg-amber-900/20 ring-1 ring-amber-100 dark:ring-amber-900">
                  <HeartPulse size={18} className="text-amber-600 shrink-0 mt-0.5" />
                  <span className="text-sm"><b className="block text-amber-900 dark:text-amber-200">{t('recallDue')}</b><span className="text-amber-800/80 dark:text-amber-200/70 text-xs">{t('recallText', { n: fmtNum(Math.min(monthsSince, 99), lang), m: fmtNum(db.settings.recallMonths, lang) })}</span></span>
                </Link>
              )}
              {notifs.length === 0 && <Empty />}
              {notifs.map((n) => (
                <Link key={n.id} to={n.link ?? '/notifications'} className="flex gap-3 group">
                  <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${n.read ? 'bg-ink-200' : 'bg-brand-500'}`} />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium group-hover:text-brand-600">{L(n.title)}</span>
                    <span className="block text-xs text-ink-500 line-clamp-2">{L(n.body)}</span>
                    <span className="text-[11px] text-ink-400">{notifKindLabel(n.kind, lang)} · {relTime(n.at, lang)}</span>
                  </span>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-ink-500 mb-3">{t('quickActions')}</h3>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {quick.map((q) => (
            <Link key={q.to} to={q.to} className="group rounded-3xl p-4 bg-white/80 dark:bg-ink-900/80 ring-1 ring-ink-100 dark:ring-ink-800 hover:ring-brand-300 hover:-translate-y-0.5 transition flex flex-col items-center gap-2 text-center shadow-soft">
              <span className="grid place-items-center h-11 w-11 rounded-2xl bg-brand-50 dark:bg-brand-900/40 text-brand-600 dark:text-brand-300 group-hover:bg-brand-600 group-hover:text-white transition">{q.icon}</span>
              <span className="text-xs font-medium">{t(q.key)}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
