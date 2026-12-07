import { useState } from 'react';
import { ArrowLeft, ArrowRight, Lock, MessageSquareText, Phone, RotateCcw, ShieldCheck, Stethoscope, Headset, UserRound, KeyRound } from 'lucide-react';
import { useSession, useT } from '../lib/session';
import { useDB, resetDemo } from '../data/store';
import { registerPatient } from '../data/api';
import { Avatar, Badge, Button, Card, Input, cx, toast } from '../components/ui';
import { LangSwitch, ThemeSwitch } from '../components/Layout';
import { roleLabel } from '../lib/i18n';
import { toDigits } from '../lib/format';
import type { ReactNode } from 'react';
import type { Role, User } from '../data/types';

/** Persian/Arabic digits → Latin, spaces removed: lets people type their number either way. */
const normPhone = (s: string) => s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[\s-]/g, '');
const DEMO_PASSWORD = 'demo1234';

function BrandMark({ dark }: { dark?: boolean }) {
  const { t } = useT();
  return (
    <div className="flex items-center gap-3">
      <img src="./brand/logo.svg" alt="" className={cx('h-11 w-11 rounded-2xl shadow-glow', !dark && 'ring-1 ring-brand-100 dark:ring-0')} />
      <div className="leading-tight">
        <p className={cx('font-bold', dark ? 'text-white' : 'text-ink-900 dark:text-white')}>{t('clinic')}</p>
        <p className={cx('text-xs', dark ? 'text-gold-300' : 'text-gold-700 dark:text-gold-300')}>{t('appName')}</p>
      </div>
    </div>
  );
}

function ResetLink({ dark }: { dark?: boolean }) {
  const { t } = useT();
  return (
    <button onClick={() => { if (confirm(t('resetConfirm'))) { resetDemo(); toast(t('saved')); } }}
      className={cx('text-xs inline-flex items-center gap-1.5', dark ? 'text-white/50 hover:text-white' : 'text-ink-500 hover:text-brand-600')}>
      <RotateCcw size={13} />{t('resetDemo')}
    </button>
  );
}

// ======================================================================
// Patients: mobile number + one-time SMS code
// ======================================================================
export function PatientLogin() {
  const { login, lang } = useSession();
  const { t, L } = useT();
  const patients = useDB((db) => db.users.filter((u) => u.active && u.role === 'patient'));
  const [phone, setPhone] = useState('');
  const [stage, setStage] = useState<'phone' | 'signup' | 'code'>('phone');
  const [code, setCode] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  // A known number signs in; a new number signs up with first and last name. Either way the SMS code is checked first.
  const [sent, setSent] = useState<{ code: string; phone: string; user?: User; signup?: { firstName: string; lastName: string } } | null>(null);
  const Arrow = lang === 'fa' ? ArrowLeft : ArrowRight;
  const newCode = () => String(Math.floor(10000 + Math.random() * 90000));

  const sendCode = () => {
    const u = patients.find((x) => normPhone(x.phone) === normPhone(phone));
    if (!u) { setStage('signup'); return; }
    setSent({ code: newCode(), phone: u.phone, user: u }); setCode(''); setStage('code');
  };
  const signUp = () => {
    if (!firstName.trim() || !lastName.trim()) return;
    setSent({ code: newCode(), phone: normPhone(phone), signup: { firstName: firstName.trim(), lastName: lastName.trim() } }); setCode(''); setStage('code');
  };
  const verify = () => {
    if (!sent || normPhone(code) !== sent.code) { toast(t('wrongCode'), 'warn'); return; }
    if (sent.user) { login(sent.user.id); return; }
    const id = registerPatient({ ...sent.signup!, phone: sent.phone });
    toast(t('signedUp'));
    login(id);
  };

  const featured: { id: string; note: [string, string] }[] = [
    { id: 'p-niloufar', note: ['ایمپلنت در حال انجام، تیم درمان چندنفره، تاریخچه طرح درمان', 'Implant in progress, several dentists, plan history'] },
    { id: 'p-arash', note: ['پدر سینا — مدیریت پرونده فرزند', 'Sina’s father — manages a child’s record'] },
  ];

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(900px_500px_at_80%_0%,rgba(193,131,214,0.30),transparent),radial-gradient(700px_500px_at_0%_100%,rgba(224,193,137,0.28),transparent)]" />
      <header className="flex items-center justify-between px-5 sm:px-10 h-20">
        <BrandMark />
        <div className="flex items-center gap-2"><LangSwitch /><ThemeSwitch /></div>
      </header>

      <main className="max-w-6xl mx-auto px-5 sm:px-10 pb-16 grid lg:grid-cols-[1.05fr_1fr] gap-10 items-start">
        <section className="pt-6 lg:pt-12 animate-fade-up">
          <img src="./brand/logo-mark.svg" alt={t('clinic')} className="h-20 sm:h-24 w-auto mb-8 dark:hidden" />
          <img src="./brand/logo-mark-dark.svg" alt={t('clinic')} className="h-20 sm:h-24 w-auto mb-8 hidden dark:block" />
          <Badge tone="brand">{t('demo')}</Badge>
          <h1 className="mt-4 text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.15] text-ink-900 dark:text-white">
            {lang === 'fa' ? <>لبخند شما،<br /><span className="bg-gradient-to-l from-brand-500 to-brand-800 dark:from-brand-300 dark:to-brand-500 bg-clip-text text-transparent">همیشه در دسترس.</span></>
              : <>Your smile,<br /><span className="bg-gradient-to-r from-brand-500 to-brand-800 dark:from-brand-300 dark:to-brand-500 bg-clip-text text-transparent">always within reach.</span></>}
          </h1>
          <span className="block mt-5 h-1 w-20 rounded-full bg-gradient-to-l from-gold-200 via-gold-300 to-gold-500" />
          <p className="mt-5 text-ink-600 dark:text-ink-300 max-w-lg leading-relaxed">
            {lang === 'fa'
              ? 'نوبت‌دهی، گفتگو با کلینیک، پرونده دندان‌ها، رادیوگرافی‌ها، طرح درمان، پرداخت‌ها و دستیار هوشمند — همه در یک جا.'
              : 'Bookings, clinic chat, your dental chart, X-rays, treatment plans, payments and a smart assistant — all in one place.'}
          </p>
        </section>

        <section className="space-y-4 animate-fade-up" style={{ animationDelay: '80ms' }}>
          <Card className="p-6 sm:p-7">
            <span className="grid place-items-center h-12 w-12 rounded-2xl bg-brand-50 dark:bg-brand-900/30 text-brand-600"><UserRound size={22} /></span>
            <h2 className="text-xl font-bold mt-4">{t('patientLoginTitle')}</h2>
            <p className="text-sm text-ink-500 mt-1">{t('patientLoginSub')}</p>

            {stage === 'phone' ? (
              <form className="mt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); sendCode(); }}>
                <div className="relative">
                  <Phone size={16} className="absolute top-1/2 -translate-y-1/2 start-3 text-ink-400" />
                  <Input dir="ltr" inputMode="tel" autoComplete="tel" placeholder="09xx xxx xxxx" value={phone} onChange={(e) => setPhone(e.target.value)} className="ps-9 text-lg tracking-wide font-en" aria-label={t('phone')} />
                </div>
                <Button className="w-full" disabled={normPhone(phone).length < 10} icon={<MessageSquareText size={16} />}>{t('sendCode')}</Button>
                <p className="text-xs text-ink-500">{t('newPatientHint')}</p>
              </form>
            ) : stage === 'signup' ? (
              <form className="mt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); signUp(); }} data-testid="signup-form">
                <p className="text-sm font-semibold">{t('signUpTitle')}</p>
                <p className="text-xs rounded-xl bg-brand-50 dark:bg-brand-900/30 text-brand-800 dark:text-brand-200 px-3 py-2">{t('notRegistered')}</p>
                <p className="text-sm" dir="ltr">{toDigits(normPhone(phone), lang)}</p>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block"><span className="text-xs text-ink-500">{t('firstName')}</span><Input required autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="mt-1" /></label>
                  <label className="block"><span className="text-xs text-ink-500">{t('lastName')}</span><Input required autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} className="mt-1" /></label>
                </div>
                <Button className="w-full" disabled={!firstName.trim() || !lastName.trim()} icon={<MessageSquareText size={16} />}>{t('signUpSend')}</Button>
                <button type="button" onClick={() => setStage('phone')} className="text-xs text-brand-600 hover:underline">{t('changeNumber')}</button>
              </form>
            ) : (
              <form className="mt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); verify(); }}>
                <p className="text-sm text-ink-600 dark:text-ink-300">{t('otpSent', { phone: toDigits(sent!.phone, lang) })}</p>
                <p className="text-xs rounded-xl bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-200 px-3 py-2">{t('otpDemo', { code: toDigits(sent!.code, lang) })}</p>
                <Input dir="ltr" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={5} placeholder="•••••" value={code} onChange={(e) => setCode(e.target.value)} className="text-center text-2xl tracking-[0.6em] font-en" />
                <Button className="w-full" disabled={normPhone(code).length !== 5}>{t('verify')}</Button>
                <button type="button" onClick={() => setStage('phone')} className="text-xs text-brand-600 hover:underline">{t('changeNumber')}</button>
              </form>
            )}
          </Card>

          <Card className="p-5">
            <p className="text-xs font-semibold text-ink-400 mb-3">{t('demoPatients')}</p>
            <div className="space-y-2">
              {featured.map((f) => {
                const u = patients.find((x) => x.id === f.id);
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
            <details className="mt-3">
              <summary className="text-xs text-ink-500 cursor-pointer hover:text-brand-600">{lang === 'fa' ? 'سایر بیماران' : 'Other patients'}</summary>
              <div className="mt-2 grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto">
                {patients.filter((u) => !featured.some((f) => f.id === u.id)).map((u) => (
                  <button key={u.id} onClick={() => login(u.id)} className="flex items-center gap-2 p-2 rounded-xl hover:bg-ink-50 dark:hover:bg-ink-800 text-start">
                    <Avatar name={u.name} hue={u.avatarHue} size={26} /><span className="text-xs font-medium truncate">{L(u.name)}</span>
                  </button>
                ))}
              </div>
            </details>
          </Card>
          <ResetLink />
        </section>
      </main>
    </div>
  );
}

// ======================================================================
// Staff: separate page (#/staff), username + password
// ======================================================================
export function StaffLogin() {
  const { login, lang } = useSession();
  const { t, L } = useT();
  const staff = useDB((db) => db.users.filter((u) => u.active && u.role !== 'patient'));
  const dentists = useDB((db) => db.dentists);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const submit = () => {
    const q = username.trim().toLowerCase();
    const u = staff.find((x) => normPhone(x.phone) === normPhone(q) || x.email?.toLowerCase() === q || x.name.en.toLowerCase().split(' ').pop() === q);
    if (u && password === DEMO_PASSWORD) login(u.id); else toast(t('wrongLogin'), 'warn');
  };
  const icon: Record<Exclude<Role, 'patient'>, ReactNode> = { admin: <ShieldCheck size={14} />, receptionist: <Headset size={14} />, dentist: <Stethoscope size={14} /> };
  const groups = (['admin', 'receptionist', 'dentist'] as const).map((r) => ({ role: r, users: staff.filter((u) => u.role === r) }));

  return (
    <div className="min-h-screen bg-ink-950 text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(800px_500px_at_50%_-10%,rgba(122,35,140,0.55),transparent),radial-gradient(600px_400px_at_100%_100%,rgba(224,193,137,0.16),transparent)]" />
      <div className="absolute inset-0 opacity-[0.07] bg-[linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] bg-[size:48px_48px]" />
      <header className="relative flex items-center justify-between px-5 sm:px-10 h-20">
        <BrandMark dark />
        <div className="flex items-center gap-2 [&_button]:!bg-white/10 [&_button]:!text-white [&_button]:!ring-white/10"><LangSwitch /></div>
      </header>

      <main className="relative max-w-5xl mx-auto px-5 sm:px-10 pb-16 pt-4 grid lg:grid-cols-[1fr_1.1fr] gap-8 items-start">
        <section className="rounded-4xl bg-white/[0.06] ring-1 ring-white/10 backdrop-blur-xl p-7 animate-fade-up">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-full bg-gold-300/15 text-gold-200 ring-1 ring-gold-300/25 px-3 py-1"><Lock size={12} />{t('staffPortal')}</span>
          <h1 className="text-2xl font-bold mt-4">{t('staffLoginTitle')}</h1>
          <p className="text-sm text-white/60 mt-1">{t('staffLoginSub')}</p>
          <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
            <label className="block">
              <span className="text-xs text-white/60">{t('username')}</span>
              <input dir="ltr" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full h-12 rounded-2xl bg-white/10 ring-1 ring-white/10 px-4 font-en placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-brand-400" placeholder="tavakoli" />
            </label>
            <label className="block">
              <span className="text-xs text-white/60">{t('password')}</span>
              <input dir="ltr" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full h-12 rounded-2xl bg-white/10 ring-1 ring-white/10 px-4 font-en placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-brand-400" placeholder="••••••••" />
            </label>
            <Button className="w-full h-12" icon={<KeyRound size={16} />}>{t('signIn')}</Button>
          </form>
          <p className="text-[11px] text-white/40 mt-4">{t('demoPassword', { p: DEMO_PASSWORD })}</p>
        </section>

        <section className="rounded-4xl bg-white/[0.04] ring-1 ring-white/10 p-6 animate-fade-up" style={{ animationDelay: '80ms' }}>
          <p className="text-xs font-semibold text-white/50 mb-4">{t('demoStaff')}</p>
          <div className="space-y-5">
            {groups.map((g) => (
              <div key={g.role}>
                <p className="text-[11px] text-brand-300 font-semibold flex items-center gap-1.5 mb-2">{icon[g.role]}{roleLabel(g.role, lang)}</p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {g.users.map((u) => {
                    const spec = dentists.find((d) => d.id === u.id)?.specialty;
                    return (
                      <button key={u.id} onClick={() => login(u.id)} className="flex items-center gap-3 p-2.5 rounded-2xl bg-white/[0.04] ring-1 ring-white/10 hover:bg-white/10 hover:ring-brand-400/50 transition text-start">
                        <Avatar name={u.name} hue={u.avatarHue} size={34} />
                        <span className="min-w-0"><span className="block text-sm font-medium truncate">{L(u.name)}</span>{spec && <span className="block text-[10px] text-white/50 truncate">{L(spec)}</span>}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6"><ResetLink dark /></div>
        </section>
      </main>
    </div>
  );
}
