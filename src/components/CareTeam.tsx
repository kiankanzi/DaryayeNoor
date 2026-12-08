import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Users2, Share2, CalendarPlus, Pencil, AlertTriangle } from 'lucide-react';
import { useDB } from '../data/store';
import { createReferral, setCareTeam } from '../data/api';
import { useSession, useT } from '../lib/session';
import { Avatar, Badge, Button, Card, CardHeader, Field, Input, Modal, Select, Textarea, toast } from './ui';
import { fmtDate, toDigits } from '../lib/format';
import type { Referral } from '../data/types';
import { on } from '../lib/features';

/** The dentists treating a patient, plus referrals in and out. Used on the patient profile and the staff patient record. */
export function CareTeamCard({ patientId, staff }: { patientId: string; staff?: boolean }) {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const patient = db.patients.find((p) => p.id === patientId);
  const [referring, setReferring] = useState(false);
  const [editing, setEditing] = useState(false);
  if (!patient) return null;
  const team = patient.careTeam.map((id) => ({ u: db.users.find((u) => u.id === id), d: db.dentists.find((d) => d.id === id) })).filter((x) => x.u && x.d);
  const refs = db.referrals.filter((r) => r.patientId === patientId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const isAdmin = user?.role === 'admin';
  const canRefer = on('referrals') && staff && (isAdmin || (user?.role === 'dentist' && patient.careTeam.includes(user.id)));

  return (
    <Card>
      <CardHeader title={t('careTeam')} icon={<Users2 size={16} />} action={staff && (
        <div className="flex gap-1.5">
          {isAdmin && <Button size="sm" variant="ghost" icon={<Pencil size={13} />} onClick={() => setEditing(true)}>{t('edit')}</Button>}
          {canRefer && <Button size="sm" variant="soft" icon={<Share2 size={13} />} onClick={() => setReferring(true)}>{t('refer')}</Button>}
        </div>
      )} />
      <div className="px-5 pb-5 space-y-2">
        {team.map(({ u, d }) => (
          <div key={u!.id} className="flex items-center gap-3 p-2 rounded-2xl hover:bg-ink-50 dark:hover:bg-ink-800/60">
            <Avatar name={u!.name} hue={u!.avatarHue} size={36} />
            <span className="flex-1 min-w-0">
              <span className="flex items-center gap-2 text-sm font-medium">{L(u!.name)}{u!.id === patient.primaryDentistId && <Badge tone="brand">{t('primaryBadge')}</Badge>}</span>
              <span className="block text-[11px] text-ink-500 truncate">{L(d!.specialty)}</span>
            </span>
            {!staff && <Link to={`/book?dentist=${u!.id}`} title={t('bookWith')} className="p-2 rounded-xl text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/30"><CalendarPlus size={16} /></Link>}
          </div>
        ))}
        {on('referrals') && refs.length > 0 && (
          <div className="pt-3 mt-2 border-t border-ink-100 dark:border-ink-800">
            <p className="text-[11px] font-semibold text-ink-400 mb-2">{t('referrals')}</p>
            <div className="space-y-2">
              {refs.map((r) => <ReferralLine key={r.id} r={r} />)}
            </div>
          </div>
        )}
        <p className="sr-only">{toDigits(team.length, lang)}</p>
      </div>
      {referring && <ReferModal patientId={patientId} onClose={() => setReferring(false)} />}
      {editing && <EditTeamModal patientId={patientId} onClose={() => setEditing(false)} />}
    </Card>
  );
}

function ReferralLine({ r }: { r: Referral }) {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const from = db.users.find((u) => u.id === r.fromId), to = db.users.find((u) => u.id === r.toId);
  return (
    <div className="rounded-2xl bg-ink-50 dark:bg-ink-800/60 p-3 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <span>{L(from?.name)}</span><span className="text-ink-400">{lang === 'fa' ? '←' : '→'}</span><b>{L(to?.name)}</b>
        <Badge tone={r.status === 'pending' ? 'amber' : r.status === 'accepted' ? 'green' : 'slate'} className="ms-auto">{t(`ref_${r.status}`)}</Badge>
      </div>
      <p className="mt-1 text-ink-600 dark:text-ink-300">{r.reason}</p>
      <p className="mt-1 text-ink-400">{fmtDate(r.createdAt, lang)}{r.priority === 'urgent' && <> · <span className="text-rose-600">{t('urgent')}</span></>}</p>
    </div>
  );
}

function ReferModal({ patientId, onClose }: { patientId: string; onClose: () => void }) {
  const { user } = useSession();
  const { t, L } = useT();
  const db = useDB((d) => d);
  const patient = db.patients.find((p) => p.id === patientId)!;
  const isAdmin = user!.role === 'admin';
  const [fromId, setFromId] = useState(isAdmin ? patient.primaryDentistId : user!.id);
  const options = db.dentists.filter((d) => d.id !== fromId);
  const [toId, setToId] = useState(options.find((d) => !patient.careTeam.includes(d.id))?.id ?? options[0].id);
  const [reason, setReason] = useState('');
  const [teeth, setTeeth] = useState('');
  const [priority, setPriority] = useState<Referral['priority']>('routine');
  const name = (id: string) => L(db.users.find((u) => u.id === id)?.name);
  const save = () => {
    const nums = teeth.split(/[^\d]+/).map(Number).filter((n) => n >= 11 && n <= 85);
    createReferral({ patientId, fromId, toId, reason: reason.trim(), teeth: nums.length ? nums : undefined, priority });
    toast(t('referralSent')); onClose();
  };
  return (
    <Modal open onClose={onClose} title={t('refer')} footer={<Button disabled={!reason.trim()} icon={<Share2 size={16} />} onClick={save}>{t('send')}</Button>}>
      <div className="space-y-4">
        {isAdmin && (
          <Field label={t('referFrom')}><Select value={fromId} onChange={(e) => setFromId(e.target.value)}>{patient.careTeam.map((id) => <option key={id} value={id}>{name(id)}</option>)}</Select></Field>
        )}
        <Field label={t('referTo')}>
          <Select value={toId} onChange={(e) => setToId(e.target.value)}>
            {options.map((d) => <option key={d.id} value={d.id}>{name(d.id)} — {L(d.specialty)}{patient.careTeam.includes(d.id) ? ` (${t('careTeam')})` : ''}</option>)}
          </Select>
        </Field>
        <Field label={t('referReason')}><Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={<>{t('teeth')} <span className="text-ink-400">({t('optional')})</span></>}><Input dir="ltr" value={teeth} placeholder="36, 37" onChange={(e) => setTeeth(e.target.value)} /></Field>
          <Field label={t('priority')}>
            <Select value={priority} onChange={(e) => setPriority(e.target.value as Referral['priority'])}>
              <option value="routine">{t('routine')}</option><option value="urgent">{t('urgent')}</option>
            </Select>
          </Field>
        </div>
        {priority === 'urgent' && <p className="text-xs text-rose-600 flex items-center gap-1"><AlertTriangle size={12} />{t('urgent')}</p>}
      </div>
    </Modal>
  );
}

function EditTeamModal({ patientId, onClose }: { patientId: string; onClose: () => void }) {
  const { user } = useSession();
  const { t, L } = useT();
  const db = useDB((d) => d);
  const patient = db.patients.find((p) => p.id === patientId)!;
  const [ids, setIds] = useState<string[]>(patient.careTeam);
  const [primary, setPrimary] = useState(patient.primaryDentistId);
  return (
    <Modal open onClose={onClose} title={t('editCareTeam')}
      footer={<Button onClick={() => { setCareTeam(patientId, ids, primary, user!.id); toast(t('saved')); onClose(); }}>{t('save')}</Button>}>
      <div className="space-y-2">
        {db.dentists.map((d) => {
          const u = db.users.find((x) => x.id === d.id)!;
          const on = ids.includes(d.id) || d.id === primary;
          return (
            <label key={d.id} className="flex items-center gap-3 p-2 rounded-2xl hover:bg-ink-50 dark:hover:bg-ink-800 cursor-pointer">
              <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={on} disabled={d.id === primary}
                onChange={(e) => setIds(e.target.checked ? [...ids, d.id] : ids.filter((x) => x !== d.id))} />
              <Avatar name={u.name} hue={u.avatarHue} size={30} />
              <span className="flex-1 min-w-0 text-sm"><span className="block font-medium">{L(u.name)}</span><span className="block text-[11px] text-ink-500 truncate">{L(d.specialty)}</span></span>
              <input type="radio" name="primary" className="accent-brand-600" checked={primary === d.id} onChange={() => { setPrimary(d.id); if (!ids.includes(d.id)) setIds([...ids, d.id]); }} aria-label={t('primaryBadge')} />
              <span className="text-[11px] text-ink-400 w-10">{t('primaryBadge')}</span>
            </label>
          );
        })}
      </div>
    </Modal>
  );
}
