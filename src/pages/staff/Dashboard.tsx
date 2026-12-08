import { Link } from 'react-router-dom';
import { LayoutDashboard, CalendarCheck2, Inbox, Wallet, AlertCircle, Star, ArrowUpRight, Sparkles, MessageSquareWarning } from 'lucide-react';
import { useDB } from '../../data/store';
import { useSession, useT } from '../../lib/session';
import { Avatar, Badge, Card, CardHeader, Empty, PageHeader, Stat, Stars, cx } from '../../components/ui';
import { ApptRow, JoinButton, serviceName } from '../../components/appointments';
import { addDays, fmtDate, fmtMoneyShort, fmtNum, relTime, startOfDay } from '../../lib/format';
import { notifKindLabel } from '../../lib/i18n';
import { on } from '../../lib/features';
import { threadVisible } from '../../data/api';

export function StaffDashboard() {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const isDentist = user!.role === 'dentist';
  const appts = db.appointments.filter((a) => !isDentist || a.dentistId === user!.id);
  const today = startOfDay(new Date());
  const todays = appts.filter((a) => startOfDay(new Date(a.start)).getTime() === today.getTime() && ['confirmed', 'completed', 'requested'].includes(a.status))
    .sort((a, b) => a.start.localeCompare(b.start));
  const pendingBookings = appts.filter((a) => a.status === 'requested').length;
  const aiOpen = !on('assistant') ? 0 : db.ai.filter((a) => (!a.answered || a.feedback === 'down') && !a.resolvedBy).length;
  const chatsLate = db.threads.filter((th) => th.escalatedAt && threadVisible(th) && th.status === 'open' && (!isDentist || th.dentistId === user!.id)).length;
  const since30 = Date.now() - 30 * 86400_000;
  const revenue = db.transactions.filter((x) => new Date(x.date).getTime() > since30).reduce((s, x) => s + x.amount, 0);
  const outstanding = db.installments.filter((i) => i.status !== 'paid').reduce((s, i) => s + i.amount, 0);
  const rated = appts.filter((a) => a.rating);
  const avg = rated.length ? rated.reduce((s, a) => s + a.rating!.stars, 0) / rated.length : 0;

  // visits per week: the last 6 weeks and the next 2
  const weekStart = addDays(today, -((today.getDay() + 1) % 7)); // Saturday
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const start = addDays(weekStart, 7 * (i - 5)), end = addDays(start, 7);
    const n = appts.filter((a) => { const c = new Date(a.start).getTime(); return c >= start.getTime() && c < end.getTime() && !['cancelled', 'declined'].includes(a.status); }).length;
    return { label: fmtDate(start.toISOString(), lang, 'short'), n, current: i === 5 };
  });
  const maxW = Math.max(1, ...weeks.map((w) => w.n));
  const bySvc = Object.entries(appts.reduce<Record<string, number>>((m, a) => ({ ...m, [a.service]: (m[a.service] ?? 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxS = Math.max(1, ...bySvc.map((x) => x[1]));

  return (
    <div>
      <PageHeader title={`${t('hello')}، ${L(user!.name).split(' ').slice(-1)[0]}`} sub={isDentist ? t('mySchedule') : t('staffDash')} icon={<LayoutDashboard size={22} />} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat label={t('todayAppts')} value={fmtNum(todays.length, lang)} icon={<CalendarCheck2 size={18} />} />
        <Link to="/admin/requests"><Stat label={t('pendingRequests')} value={fmtNum(pendingBookings + aiOpen + chatsLate, lang)} icon={<Inbox size={18} />} tone="amber"
          sub={`${fmtNum(pendingBookings, lang)} ${t('bookingRequests')} · ${fmtNum(aiOpen + chatsLate, lang)} ${t('unanswered')}`} /></Link>
        {isDentist || !on('payments')
          ? <Stat label={isDentist ? t('myPatients') : t('nav_patients')} value={fmtNum(isDentist ? db.patients.filter((p) => p.careTeam.includes(user!.id)).length : db.patients.length, lang)} icon={<Wallet size={18} />} tone="blue" />
          : <Stat label={t('revenueMonth')} value={fmtMoneyShort(revenue, lang)} icon={<Wallet size={18} />} tone="green" sub={`${t('outstanding')}: ${fmtMoneyShort(outstanding, lang)}`} />}
        <Stat label={t('avgRating')} value={rated.length ? fmtNum(Math.round(avg * 10) / 10, lang) + ' / ' + fmtNum(5, lang) : '—'} icon={<Star size={18} />} tone="rose" sub={`${fmtNum(rated.length, lang)} ${notifKindLabel('feedback', lang)}`} />
      </div>

      {(aiOpen > 0 || chatsLate > 0) && (
        <Link to="/admin/requests" className="flex items-center gap-3 mb-6 rounded-3xl p-4 bg-gradient-to-l from-rose-50 to-amber-50 dark:from-rose-900/20 dark:to-amber-900/10 ring-1 ring-rose-100 dark:ring-rose-900/40 hover:shadow-soft transition">
          <span className="grid place-items-center h-10 w-10 rounded-2xl bg-white dark:bg-ink-900 text-rose-500"><MessageSquareWarning size={20} /></span>
          <span className="flex-1 text-sm">
            {aiOpen > 0 && <b className="text-rose-700 dark:text-rose-300">{fmtNum(aiOpen, lang)} {t('aiEscalations')}</b>}
            {aiOpen > 0 && chatsLate > 0 && ' · '}
            {chatsLate > 0 && <b className="text-amber-700 dark:text-amber-300">{fmtNum(chatsLate, lang)} {t('chatEscalations')}</b>}
          </span>
          <ArrowUpRight size={18} className="text-ink-400 rtl:-scale-x-100" />
        </Link>
      )}

      <div className="grid xl:grid-cols-[1.5fr_1fr] gap-5">
        <Card>
          <CardHeader title={t('todayAppts')} icon={<CalendarCheck2 size={16} />} action={<Link to="/admin/calendar" className="text-sm text-brand-600 hover:underline">{t('seeAll')}</Link>} />
          <div className="divide-y divide-ink-100 dark:divide-ink-800 px-1">
            {todays.length === 0 && <Empty />}
            {todays.map((a) => <ApptRow key={a.id} a={a} showPatient actions={<><JoinButton a={a} /><Link to={`/admin/patients/${a.patientId}`} className="text-xs text-brand-600 hover:underline self-center">{t('openChart')}</Link></>} />)}
          </div>
        </Card>
        <div className="space-y-5">
          <Card>
            <CardHeader title={t('bookingsWeek')} />
            <div className="px-5 pb-5">
              <svg viewBox="0 0 320 140" className="w-full h-36" role="img" aria-label={t('bookingsWeek')}>
                {weeks.map((w, i) => {
                  const h = (w.n / maxW) * 100, x = 8 + i * 39;
                  return (
                    <g key={i}>
                      <rect x={x} y={110 - h} width="26" height={Math.max(h, 2)} rx="7" className={w.current ? 'fill-brand-600' : i > 5 ? 'fill-brand-100 dark:fill-brand-900' : 'fill-brand-300 dark:fill-brand-800'} />
                      <text x={x + 13} y={104 - h} textAnchor="middle" className="fill-ink-500 text-[10px]">{fmtNum(w.n, lang)}</text>
                      <text x={x + 13} y={128} textAnchor="middle" className="fill-ink-400 text-[8px]">{w.label}</text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </Card>
          <Card>
            <CardHeader title={t('bookingsBySvc')} />
            <div className="px-5 pb-5 space-y-2.5">
              {bySvc.map(([s, n]) => (
                <div key={s} className="text-sm">
                  <div className="flex justify-between mb-1"><span>{L(serviceName(db, s))}</span><span className="tabular-nums text-ink-500">{fmtNum(n, lang)}</span></div>
                  <div className="h-2 rounded-full bg-ink-100 dark:bg-ink-800 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-l from-brand-400 to-brand-600" style={{ width: `${(n / maxS) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Card className="mt-5">
        <CardHeader title={t('recentFeedback')} icon={<Sparkles size={16} />} />
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3 px-5 pb-5">
          {rated.length === 0 && <Empty />}
          {rated.sort((a, b) => b.rating!.at.localeCompare(a.rating!.at)).slice(0, 6).map((a) => {
            const p = db.users.find((u) => u.id === a.patientId)!;
            return (
              <div key={a.id} className={cx('rounded-3xl p-4 ring-1', a.rating!.stars <= 3 ? 'ring-amber-200 bg-amber-50/50 dark:bg-amber-900/10 dark:ring-amber-900/50' : 'ring-ink-100 dark:ring-ink-800')}>
                <div className="flex items-center gap-2"><Avatar name={p.name} hue={p.avatarHue} size={28} /><span className="text-sm font-medium flex-1">{L(p.name)}</span><Stars value={a.rating!.stars} size={14} /></div>
                {a.rating!.comment && <p className="text-sm text-ink-600 dark:text-ink-300 mt-2">«{a.rating!.comment}»</p>}
                <p className="text-[11px] text-ink-400 mt-2 flex items-center gap-2">{L(serviceName(db, a.service))} · {relTime(a.rating!.at, lang)}{a.rating!.stars <= 3 && <Badge tone="amber"><AlertCircle size={10} />{t('warning')}</Badge>}</p>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
