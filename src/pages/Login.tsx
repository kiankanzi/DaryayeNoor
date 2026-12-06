import { useState } from 'react';
import { ArrowLeft, ArrowRight, Info, Phone, RotateCcw, ShieldCheck, Stethoscope, UserRound, Headset } from 'lucide-react';
import { useSession, useT } from '../lib/session';
import { useDB, resetDemo } from '../data/store';
import { Avatar, Badge, Button, Card, Input, cx, toast } from '../components/ui';
import { LangSwitch, ThemeSwitch } from '../components/Layout';
import { roleLabel } from '../lib/i18n';
import type { Role } from '../data/types';

export function Login() {
  const { login, lang } = useSession();
  const { t, L } = useT();
  const users = useDB((db) => db.users.filter((u) => u.active));
  const dentists = useDB((db) => db.dentists);
  const [phone, setPhone] = useState('');
  const Arrow = lang === 'fa' ? ArrowLeft : ArrowRight;

  const featured: { id: string; note: [string, string] }[] = [
    { id: 'p-niloufar', note: ['ایمپلنت در حال انجام، لمینت، پرونده کامل', 'Implant in progress, laminates, full history'] },
    { id: 'p-arash', note: ['پدر سینا — مدیریت پرونده فرزند', 'Sina’s father — manages a child’s record'] },
  ];
  const staff: { role: Role; id: string; icon: JSX.Element }[] = [
    { role: 'admin', id: 'a-tavakoli', icon: <ShieldCheck size={18} /> },
    { role: 'receptionist', id: 'r-karimi', icon: <Headset size={18} /> },
    { role: 'dentist', id: 'd-mohammadi', icon: <Stethoscope size={18} /> },
  ];

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(900px_500px_at_80%_0%,rgba(167,139,250,0.35),transparent),radial-gradient(700px_500px_at_0%_100%,rgba(124,58,237,0.25),transparent)]" />
      <header className="flex items-center justify-between px-5 sm:px-10 h-20">
        <div className="flex items-center gap-3">
          <img src="./brand/logo.svg" alt="" className="h-11 w-11 rounded-2xl shadow-glow" />
          <div className="leading-tight">
            <p className="font-bold text-ink-900 dark:text-white">{t('clinic')}</p>
            <p className="text-xs text-brand-600 dark:text-brand-300">{t('appName')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2"><LangSwitch /><ThemeSwitch /></div>
      </header>

      <main className="max-w-6xl mx-auto px-5 sm:px-10 pb-16 grid lg:grid-cols-[1.05fr_1fr] gap-10 items-start">
        <section className="pt-6 lg:pt-16 animate-fade-up">
          <Badge tone="brand">{t('demo')}</Badge>
          <h1 className="mt-4 text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.15] text-ink-900 dark:text-white">
            {lang === 'fa' ? <>لبخند شما،<br /><span className="bg-gradient-to-l from-brand-500 to-brand-800 bg-clip-text text-transparent">همیشه در دسترس.</span></>
              : <>Your smile,<br /><span className="bg-gradient-to-r from-brand-500 to-brand-800 bg-clip-text text-transparent">always within reach.</span></>}
          </h1>
          <p className="mt-4 text-ink-600 dark:text-ink-300 max-w-lg leading-relaxed">
            {lang === 'fa'
              ? 'نوبت‌دهی، گفتگو با کلینیک، پرونده دندان‌ها، رادیوگرافی‌ها، پرداخت‌ها و دستیار هوشمند — همه در یک جا.'
              : 'Bookings, clinic chat, your dental chart, X-rays, payments and a smart assistant — all in one place.'}
          </p>
          <Card className="mt-8 p-5 max-w-md">
            <p className="font-semibold flex items-center gap-2"><Phone size={16} className="text-brand-600" />{t('phoneLogin')}</p>
            <div className="mt-3 flex gap-2">
              <Input dir="ltr" inputMode="tel" placeholder="09xx xxx xxxx" value={phone} onChange={(e) => setPhone(e.target.value)} className="font-en" />
              <Button onClick={() => {
                const u = users.find((x) => x.phone.replace(/\s/g, '') === phone.replace(/\s/g, ''));
                if (u) login(u.id); else toast(t('phoneLoginSoon'), 'info');
              }}>{t('confirm')}</Button>
            </div>
            <p className="text-xs text-ink-500 mt-2">{t('phoneLoginSoon')}</p>
          </Card>
          <p className="mt-6 text-xs text-ink-500 flex gap-2 max-w-md"><Info size={14} className="shrink-0 mt-0.5 text-brand-500" />{t('loginTip')}</p>
        </section>

        <section className="space-y-4 animate-fade-up" style={{ animationDelay: '80ms' }}>
          <Card className="p-6">
            <h2 className="text-lg font-bold">{t('loginTitle')}</h2>
            <p className="text-sm text-ink-500 mt-1">{t('loginSub')}</p>
            <p className="mt-5 mb-2 text-xs font-semibold text-ink-400 flex items-center gap-1.5"><UserRound size={14} />{t('role_patient')}</p>
            <div className="space-y-2">
              {featured.map((f) => {
                const u = users.find((x) => x.id === f.id);
                if (!u) return null;
                return (
                  <button key={f.id} onClick={() => login(u.id)} className="group w-full flex items-center gap-3 p-3 rounded-2xl ring-1 ring-ink-100 dark:ring-ink-800 hover:ring-brand-300 hover:bg-brand-50/60 dark:hover:bg-ink-800 transition text-start">
                    <Avatar name={u.name} hue={u.avatarHue} size={44} />
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold">{L(u.name)}</span>
                      <span className="block text-xs text-ink-500 truncate">{f.note[lang === 'fa' ? 0 : 1]}</span>
                    </span>
                    <Arrow size={18} className="text-ink-300 group-hover:text-brand-600 transition" />
                  </button>
                );
              })}
            </div>
            <p className="mt-6 mb-2 text-xs font-semibold text-ink-400">{lang === 'fa' ? 'کارکنان کلینیک' : 'Clinic staff'}</p>
            <div className="grid sm:grid-cols-3 gap-2">
              {staff.map((s) => {
                const u = users.find((x) => x.id === s.id);
                if (!u) return null;
                const spec = dentists.find((d) => d.id === u.id)?.specialty;
                return (
                  <button key={s.id} onClick={() => login(u.id)} className={cx('p-3 rounded-2xl text-start ring-1 ring-ink-100 dark:ring-ink-800 hover:ring-brand-300 hover:bg-brand-50/60 dark:hover:bg-ink-800 transition')}>
                    <span className="flex items-center gap-2 text-brand-600 dark:text-brand-300 text-xs font-semibold">{s.icon}{roleLabel(s.role, lang)}</span>
                    <span className="block mt-2 text-sm font-medium truncate">{L(u.name)}</span>
                    <span className="block text-[11px] text-ink-500 truncate">{spec ? L(spec) : ' '}</span>
                  </button>
                );
              })}
            </div>
            <details className="mt-4">
              <summary className="text-xs text-ink-500 cursor-pointer hover:text-brand-600">{lang === 'fa' ? 'سایر کاربران' : 'Other users'}</summary>
              <div className="mt-2 grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto">
                {users.filter((u) => !featured.some((f) => f.id === u.id) && !staff.some((s) => s.id === u.id)).map((u) => (
                  <button key={u.id} onClick={() => login(u.id)} className="flex items-center gap-2 p-2 rounded-xl hover:bg-ink-50 dark:hover:bg-ink-800 text-start">
                    <Avatar name={u.name} hue={u.avatarHue} size={26} />
                    <span className="min-w-0"><span className="block text-xs font-medium truncate">{L(u.name)}</span><span className="block text-[10px] text-ink-400">{roleLabel(u.role, lang)}</span></span>
                  </button>
                ))}
              </div>
            </details>
          </Card>
          <button onClick={() => { if (confirm(t('resetConfirm'))) { resetDemo(); toast(t('saved')); } }} className="text-xs text-ink-500 hover:text-brand-600 inline-flex items-center gap-1.5">
            <RotateCcw size={13} />{t('resetDemo')}
          </button>
        </section>
      </main>
    </div>
  );
}
