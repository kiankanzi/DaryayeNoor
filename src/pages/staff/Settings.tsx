import { useState } from 'react';
import { Settings as SettingsIcon, Save, Clock, Scale, Stethoscope, Building2 } from 'lucide-react';
import { useDB } from '../../data/store';
import { saveSettings } from '../../data/api';
import { useSession, useT } from '../../lib/session';
import { Button, Card, CardHeader, Field, Input, PageHeader, Toggle, toast } from '../../components/ui';
import { fmtMoney, fmtWeekday } from '../../lib/format';
import type { Settings } from '../../data/types';

const WEEK = [6, 0, 1, 2, 3, 4, 5]; // Saturday first

export function SettingsPage() {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const s0 = useDB((d) => d.settings);
  const [s, setS] = useState<Settings>(s0);
  const setHours = (day: number, patch: Partial<{ open: string; close: string }> | null) => {
    const others = s.hours.filter((h) => h.day !== day);
    const cur = s.hours.find((h) => h.day === day) ?? { day, open: '09:00', close: '17:00' };
    setS({ ...s, hours: patch === null ? others : [...others, { ...cur, ...patch }] });
  };
  const num = (k: keyof Pick<Settings, 'slotMinutes' | 'cancelWindowHours' | 'chatEscalationHours' | 'reminderHours' | 'recallMonths' | 'consultEscalationHours' | 'paymentWindowHours' | 'followUpChatHours'>, label: string) => (
    <Field label={label}><Input type="number" dir="ltr" min={0} value={s[k]} onChange={(e) => setS({ ...s, [k]: Number(e.target.value) })} /></Field>
  );
  const sample = new Date(2024, 0, 6); // a Saturday

  return (
    <div>
      <PageHeader title={t('settingsTitle')} icon={<SettingsIcon size={22} />} action={<Button icon={<Save size={16} />} onClick={() => { saveSettings(s, user!.id); toast(t('saved')); }}>{t('save')}</Button>} />
      <div className="grid xl:grid-cols-2 gap-5">
        <Card>
          <CardHeader title={t('hours')} icon={<Clock size={16} />} />
          <div className="px-5 pb-5 space-y-2">
            {WEEK.map((day) => {
              const h = s.hours.find((x) => x.day === day);
              const d = new Date(sample); d.setDate(sample.getDate() + ((day + 1) % 7));
              return (
                <div key={day} className="flex items-center gap-3 py-1.5">
                  <span className="w-24 text-sm font-medium">{fmtWeekday(d, lang, 'long')}</span>
                  <Toggle checked={!!h} onChange={(v) => setHours(day, v ? {} : null)} />
                  {h ? <>
                    <Input type="time" dir="ltr" value={h.open} onChange={(e) => setHours(day, { open: e.target.value })} className="!w-32" />
                    <span className="text-ink-400">—</span>
                    <Input type="time" dir="ltr" value={h.close} onChange={(e) => setHours(day, { close: e.target.value })} className="!w-32" />
                  </> : <span className="text-sm text-ink-400">{t('closed')}</span>}
                </div>
              );
            })}
          </div>
        </Card>
        <div className="space-y-5">
          <Card>
            <CardHeader title={t('rules')} icon={<Scale size={16} />} />
            <div className="px-5 pb-5 grid sm:grid-cols-2 gap-4">
              {num('slotMinutes', t('slotMinutes'))}
              {num('cancelWindowHours', t('cancelWindowH'))}
              {num('chatEscalationHours', t('chatEscH'))}
              {num('reminderHours', t('reminderH'))}
              {num('recallMonths', t('recallM'))}
              {num('consultEscalationHours', t('consultEscH'))}
              {num('paymentWindowHours', t('paymentWindowH'))}
              {num('followUpChatHours', t('followUpH'))}
              <Field label={t('phoneFeePct')}><Input type="number" dir="ltr" min={0} max={100} value={s.consultFeePct.phone} onChange={(e) => setS({ ...s, consultFeePct: { ...s.consultFeePct, phone: Number(e.target.value) } })} /></Field>
              <Field label={t('chatFeePct')}><Input type="number" dir="ltr" min={0} max={100} value={s.consultFeePct.chat} onChange={(e) => setS({ ...s, consultFeePct: { ...s.consultFeePct, chat: Number(e.target.value) } })} /></Field>
            </div>
          </Card>
          <Card>
            <CardHeader title={t('contact')} icon={<Building2 size={16} />} />
            <div className="px-5 pb-5 grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2"><Field label={t('address')}><Input value={L(s.address)} onChange={(e) => setS({ ...s, address: { ...s.address, [lang]: e.target.value } })} /></Field></div>
              <Field label={t('phone')}><Input dir="ltr" value={s.phones.join(' / ')} onChange={(e) => setS({ ...s, phones: e.target.value.split('/').map((x) => x.trim()) })} /></Field>
              <Field label="WhatsApp"><Input dir="ltr" value={s.whatsapp} onChange={(e) => setS({ ...s, whatsapp: e.target.value })} /></Field>
            </div>
          </Card>
        </div>
      </div>
      <Card className="mt-5">
        <CardHeader title={t('servicesPrices')} icon={<Stethoscope size={16} />} sub={t('priceSample')} />
        <div className="px-5 pb-5 overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-xs text-ink-500"><th className="text-start font-medium py-2">{t('stepReason')}</th><th className="text-start font-medium py-2">{t('duration')} ({t('minutes')})</th><th className="text-start font-medium py-2">{t('price')} ({lang === 'fa' ? 'تومان' : 'Toman'})</th><th /></tr></thead>
            <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
              {s.services.map((svc, i) => (
                <tr key={svc.id}>
                  <td className="py-2 pe-3 font-medium">{L(svc.name)}</td>
                  <td className="py-2 pe-3"><Input type="number" dir="ltr" step={15} min={15} value={svc.duration} className="!w-24" onChange={(e) => { const v = [...s.services]; v[i] = { ...svc, duration: Number(e.target.value) }; setS({ ...s, services: v }); }} /></td>
                  <td className="py-2 pe-3"><Input type="number" dir="ltr" step={50000} min={0} value={svc.price} className="!w-40" onChange={(e) => { const v = [...s.services]; v[i] = { ...svc, price: Number(e.target.value) }; setS({ ...s, services: v }); }} /></td>
                  <td className="py-2 text-xs text-ink-500 whitespace-nowrap">{fmtMoney(svc.price, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
