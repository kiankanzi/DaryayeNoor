import { useState } from 'react';
import { ShieldCheck, Plus, Search, Pencil, Check, Minus, LogIn } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDB, uid } from '../../data/store';
import { saveUser } from '../../data/api';
import { useSession, useT } from '../../lib/session';
import { Avatar, Badge, Button, Card, CardHeader, Field, Input, Modal, PageHeader, Select, Tabs, Toggle, cx, toast } from '../../components/ui';
import { normalizeText, toDigits } from '../../lib/format';
import { roleLabel } from '../../lib/i18n';
import type { Role, User } from '../../data/types';

const ROLES: Role[] = ['patient', 'dentist', 'receptionist', 'admin'];

// What each role can do — shown to admins; the real API must enforce the same rules.
const MATRIX: { fa: string; en: string; roles: Role[] }[] = [
  { fa: 'نوبت‌گیری و پرونده خود', en: 'Book & view own records', roles: ['patient'] },
  { fa: 'تأیید/رد درخواست نوبت', en: 'Approve / decline bookings', roles: ['receptionist', 'admin', 'dentist'] },
  { fa: 'ویرایش چارت دندان و طرح درمان', en: 'Edit dental chart & plans', roles: ['dentist', 'admin'] },
  { fa: 'گفتگو با بیماران', en: 'Chat with patients', roles: ['dentist', 'receptionist', 'admin'] },
  { fa: 'امور مالی و صورتحساب', en: 'Billing & invoices', roles: ['receptionist', 'admin'] },
  { fa: 'مدیریت کاربران و نقش‌ها', en: 'Manage users & roles', roles: ['admin'] },
  { fa: 'پایگاه دانش دستیار و تنظیمات', en: 'Assistant knowledge base & settings', roles: ['admin'] },
  { fa: 'ارجاع بیمار به متخصص', en: 'Refer patients to specialists', roles: ['dentist', 'admin'] },
  { fa: 'ویرایش طرح درمان خود', en: 'Edit own treatment plans', roles: ['dentist', 'admin'] },
  { fa: 'تعیین برآورد هزینه و زمان نوبت', en: 'Set booking price & time estimates', roles: ['receptionist', 'dentist', 'admin'] },
  { fa: 'ورود به جای هر کاربر و تغییر از طرف او', en: 'Act as any user and change data on their behalf', roles: ['admin'] },
];

export function UsersAdmin() {
  const { t, L, lang } = useT();
  const { user: me, actAs } = useSession();
  const navigate = useNavigate();
  const db = useDB((d) => d);
  const [role, setRole] = useState<Role | 'all'>('all');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<User | null>(null);
  const list = db.users.filter((u) => (role === 'all' || u.role === role) && (!q || normalizeText(u.name.fa + ' ' + u.name.en + ' ' + u.phone).includes(normalizeText(q))));
  const blank = (): User => ({ id: uid('u'), role: 'patient', name: { fa: '', en: '' }, phone: '', active: true, avatarHue: Math.floor(Math.random() * 360), createdAt: new Date().toISOString() });

  return (
    <div>
      <PageHeader title={t('usersTitle')} icon={<ShieldCheck size={22} />} action={<Button icon={<Plus size={16} />} onClick={() => setEditing(blank())}>{t('newUser')}</Button>} />
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <Tabs value={role} onChange={setRole} items={[{ value: 'all', label: t('all'), count: db.users.length }, ...ROLES.map((r) => ({ value: r, label: roleLabel(r, lang), count: db.users.filter((u) => u.role === r).length }))]} />
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search size={16} className="absolute top-1/2 -translate-y-1/2 start-3 text-ink-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} className="ps-9" />
        </div>
      </div>
      <div className="grid xl:grid-cols-[1.6fr_1fr] gap-5 items-start">
        <Card className="divide-y divide-ink-100 dark:divide-ink-800">
          {list.map((u) => (
            <div key={u.id} className={cx('flex items-center gap-3 p-4', !u.active && 'opacity-50')}>
              <Avatar name={u.name} hue={u.avatarHue} size={40} />
              <span className="flex-1 min-w-0">
                <span className="block font-medium truncate">{L(u.name)}</span>
                <span className="block text-xs text-ink-500" dir="ltr">{toDigits(u.phone, lang)}{u.email && ` · ${u.email}`}</span>
              </span>
              <Badge tone={u.role === 'admin' ? 'rose' : u.role === 'dentist' ? 'brand' : u.role === 'receptionist' ? 'blue' : 'slate'}>{roleLabel(u.role, lang)}</Badge>
              {!u.active && <Badge tone="slate">{t('inactive')}</Badge>}
              {u.id !== me!.id && u.active && u.role !== 'admin' && (
                <Button size="sm" variant="ghost" icon={<LogIn size={14} />} title={t('actAs')} onClick={() => { actAs(u.id); navigate(u.role === 'patient' ? '/' : '/admin'); }}>
                  <span className="hidden sm:inline">{t('actAs')}</span>
                </Button>
              )}
              <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={() => setEditing(u)}>{t('edit')}</Button>
            </div>
          ))}
        </Card>
        <Card>
          <CardHeader title={t('permissions')} />
          <div className="px-5 pb-5 overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr><th />{ROLES.map((r) => <th key={r} className="p-2 font-medium text-ink-500">{roleLabel(r, lang)}</th>)}</tr></thead>
              <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
                {MATRIX.map((m) => (
                  <tr key={m.en}><td className="py-2.5 pe-2">{L(m)}</td>
                    {ROLES.map((r) => <td key={r} className="text-center">{m.roles.includes(r) ? <Check size={15} className="inline text-emerald-500" /> : <Minus size={15} className="inline text-ink-300" />}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
      {editing && <UserModal u={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function UserModal({ u: u0, onClose }: { u: User; onClose: () => void }) {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const [u, setU] = useState<User>(u0);
  const [primary, setPrimary] = useState(db.patients.find((p) => p.id === u0.id)?.primaryDentistId ?? db.dentists[0]?.id);
  const [specialty, setSpecialty] = useState('');
  const isNew = !db.users.some((x) => x.id === u0.id);
  const self = u0.id === user!.id;
  const valid = u.name.fa.trim() && u.phone.trim();
  return (
    <Modal open onClose={onClose} title={isNew ? t('newUser') : L(u0.name)}
      footer={<Button disabled={!valid} onClick={() => { saveUser({ ...u, name: { fa: u.name.fa, en: u.name.en || u.name.fa } }, user!.id, { primaryDentistId: primary, specialty: specialty ? { fa: specialty, en: specialty } : undefined }); toast(t('saved')); onClose(); }}>{t('save')}</Button>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label={t('nameFa')}><Input value={u.name.fa} onChange={(e) => setU({ ...u, name: { ...u.name, fa: e.target.value } })} /></Field>
        <Field label={t('nameEn')}><Input dir="ltr" value={u.name.en} onChange={(e) => setU({ ...u, name: { ...u.name, en: e.target.value } })} /></Field>
        <Field label={t('phone')}><Input dir="ltr" value={u.phone} onChange={(e) => setU({ ...u, phone: e.target.value })} /></Field>
        <Field label={t('email')}><Input dir="ltr" type="email" value={u.email ?? ''} onChange={(e) => setU({ ...u, email: e.target.value })} /></Field>
        <Field label={t('role')}>
          <Select value={u.role} disabled={!isNew} onChange={(e) => setU({ ...u, role: e.target.value as Role })}>{ROLES.map((r) => <option key={r} value={r}>{roleLabel(r, lang)}</option>)}</Select>
        </Field>
        {u.role === 'patient' && (
          <Field label={t('primaryDentist')}>
            <Select value={primary} onChange={(e) => setPrimary(e.target.value)}>{db.dentists.map((d) => <option key={d.id} value={d.id}>{L(db.users.find((x) => x.id === d.id)?.name)}</option>)}</Select>
          </Field>
        )}
        {u.role === 'dentist' && isNew && <Field label={lang === 'fa' ? 'تخصص' : 'Specialty'}><Input value={specialty} onChange={(e) => setSpecialty(e.target.value)} /></Field>}
        <div className="sm:col-span-2 flex items-center justify-between rounded-2xl bg-ink-50 dark:bg-ink-800 p-3">
          <Toggle checked={u.active} onChange={(v) => !self && setU({ ...u, active: v })} label={u.active ? t('active') : t('inactive')} />
          {self && <span className="text-xs text-ink-500">{lang === 'fa' ? 'حساب خودتان را نمی‌توانید غیرفعال کنید.' : 'You can’t deactivate your own account.'}</span>}
        </div>
      </div>
    </Modal>
  );
}
