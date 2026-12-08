import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Users, Search, AlertTriangle, Phone, ShieldCheck, CalendarClock, FileSignature, ArrowRight, ArrowLeft, MessageSquarePlus, Pill, HeartPulse, LogIn } from 'lucide-react';
import { useDB } from '../../data/store';
import { useSession, useT } from '../../lib/session';
import { Avatar, Badge, Button, Card, CardHeader, Empty, Input, PageHeader, Tabs, Toggle } from '../../components/ui';
import { ApptRow } from '../../components/appointments';
import { DentalChart } from '../../components/teeth/DentalChart';
import { Records } from '../patient/Records';
import { Plans } from '../patient/Plans';
import { PatientBilling } from './Billing';
import { Profile } from '../patient/Profile';
import { CareTeamCard } from '../../components/CareTeam';
import { ageFrom, fmtDate, fmtMoney, normalizeText, toDigits } from '../../lib/format';
import { on } from '../../lib/features';

export function PatientsList() {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const [q, setQ] = useState('');
  const [onlyMine, setOnlyMine] = useState(user!.role === 'dentist');
  const rows = useMemo(() => db.patients.map((p) => {
    const u = db.users.find((x) => x.id === p.id)!;
    const visits = db.appointments.filter((a) => a.patientId === p.id);
    const last = visits.filter((a) => a.status === 'completed').sort((a, b) => b.start.localeCompare(a.start))[0];
    const next = visits.filter((a) => ['confirmed', 'requested'].includes(a.status) && new Date(a.start).getTime() > Date.now()).sort((a, b) => a.start.localeCompare(b.start))[0];
    const balance = db.installments.filter((i) => i.patientId === p.id && i.status !== 'paid').reduce((s, i) => s + i.amount, 0);
    return { p, u, last, next, balance };
  }).filter((r) => r.u && (!onlyMine || r.p.careTeam.includes(user!.id)))
    .filter((r) => !q || normalizeText(r.u.name.fa + ' ' + r.u.name.en).includes(normalizeText(q)) || r.u.phone.replace(/\s/g, '').includes(q.replace(/\s/g, ''))),
  [db, q, onlyMine, user]);

  return (
    <div>
      <PageHeader title={t('patientsTitle')} icon={<Users size={22} />} />
      <div className="flex flex-wrap items-center gap-4 mb-5">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search size={16} className="absolute top-1/2 -translate-y-1/2 start-3 text-ink-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchPatients')} className="ps-9" />
        </div>
        {user!.role === 'dentist' && <Toggle checked={onlyMine} onChange={setOnlyMine} label={t('myPatients')} />}
      </div>
      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-ink-500 text-xs border-b border-ink-100 dark:border-ink-800">
            <th className="text-start font-medium p-4">{t('patient')}</th><th className="text-start font-medium p-4">{t('careTeam')}</th>
            <th className="text-start font-medium p-4">{t('lastVisit')}</th><th className="text-start font-medium p-4">{t('nextAppt')}</th><th className="text-start font-medium p-4">{t('balanceDue')}</th>
          </tr></thead>
          <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
            {rows.length === 0 && <tr><td colSpan={5}><Empty /></td></tr>}
            {rows.map(({ p, u, last, next, balance }) => (
              <tr key={p.id} className="hover:bg-ink-50/60 dark:hover:bg-ink-800/40">
                <td className="p-4">
                  <Link to={`/admin/patients/${p.id}`} className="flex items-center gap-3">
                    <Avatar name={u.name} hue={u.avatarHue} size={36} />
                    <span><span className="block font-semibold hover:text-brand-600">{L(u.name)}</span><span className="block text-xs text-ink-500" dir="ltr">{toDigits(u.phone, lang)}</span></span>
                    {p.allergies.length > 0 && <AlertTriangle size={14} className="text-rose-500" aria-label={t('allergies')} />}
                  </Link>
                </td>
                <td className="p-4">
                  <span className="flex -space-x-2 rtl:space-x-reverse">
                    {p.careTeam.slice(0, 4).map((id) => { const d = db.users.find((x) => x.id === id); return d ? <span key={id} title={L(d.name)}><Avatar name={d.name} hue={d.avatarHue} size={28} className="ring-2 ring-white dark:ring-ink-900" /></span> : null; })}
                    {p.careTeam.length > 4 && <span className="h-7 w-7 rounded-full grid place-items-center text-[10px] bg-ink-100 dark:bg-ink-800 ring-2 ring-white dark:ring-ink-900">+{toDigits(p.careTeam.length - 4, lang)}</span>}
                  </span>
                </td>
                <td className="p-4 text-ink-500 whitespace-nowrap">{last ? fmtDate(last.start, lang) : '—'}</td>
                <td className="p-4 whitespace-nowrap">{next ? <Badge tone={next.status === 'requested' ? 'amber' : 'brand'}>{fmtDate(next.start, lang)}</Badge> : '—'}</td>
                <td className="p-4 tabular-nums whitespace-nowrap">{balance ? <span className="font-semibold text-amber-700 dark:text-amber-300">{fmtMoney(balance, lang)}</span> : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

export function PatientDetail() {
  const { id } = useParams();
  const { user, actAs } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const navigate = useNavigate();
  const [tab, setTab] = useState<'overview' | 'chart' | 'records' | 'plans' | 'billing' | 'profile'>('overview');
  const u = db.users.find((x) => x.id === id);
  const p = db.patients.find((x) => x.id === id);
  if (!u || !p) return <Card><Empty /></Card>;
  const Back = lang === 'fa' ? ArrowRight : ArrowLeft;
  const appts = db.appointments.filter((a) => a.patientId === p.id).sort((a, b) => b.start.localeCompare(a.start));
  const upcoming = appts.filter((a) => new Date(a.start).getTime() > Date.now() && ['confirmed', 'requested'].includes(a.status)).reverse();
  const forms = db.forms.filter((f) => f.patientId === p.id).sort((a, b) => b.at.localeCompare(a.at));
  const guardian = db.patients.find((x) => x.guardianOf?.includes(p.id));
  const canBill = user!.role !== 'dentist';
  const canEditChart = user!.role === 'admin' || (user!.role === 'dentist' && p.careTeam.includes(user!.id));
  const canEditProfile = user!.role === 'admin' || user!.role === 'receptionist';

  return (
    <div>
      <Link to="/admin/patients" className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-brand-600 mb-3"><Back size={16} />{t('patientsTitle')}</Link>
      <Card className="p-5 mb-5 bg-gradient-to-l from-brand-50 to-white dark:from-brand-900/20 dark:to-ink-900">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={u.name} hue={u.avatarHue} size={64} className="shadow-glow" />
          <div className="flex-1 min-w-[200px]">
            <h1 className="text-xl font-bold">{L(u.name)}</h1>
            <p className="text-sm text-ink-500 mt-0.5">{toDigits(ageFrom(p.birthDate), lang)} {t('years')} · <span dir="ltr">{toDigits(u.phone, lang)}</span> · {t('primaryDentist')}: {L(db.users.find((x) => x.id === p.primaryDentistId)?.name)}{p.careTeam.length > 1 && <> · {t('careTeam')}: {toDigits(p.careTeam.length, lang)}</>}</p>
            {guardian && <p className="text-xs text-ink-500 mt-1">{t('family')}: {L(db.users.find((x) => x.id === guardian.id)?.name)}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {p.allergies.map((a, i) => <Badge key={i} tone="rose"><AlertTriangle size={11} />{L(a)}</Badge>)}
            {p.conditions.map((a, i) => <Badge key={i} tone="amber">{L(a)}</Badge>)}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/inbox"><Button variant="secondary" size="sm" icon={<MessageSquarePlus size={14} />}>{t('nav_inbox')}</Button></Link>
            {user!.role === 'admin' && <Button variant="soft" size="sm" icon={<LogIn size={14} />} onClick={() => { actAs(p.id); navigate('/'); }}>{t('openPortalAs')}</Button>}
          </div>
        </div>
      </Card>
      <Tabs className="mb-5" value={tab} onChange={setTab} items={[
        { value: 'overview', label: t('overview') }, { value: 'chart', label: t('openChart') }, ...(on('records') ? [{ value: 'records' as const, label: t('nav_records') }] : []),
        { value: 'plans', label: t('nav_plans') }, ...(canBill && on('payments') ? [{ value: 'billing' as const, label: t('nav_billing') }] : []),
        ...(canEditProfile ? [{ value: 'profile' as const, label: t('editProfile') }] : []),
      ]} />

      {tab === 'overview' && (
        <div className="grid lg:grid-cols-[1.3fr_1fr] gap-5">
          <Card>
            <CardHeader title={t('nav_appointments')} icon={<CalendarClock size={16} />} />
            <div className="divide-y divide-ink-100 dark:divide-ink-800 px-1">
              {appts.length === 0 && <Empty />}
              {[...upcoming, ...appts.filter((a) => !upcoming.includes(a))].slice(0, 8).map((a) => <ApptRow key={a.id} a={a} />)}
            </div>
          </Card>
          <div className="space-y-5">
            <CareTeamCard patientId={p.id} staff />
            <Card>
              <CardHeader title={t('medical')} icon={<HeartPulse size={16} />} />
              <dl className="px-5 pb-5 space-y-3 text-sm">
                <div><dt className="text-xs text-ink-500">{t('allergies')}</dt><dd>{p.allergies.map((x) => L(x)).join('، ') || t('none')}</dd></div>
                <div><dt className="text-xs text-ink-500 flex items-center gap-1"><Pill size={12} />{t('medications')}</dt><dd>{p.medications.map((x) => L(x)).join('، ') || t('none')}</dd></div>
                <div><dt className="text-xs text-ink-500">{t('conditions')}</dt><dd>{p.conditions.map((x) => L(x)).join('، ') || t('none')}</dd></div>
              </dl>
            </Card>
            <Card>
              <CardHeader title={t('contact')} icon={<Phone size={16} />} />
              <dl className="px-5 pb-5 space-y-3 text-sm">
                <div><dt className="text-xs text-ink-500">{t('address')}</dt><dd>{L(p.address) || '—'}</dd></div>
                <div><dt className="text-xs text-ink-500">{t('emergencyContact')}</dt><dd>{p.emergencyContact.name || '—'} <span dir="ltr">{toDigits(p.emergencyContact.phone, lang)}</span></dd></div>
                <div><dt className="text-xs text-ink-500 flex items-center gap-1"><ShieldCheck size={12} />{t('insurance')}</dt><dd>{p.insurance.primary || '—'}{p.insurance.supplementary && ` · ${p.insurance.supplementary}`}</dd></div>
              </dl>
            </Card>
            {on('forms') && <Card>
              <CardHeader title={t('nav_forms')} icon={<FileSignature size={16} />} />
              <div className="px-5 pb-5 space-y-2">
                {forms.length === 0 && <p className="text-sm text-amber-700 dark:text-amber-300">{lang === 'fa' ? 'فرم سوابق پزشکی تکمیل نشده است.' : 'Medical history form not completed.'}</p>}
                {forms.map((f) => <div key={f.id} className="flex items-center justify-between text-sm"><span>{L(f.title)}</span><span className="text-xs text-ink-500">{fmtDate(f.at, lang)}</span></div>)}
              </div>
            </Card>}
          </div>
        </div>
      )}
      {tab === 'chart' && <DentalChart patientId={p.id} editable={canEditChart} />}
      {tab === 'records' && <Records patientId={p.id} staffView />}
      {tab === 'plans' && <Plans patientId={p.id} staffView />}
      {tab === 'billing' && canBill && <PatientBilling patientId={p.id} />}
      {tab === 'profile' && canEditProfile && <Profile key={p.id} patientId={p.id} staffView />}
    </div>
  );
}
