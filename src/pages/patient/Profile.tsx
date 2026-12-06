import { useState } from 'react';
import { UserRound, Save, ShieldCheck, Users2, Bell, HeartPulse, Phone } from 'lucide-react';
import { useDB } from '../../data/store';
import { updateProfile } from '../../data/api';
import { usePatientId, useSession, useT } from '../../lib/session';
import { Avatar, Button, Card, CardHeader, Field, Input, PageHeader, Select, Toggle, toast } from '../../components/ui';
import { CareTeamCard } from '../../components/CareTeam';
import { ageFrom, fmtDate, toDigits } from '../../lib/format';
import type { Patient, User } from '../../data/types';

export function Profile({ patientId: forced, staffView }: { patientId?: string; staffView?: boolean } = {}) {
  const self = usePatientId();
  const pid = forced ?? self;
  const { user, setSubjectId } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const u0 = db.users.find((u) => u.id === pid)!;
  const p0 = db.patients.find((p) => p.id === pid)!;
  const [u, setU] = useState<User>(u0);
  const [p, setP] = useState<Patient>(p0);
  const list = (l: { fa: string; en: string }[]) => l.map((x) => L(x)).join('، ');
  const parse = (s: string) => s.split(/[،,]/).map((x) => x.trim()).filter(Boolean).map((x) => ({ fa: x, en: x }));
  const [allergies, setAllergies] = useState(list(p0.allergies));
  const [meds, setMeds] = useState(list(p0.medications));
  const [conds, setConds] = useState(list(p0.conditions));
  const family = staffView ? [] : (db.patients.find((x) => x.id === user!.id)?.guardianOf ?? []).map((id) => db.users.find((x) => x.id === id)!).filter(Boolean);

  const save = () => {
    updateProfile(pid, { name: u.name, phone: u.phone, email: u.email }, { ...p, allergies: parse(allergies), medications: parse(meds), conditions: parse(conds) }, user!.id);
    toast(t('saved'));
  };

  return (
    <div>
      {staffView ? <div className="flex justify-end mb-4"><Button icon={<Save size={16} />} onClick={save}>{t('save')}</Button></div>
        : <PageHeader title={t('profileTitle')} icon={<UserRound size={22} />} action={<Button icon={<Save size={16} />} onClick={save}>{t('save')}</Button>} />}
      <div className="grid lg:grid-cols-[320px_1fr] gap-5">
        <div className="space-y-5">
          <Card className="p-6 text-center">
            <Avatar name={u0.name} hue={u0.avatarHue} size={88} className="mx-auto shadow-glow" />
            <p className="font-bold text-lg mt-3">{L(u0.name)}</p>
            <p className="text-sm text-ink-500">{toDigits(ageFrom(p0.birthDate), lang)} {t('years')} · <span dir="ltr">{toDigits(u0.phone, lang)}</span></p>
          </Card>
          {!staffView && <CareTeamCard patientId={pid} />}
          {family.length > 0 && (
            <Card>
              <CardHeader title={t('family')} icon={<Users2 size={16} />} />
              <div className="px-5 pb-5 space-y-2">
                {family.map((f) => (
                  <div key={f.id} className="flex items-center gap-3 p-2 rounded-2xl hover:bg-ink-50 dark:hover:bg-ink-800">
                    <Avatar name={f.name} hue={f.avatarHue} size={36} />
                    <span className="flex-1 text-sm font-medium">{L(f.name)}</span>
                    <Button size="sm" variant="soft" onClick={() => { setSubjectId(f.id); window.scrollTo(0, 0); }}>{t('manageAs')}</Button>
                  </div>
                ))}
              </div>
            </Card>
          )}
          <Card>
            <CardHeader title={t('security')} icon={<ShieldCheck size={16} />} />
            <div className="px-5 pb-5 text-sm text-ink-500">{t('otpNote')}</div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title={t('personal')} icon={<UserRound size={16} />} />
            <div className="px-5 pb-5 grid sm:grid-cols-2 gap-4">
              <Field label={t('nameFa')}><Input value={u.name.fa} onChange={(e) => setU({ ...u, name: { ...u.name, fa: e.target.value } })} /></Field>
              <Field label={t('nameEn')}><Input dir="ltr" value={u.name.en} onChange={(e) => setU({ ...u, name: { ...u.name, en: e.target.value } })} /></Field>
              <Field label={t('birthDate')} hint={fmtDate(p.birthDate, lang)}><Input type="date" dir="ltr" value={p.birthDate} onChange={(e) => setP({ ...p, birthDate: e.target.value })} /></Field>
              <Field label={t('nationalId')}><Input dir="ltr" value={p.nationalId ? '••••••' + p.nationalId.slice(-4) : ''} readOnly /></Field>
            </div>
          </Card>
          <Card>
            <CardHeader title={t('contact')} icon={<Phone size={16} />} />
            <div className="px-5 pb-5 grid sm:grid-cols-2 gap-4">
              <Field label={t('phone')}><Input dir="ltr" value={u.phone} onChange={(e) => setU({ ...u, phone: e.target.value })} /></Field>
              <Field label={t('email')}><Input dir="ltr" type="email" value={u.email ?? ''} onChange={(e) => setU({ ...u, email: e.target.value })} /></Field>
              <Field label={t('address')}><Input value={L(p.address)} onChange={(e) => setP({ ...p, address: { ...p.address, [lang]: e.target.value } })} /></Field>
              <Field label={t('emergencyContact')}>
                <div className="flex gap-2"><Input value={p.emergencyContact.name} onChange={(e) => setP({ ...p, emergencyContact: { ...p.emergencyContact, name: e.target.value } })} /><Input dir="ltr" value={p.emergencyContact.phone} onChange={(e) => setP({ ...p, emergencyContact: { ...p.emergencyContact, phone: e.target.value } })} /></div>
              </Field>
            </div>
          </Card>
          <Card>
            <CardHeader title={`${t('medical')} · ${t('insurance')}`} icon={<HeartPulse size={16} />} />
            <div className="px-5 pb-5 grid sm:grid-cols-2 gap-4">
              <Field label={t('allergies')}><Input value={allergies} onChange={(e) => setAllergies(e.target.value)} /></Field>
              <Field label={t('medications')}><Input value={meds} onChange={(e) => setMeds(e.target.value)} /></Field>
              <Field label={t('conditions')}><Input value={conds} onChange={(e) => setConds(e.target.value)} /></Field>
              <Field label={t('primaryIns')}>
                <Select value={p.insurance.primary} onChange={(e) => setP({ ...p, insurance: { ...p.insurance, primary: e.target.value } })}>
                  {['تأمین اجتماعی', 'خدمات درمانی', 'نیروهای مسلح', 'ندارد'].map((x) => <option key={x}>{x}</option>)}
                </Select>
              </Field>
              <Field label={t('suppIns')}><Input value={p.insurance.supplementary ?? ''} onChange={(e) => setP({ ...p, insurance: { ...p.insurance, supplementary: e.target.value } })} /></Field>
              <Field label={t('insNumber')}><Input dir="ltr" value={p.insurance.number ?? ''} onChange={(e) => setP({ ...p, insurance: { ...p.insurance, number: e.target.value } })} /></Field>
            </div>
          </Card>
          <Card>
            <CardHeader title={t('notifPrefs')} icon={<Bell size={16} />} />
            <div className="px-5 pb-5 flex flex-wrap gap-6">
              <Toggle checked={p.notify.sms} onChange={(v) => setP({ ...p, notify: { ...p.notify, sms: v } })} label={t('sms')} />
              <Toggle checked={p.notify.email} onChange={(v) => setP({ ...p, notify: { ...p.notify, email: v } })} label={t('email')} />
              <Toggle checked={p.notify.push} onChange={(v) => setP({ ...p, notify: { ...p.notify, push: v } })} label={t('push')} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
