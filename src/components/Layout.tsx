import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  Home, CalendarPlus, CalendarClock, MessagesSquare, Sparkles, Smile, ScanLine, ClipboardList, Wallet, FileSignature,
  HeartPulse, UserRound, Bell, Moon, Sun, LogOut, RotateCcw, LayoutDashboard, Inbox, CalendarDays, Users, Receipt,
  ShieldCheck, BookOpen, Settings, History, Menu, X, ChevronDown, Languages, Users2,
  Smartphone,
} from 'lucide-react';
import { on, linkOn, type Feature } from '../lib/features';
import { useSession, useT } from '../lib/session';
import { useDB, resetDemo } from '../data/store';
import { markNotifications, threadVisible } from '../data/api';
import { Avatar, Badge, cx } from './ui';
import { relTime } from '../lib/format';
import { roleLabel, type TKey } from '../lib/i18n';
import type { Role } from '../data/types';

export function Logo({ compact }: { compact?: boolean }) {
  const { t } = useT();
  return (
    <Link to="/" className="flex items-center gap-2.5 min-w-0">
      <img src="./brand/logo.svg" alt="" className="h-10 w-10 rounded-2xl shadow-glow ring-1 ring-brand-100 dark:ring-0 shrink-0" />
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className="block font-bold text-ink-900 dark:text-white truncate">{t('clinicShort')}</span>
          <span className="block text-[11px] text-gold-700 dark:text-gold-300 truncate">{t('appName')}</span>
        </span>
      )}
    </Link>
  );
}

type NavItem = { to: string; key: TKey; icon: ReactNode; roles: Role[]; badge?: number; group: TKey; feature?: Feature };

export function Layout({ children }: { children: ReactNode }) {
  const { user, subjectId, setSubjectId, admin, stopActing } = useSession();
  const navigate = useNavigate();
  const { t, L } = useT();
  const loc = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => setMobileOpen(false), [loc.pathname]);

  const counts = useDB((db) => {
    if (!user) return { unread: 0, requests: 0, staffNotif: 0 };
    const isStaff = user.role !== 'patient';
    const unread = db.messages.filter((m) => {
      const th = db.threads.find((x) => x.id === m.threadId);
      if (!th || !threadVisible(th)) return false;
      const mine = isStaff ? (user.role === 'dentist' ? th.dentistId === user.id : th.channel === 'reception' || !!th.appointmentId) : th.patientId === (subjectId ?? user.id);
      return mine && !m.readBy.includes(user.id) && m.from !== user.id;
    }).length;
    const requests = db.appointments.filter((a) => a.status === 'requested' && (user.role !== 'dentist' || a.dentistId === user.id)).length
      + (on('assistant') ? db.ai.filter((a) => !a.answered && !a.resolvedBy).length + db.ai.filter((a) => a.feedback === 'down' && !a.resolvedBy).length : 0)
      + db.threads.filter((th) => th.escalatedAt && th.status === 'open').length
      + (on('referrals') ? db.referrals.filter((r) => r.status === 'pending' && (user.role === 'admin' || r.toId === user.id)).length : 0);
    return { unread, requests, staffNotif: 0 };
  });

  if (!user) return null;
  const i = 18;
  const items: NavItem[] = [
    { to: '/', key: 'nav_home', icon: <Home size={i} />, roles: ['patient'], group: 'nav_group_care' },
    { to: '/book', key: 'nav_book', icon: <CalendarPlus size={i} />, roles: ['patient'], group: 'nav_group_care' },
    { to: '/appointments', key: 'nav_appointments', icon: <CalendarClock size={i} />, roles: ['patient'], group: 'nav_group_care' },
    { to: '/chat', key: 'nav_chat', icon: <MessagesSquare size={i} />, roles: ['patient'], badge: counts.unread, group: 'nav_group_care' },
    { to: '/ai', key: 'nav_ai', icon: <Sparkles size={i} />, roles: ['patient'], group: 'nav_group_care', feature: 'assistant' },
    { to: '/history', key: 'nav_history', icon: <Smile size={i} />, roles: ['patient'], group: 'nav_group_clinic' },
    { to: '/records', key: 'nav_records', icon: <ScanLine size={i} />, roles: ['patient'], group: 'nav_group_clinic', feature: 'records' },
    { to: '/plans', key: 'nav_plans', icon: <ClipboardList size={i} />, roles: ['patient'], group: 'nav_group_clinic' },
    { to: '/care', key: 'nav_care', icon: <HeartPulse size={i} />, roles: ['patient'], group: 'nav_group_clinic', feature: 'care' },
    { to: '/payments', key: 'nav_payments', icon: <Wallet size={i} />, roles: ['patient'], group: 'nav_group_account', feature: 'payments' },
    { to: '/forms', key: 'nav_forms', icon: <FileSignature size={i} />, roles: ['patient'], group: 'nav_group_account', feature: 'forms' },
    { to: '/profile', key: 'nav_profile', icon: <UserRound size={i} />, roles: ['patient'], group: 'nav_group_account' },
    // staff
    { to: '/admin', key: 'nav_dashboard', icon: <LayoutDashboard size={i} />, roles: ['dentist', 'receptionist', 'admin'], group: 'nav_group_clinic' },
    { to: '/admin/requests', key: 'nav_requests', icon: <Inbox size={i} />, roles: ['dentist', 'receptionist', 'admin'], badge: counts.requests, group: 'nav_group_clinic' },
    { to: '/admin/calendar', key: 'nav_calendar', icon: <CalendarDays size={i} />, roles: ['dentist', 'receptionist', 'admin'], group: 'nav_group_clinic' },
    { to: '/admin/patients', key: 'nav_patients', icon: <Users size={i} />, roles: ['dentist', 'receptionist', 'admin'], group: 'nav_group_clinic' },
    { to: '/admin/inbox', key: 'nav_inbox', icon: <MessagesSquare size={i} />, roles: ['dentist', 'receptionist', 'admin'], badge: counts.unread, group: 'nav_group_clinic' },
    { to: '/admin/billing', key: 'nav_billing', icon: <Receipt size={i} />, roles: ['receptionist', 'admin'], group: 'nav_group_clinic', feature: 'payments' },
    { to: '/admin/users', key: 'nav_users', icon: <ShieldCheck size={i} />, roles: ['admin'], group: 'nav_group_manage' },
    { to: '/admin/kb', key: 'nav_kb', icon: <BookOpen size={i} />, roles: ['admin'], group: 'nav_group_manage', feature: 'assistant' },
    { to: '/admin/settings', key: 'nav_settings', icon: <Settings size={i} />, roles: ['admin'], group: 'nav_group_manage' },
    { to: '/admin/activity', key: 'nav_activity', icon: <History size={i} />, roles: ['admin'], group: 'nav_group_manage' },
  ];
  const mine = items.filter((it) => it.roles.includes(user.role) && (!it.feature || on(it.feature)));
  const groups = Array.from(new Set(mine.map((m) => m.group)));

  const nav = (
    <nav className="space-y-6">
      {groups.map((g) => (
        <div key={g}>
          <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-400">{t(g)}</p>
          <div className="space-y-0.5">
            {mine.filter((m) => m.group === g).map((m) => (
              <NavLink key={m.to} to={m.to} end={m.to === '/' || m.to === '/admin'}
                className={({ isActive }) => cx('group flex items-center gap-3 px-3 h-10 rounded-xl text-sm font-medium transition',
                  isActive ? 'bg-gradient-to-l rtl:bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-glow'
                    : 'text-ink-600 dark:text-ink-300 hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-ink-800 dark:hover:text-white')}>
                {m.icon}
                <span className="flex-1 truncate">{t(m.key)}</span>
                {!!m.badge && <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] grid place-items-center">{m.badge}</span>}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen">
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(1200px_600px_at_100%_-10%,rgba(167,139,250,0.22),transparent),radial-gradient(900px_500px_at_-10%_110%,rgba(124,58,237,0.12),transparent)] dark:bg-[radial-gradient(1200px_600px_at_100%_-10%,rgba(124,58,237,0.20),transparent)]" />
      {/* Sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 start-0 w-72 flex-col border-e border-ink-100 dark:border-ink-800 bg-white/70 dark:bg-ink-950/70 backdrop-blur-xl">
        <div className="px-5 h-20 flex items-center"><Logo /></div>
        <div className="flex-1 overflow-y-auto px-3 pb-6">{nav}</div>
        <DemoFooter />
      </aside>
      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 start-0 w-80 max-w-[85%] bg-white dark:bg-ink-950 flex flex-col animate-fade-up">
            <div className="px-5 h-16 flex items-center justify-between"><Logo /><button onClick={() => setMobileOpen(false)} className="p-2"><X size={20} /></button></div>
            <div className="flex-1 overflow-y-auto px-3 pb-6">{nav}</div>
            <DemoFooter />
          </aside>
        </div>
      )}
      <div className="lg:ps-72">
        {admin && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 lg:px-8 py-2 bg-amber-400 text-amber-950 text-sm">
            <ShieldAlert size={16} className="shrink-0" />
            <span className="flex-1 min-w-0">{t('actingAs', { name: L(user.name) })}</span>
            <button onClick={() => { stopActing(); navigate('/admin/users'); }} className="font-semibold underline underline-offset-2">{t('backToAdmin')}</button>
          </div>
        )}
        <header className="sticky top-0 z-30 h-16 lg:h-20 flex items-center gap-3 px-4 lg:px-8 bg-white/60 dark:bg-ink-950/60 backdrop-blur-xl border-b border-ink-100/60 dark:border-ink-800/60">
          <button className="lg:hidden p-2 -ms-2 rounded-xl hover:bg-ink-100 dark:hover:bg-ink-800" onClick={() => setMobileOpen(true)} aria-label="menu"><Menu size={22} /></button>
          <div className="lg:hidden"><Logo compact /></div>
          <div className="flex-1 min-w-0">
            {subjectId && subjectId !== user.id && <SubjectBanner onBack={() => setSubjectId(null)} />}
          </div>
          <LangSwitch />
          <ThemeSwitch />
          <NotificationBell />
          <UserMenu />
        </header>
        <main className="px-4 lg:px-8 py-6 lg:py-8 max-w-[1400px] mx-auto pb-24">{children}</main>
      </div>
      {user.role === 'patient' && <MobileTabBar />}
    </div>
  );

  function SubjectBanner({ onBack }: { onBack: () => void }) {
    const name = useDB((db) => db.users.find((u) => u.id === subjectId)?.name);
    return (
      <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 text-amber-800 ring-1 ring-amber-200 px-3 h-8 text-xs max-w-full">
        <Users2 size={14} /> <span className="truncate">{t('viewingAs')}: <b>{L(name)}</b></span>
        <button onClick={onBack} className="underline whitespace-nowrap">{t('backToMine')}</button>
      </div>
    );
  }
}

function MobileTabBar() {
  const { t } = useT();
  const tabs: { to: string; key: TKey; icon: ReactNode }[] = [
    { to: '/', key: 'nav_home', icon: <Home size={20} /> },
    { to: '/appointments', key: 'nav_appointments', icon: <CalendarClock size={20} /> },
    { to: '/book', key: 'nav_book', icon: <CalendarPlus size={22} /> },
    { to: '/chat', key: 'nav_chat', icon: <MessagesSquare size={20} /> },
    { to: '/history', key: 'nav_history', icon: <Smile size={20} /> },
  ];
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/85 dark:bg-ink-950/85 backdrop-blur-xl border-t border-ink-100 dark:border-ink-800 pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5">
        {tabs.map((tb) => (
          <NavLink key={tb.to} to={tb.to} end={tb.to === '/'} className={({ isActive }) => cx('flex flex-col items-center justify-center gap-0.5 h-16 text-[10px] font-medium', isActive ? 'text-brand-600' : 'text-ink-400')}>
            {tb.icon}<span className="truncate max-w-full px-1">{t(tb.key)}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

function DemoFooter() {
  const { t } = useT();
  return (
    <div className="m-3 p-3 rounded-2xl bg-brand-50/80 dark:bg-ink-900 ring-1 ring-brand-100 dark:ring-ink-800">
      <div className="flex items-center gap-2"><Badge tone="brand">{t('demo')}</Badge></div>
      <p className="text-[11px] text-ink-500 mt-1.5 leading-relaxed">{t('demoNote')}</p>
    </div>
  );
}

export function LangSwitch() {
  const { lang, setLang } = useSession();
  return (
    <button onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')} title="فارسی / English"
      className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl text-sm font-semibold text-ink-600 dark:text-ink-200 hover:bg-ink-100 dark:hover:bg-ink-800 ring-1 ring-ink-200/70 dark:ring-ink-700">
      <Languages size={16} />
      <span className={lang === 'fa' ? 'font-en' : ''}>{lang === 'fa' ? 'EN' : 'فا'}</span>
    </button>
  );
}

export function ThemeSwitch() {
  const { dark, setDark } = useSession();
  const { t } = useT();
  return (
    <button onClick={() => setDark(!dark)} title={dark ? t('lightMode') : t('darkMode')}
      className="hidden sm:grid place-items-center h-10 w-10 rounded-xl text-ink-600 dark:text-ink-200 hover:bg-ink-100 dark:hover:bg-ink-800">
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);
  return { open, setOpen, ref };
}

function NotificationBell() {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const nav = useNavigate();
  const { open, setOpen, ref } = usePopover();
  const isStaff = user!.role !== 'patient';
  const list = useDB((db) => db.notifications.filter((n) => (n.to === user!.id || (isStaff && n.to === 'staff')) && linkOn(n.link)).slice(0, 40));
  const unread = list.filter((n) => !n.read);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} className="relative grid place-items-center h-10 w-10 rounded-xl text-ink-600 dark:text-ink-200 hover:bg-ink-100 dark:hover:bg-ink-800" aria-label={t('notifTitle')}>
        <Bell size={19} />
        {unread.length > 0 && <span className="absolute top-1.5 end-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold grid place-items-center ring-2 ring-white dark:ring-ink-950">{unread.length}</span>}
      </button>
      {open && (
        <div className="absolute end-0 mt-2 w-[min(92vw,380px)] rounded-3xl bg-white dark:bg-ink-900 shadow-2xl ring-1 ring-ink-100 dark:ring-ink-800 overflow-hidden animate-fade-up z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-ink-100 dark:border-ink-800">
            <span className="font-semibold">{t('notifTitle')}</span>
            {unread.length > 0 && <button className="text-xs text-brand-600" onClick={() => markNotifications(unread.map((n) => n.id))}>{t('markAllRead')}</button>}
          </div>
          <div className="max-h-[60vh] overflow-y-auto divide-y divide-ink-100 dark:divide-ink-800">
            {list.length === 0 && <p className="p-6 text-center text-sm text-ink-400">{t('noNotif')}</p>}
            {list.map((n) => (
              <button key={n.id} onClick={() => { markNotifications([n.id]); setOpen(false); if (n.link) nav(n.link); }}
                className={cx('w-full text-start px-4 py-3 hover:bg-ink-50 dark:hover:bg-ink-800 flex gap-3', !n.read && 'bg-brand-50/50 dark:bg-brand-900/10')}>
                <span className={cx('mt-1.5 h-2 w-2 rounded-full shrink-0', n.read ? 'bg-transparent' : ['aiUnanswered', 'chatEscalation', 'aiNotHelpful'].includes(n.kind) ? 'bg-rose-500' : 'bg-brand-500')} />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-ink-800 dark:text-ink-100">{L(n.title)}</span>
                  <span className="block text-xs text-ink-500 line-clamp-2">{L(n.body)}</span>
                  {n.sms && <span className="inline-flex items-center gap-1 text-[10px] text-ink-400 mt-0.5"><Smartphone size={10} />{t('smsSent')}</span>}
                  <span className="block text-[11px] text-ink-400 mt-0.5">{relTime(n.at, lang)}</span>
                </span>
              </button>
            ))}
          </div>
          <Link to="/notifications" onClick={() => setOpen(false)} className="block text-center text-sm py-2.5 text-brand-600 hover:bg-ink-50 dark:hover:bg-ink-800 border-t border-ink-100 dark:border-ink-800">{t('seeAll')}</Link>
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { user, logout, setSubjectId, subjectId, admin, stopActing } = useSession();
  // After signing out, staff go back to the staff sign-in page, patients to the patient one.
  const home = (admin ?? user)!.role === 'patient' ? '/' : '/staff';
  const { t, L, lang } = useT();
  const nav = useNavigate();
  const { open, setOpen, ref } = usePopover();
  const family = useDB((db) => db.patients.find((p) => p.id === user!.id)?.guardianOf ?? []);
  const familyUsers = useDB((db) => db.users.filter((u) => family.includes(u.id)));
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2 h-10 ps-1 pe-2 rounded-2xl hover:bg-ink-100 dark:hover:bg-ink-800">
        <Avatar name={user!.name} hue={user!.avatarHue} size={32} />
        <span className="hidden md:block text-start leading-tight">
          <span className="block text-sm font-medium text-ink-800 dark:text-ink-100 max-w-[160px] truncate">{L(user!.name)}</span>
          <span className="block text-[11px] text-ink-500">{roleLabel(user!.role, lang)}</span>
        </span>
        <ChevronDown size={14} className="text-ink-400" />
      </button>
      {open && (
        <div className="absolute end-0 mt-2 w-64 rounded-3xl bg-white dark:bg-ink-900 shadow-2xl ring-1 ring-ink-100 dark:ring-ink-800 p-2 animate-fade-up z-50">
          {familyUsers.length > 0 && (
            <div className="pb-2 mb-2 border-b border-ink-100 dark:border-ink-800">
              <p className="px-3 py-1 text-[11px] text-ink-400">{t('family')}</p>
              {[user!, ...familyUsers].map((u) => (
                <button key={u.id} onClick={() => { setSubjectId(u.id === user!.id ? null : u.id); setOpen(false); nav('/'); }}
                  className={cx('w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm hover:bg-ink-50 dark:hover:bg-ink-800', (subjectId ?? user!.id) === u.id && 'bg-brand-50 dark:bg-brand-900/30')}>
                  <Avatar name={u.name} hue={u.avatarHue} size={24} /> {L(u.name)}
                </button>
              ))}
            </div>
          )}
          {admin && <button onClick={() => { stopActing(); setOpen(false); nav('/admin/users'); }} className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-900/20"><ShieldAlert size={16} /> {t('backToAdmin')}</button>}
          <button onClick={() => { logout(); nav(home); }} className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm hover:bg-ink-50 dark:hover:bg-ink-800"><RotateCcw size={16} className="rotate-180" /> {t('switchUser')}</button>
          <button onClick={() => { if (confirm(t('resetConfirm'))) { resetDemo(); logout(); nav(home); } }} className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm hover:bg-ink-50 dark:hover:bg-ink-800"><RotateCcw size={16} /> {t('resetDemo')}</button>
          <button onClick={() => { logout(); nav(home); }} className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20"><LogOut size={16} /> {t('logout')}</button>
        </div>
      )}
    </div>
  );
}
