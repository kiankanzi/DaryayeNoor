import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Receipt, Plus, CircleDollarSign, AlertTriangle, CheckCircle2, Wallet, Download } from 'lucide-react';
import { useDB } from '../../data/store';
import { createInstallment, recordPayment } from '../../data/api';
import { useSession, useT } from '../../lib/session';
import { Avatar, Badge, Button, Card, CardHeader, Empty, Field, Input, Modal, PageHeader, Select, Stat, Tabs, cx, toast } from '../../components/ui';
import { addDays, download, fmtDate, fmtMoney, fmtMoneyShort, relTime } from '../../lib/format';
import { txMethodLabel } from '../../lib/i18n';
import { toCsv } from './util';
import type { Installment, TxMethod } from '../../data/types';

export function Billing() {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const [tab, setTab] = useState<'due' | 'tx'>('due');
  const [payModal, setPayModal] = useState<{ patientId?: string; inst?: Installment } | null>(null);
  const [invModal, setInvModal] = useState(false);
  const due = db.installments.filter((i) => i.status !== 'paid').sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const overdue = due.filter((i) => new Date(i.dueDate).getTime() < Date.now());
  const tx = [...db.transactions].sort((a, b) => b.date.localeCompare(a.date));
  const since30 = Date.now() - 30 * 86400_000;
  const month = tx.filter((x) => new Date(x.date).getTime() > since30).reduce((s, x) => s + x.amount, 0);
  const name = (id: string) => db.users.find((u) => u.id === id);

  const exportCsv = () => download('transactions.csv', toCsv([
    [t('date'), t('patient'), t('description'), t('payMethod'), t('amount')],
    ...tx.map((x) => [fmtDate(x.date, lang), L(name(x.patientId)?.name), L(x.description), txMethodLabel(x.method, lang), x.amount]),
  ]), 'text/csv');

  return (
    <div>
      <PageHeader title={t('billingTitle')} icon={<Receipt size={22} />} action={<div className="flex gap-2">
        <Button variant="secondary" icon={<Plus size={16} />} onClick={() => setInvModal(true)}>{t('newInvoice')}</Button>
        <Button icon={<CircleDollarSign size={16} />} onClick={() => setPayModal({})}>{t('recordPayment')}</Button>
      </div>} />
      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <Stat label={t('revenueMonth')} value={fmtMoneyShort(month, lang)} icon={<Wallet size={18} />} tone="green" />
        <Stat label={t('outstanding')} value={fmtMoneyShort(due.reduce((s, i) => s + i.amount, 0), lang)} icon={<Receipt size={18} />} tone="amber" />
        <Stat label={t('overdue')} value={fmtMoneyShort(overdue.reduce((s, i) => s + i.amount, 0), lang)} icon={<AlertTriangle size={18} />} tone="rose" />
      </div>
      <div className="flex items-center gap-3 mb-4">
        <Tabs value={tab} onChange={setTab} items={[{ value: 'due', label: t('upcomingPay'), count: due.length }, { value: 'tx', label: t('recentTx') }]} />
        {tab === 'tx' && <Button variant="ghost" size="sm" className="ms-auto" icon={<Download size={14} />} onClick={exportCsv}>CSV</Button>}
      </div>
      <Card className="overflow-x-auto">
        {tab === 'due' ? (
          <table className="w-full text-sm">
            <thead><tr className="text-ink-500 text-xs text-start border-b border-ink-100 dark:border-ink-800">
              <th className="text-start font-medium p-4">{t('patient')}</th><th className="text-start font-medium p-4">{t('description')}</th><th className="text-start font-medium p-4">{t('dueOn')}</th><th className="text-start font-medium p-4">{t('amount')}</th><th className="p-4" />
            </tr></thead>
            <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
              {due.length === 0 && <tr><td colSpan={5}><Empty /></td></tr>}
              {due.map((i) => {
                const p = name(i.patientId)!; const late = new Date(i.dueDate).getTime() < Date.now();
                return (
                  <tr key={i.id} className={cx(late && 'bg-rose-50/40 dark:bg-rose-900/10')}>
                    <td className="p-4"><Link to={`/admin/patients/${p.id}`} className="flex items-center gap-2 font-medium hover:text-brand-600"><Avatar name={p.name} hue={p.avatarHue} size={28} />{L(p.name)}</Link></td>
                    <td className="p-4">{L(i.title)}</td>
                    <td className="p-4 whitespace-nowrap">{fmtDate(i.dueDate, lang)} {late ? <Badge tone="rose">{t('overdue')}</Badge> : <span className="text-xs text-ink-400">{relTime(i.dueDate, lang)}</span>}</td>
                    <td className="p-4 font-semibold tabular-nums whitespace-nowrap">{fmtMoney(i.amount, lang)}</td>
                    <td className="p-4 text-end"><Button size="sm" variant="soft" icon={<CheckCircle2 size={14} />} onClick={() => setPayModal({ patientId: i.patientId, inst: i })}>{t('markPaid')}</Button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="text-ink-500 text-xs border-b border-ink-100 dark:border-ink-800">
              <th className="text-start font-medium p-4">{t('date')}</th><th className="text-start font-medium p-4">{t('patient')}</th><th className="text-start font-medium p-4">{t('description')}</th><th className="text-start font-medium p-4">{t('payMethod')}</th><th className="text-start font-medium p-4">{t('amount')}</th>
            </tr></thead>
            <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
              {tx.slice(0, 80).map((x) => (
                <tr key={x.id}>
                  <td className="p-4 whitespace-nowrap text-ink-500">{fmtDate(x.date, lang)}</td>
                  <td className="p-4"><Link to={`/admin/patients/${x.patientId}`} className="hover:text-brand-600">{L(name(x.patientId)?.name)}</Link></td>
                  <td className="p-4">{L(x.description)}</td>
                  <td className="p-4"><Badge tone={x.method === 'insurance' ? 'blue' : x.method === 'online' ? 'brand' : 'slate'}>{txMethodLabel(x.method, lang)}</Badge></td>
                  <td className="p-4 font-semibold tabular-nums whitespace-nowrap">{fmtMoney(x.amount, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      {payModal && <PaymentModal {...payModal} onClose={() => setPayModal(null)} />}
      {invModal && <InvoiceModal onClose={() => setInvModal(false)} />}
    </div>
  );
}

export function PaymentModal({ patientId, inst, onClose }: { patientId?: string; inst?: Installment; onClose: () => void }) {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const patients = useDB((db) => db.users.filter((u) => u.role === 'patient'));
  const [pid, setPid] = useState(patientId ?? patients[0]?.id);
  const [desc, setDesc] = useState(inst ? L(inst.title) : '');
  const [amount, setAmount] = useState(inst?.amount ?? 0);
  const [method, setMethod] = useState<TxMethod>('card');
  return (
    <Modal open onClose={onClose} title={t('recordPayment')}
      footer={<Button disabled={!pid || amount <= 0 || !desc} onClick={() => { recordPayment(pid, inst ? inst.title : { fa: desc, en: desc }, amount, method, user!.id, inst?.id); toast(t('recorded')); onClose(); }}>{t('save')}</Button>}>
      <div className="space-y-4">
        <Field label={t('patient')}><Select value={pid} disabled={!!patientId} onChange={(e) => setPid(e.target.value)}>{patients.map((p) => <option key={p.id} value={p.id}>{L(p.name)}</option>)}</Select></Field>
        <Field label={t('description')}><Input value={desc} disabled={!!inst} onChange={(e) => setDesc(e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={`${t('amount')} (${lang === 'fa' ? 'تومان' : 'Toman'})`} hint={amount > 0 ? fmtMoney(amount, lang) : undefined}><Input type="number" dir="ltr" min={0} step={10000} value={amount || ''} onChange={(e) => setAmount(Number(e.target.value))} /></Field>
          <Field label={t('payMethod')}><Select value={method} onChange={(e) => setMethod(e.target.value as TxMethod)}>{(['card', 'cash', 'online', 'insurance'] as TxMethod[]).map((m) => <option key={m} value={m}>{txMethodLabel(m, lang)}</option>)}</Select></Field>
        </div>
      </div>
    </Modal>
  );
}

export function InvoiceModal({ patientId, onClose }: { patientId?: string; onClose: () => void }) {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const patients = useDB((db) => db.users.filter((u) => u.role === 'patient'));
  const [pid, setPid] = useState(patientId ?? patients[0]?.id);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState(0);
  const [dueDate, setDueDate] = useState(addDays(new Date(), 14).toISOString().slice(0, 10));
  return (
    <Modal open onClose={onClose} title={t('newInvoice')}
      footer={<Button disabled={!pid || amount <= 0 || !title} onClick={() => { createInstallment(pid, { fa: title, en: title }, amount, new Date(dueDate + 'T12:00').toISOString(), user!.id); toast(t('recorded')); onClose(); }}>{t('save')}</Button>}>
      <div className="space-y-4">
        <Field label={t('patient')}><Select value={pid} disabled={!!patientId} onChange={(e) => setPid(e.target.value)}>{patients.map((p) => <option key={p.id} value={p.id}>{L(p.name)}</option>)}</Select></Field>
        <Field label={t('description')}><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={`${t('amount')} (${lang === 'fa' ? 'تومان' : 'Toman'})`} hint={amount > 0 ? fmtMoney(amount, lang) : undefined}><Input type="number" dir="ltr" min={0} step={10000} value={amount || ''} onChange={(e) => setAmount(Number(e.target.value))} /></Field>
          <Field label={t('dueOn')} hint={fmtDate(dueDate, lang)}><Input type="date" dir="ltr" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></Field>
        </div>
      </div>
    </Modal>
  );
}

export function PatientBilling({ patientId }: { patientId: string }) {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const [pay, setPay] = useState<Installment | null | undefined>(undefined);
  const [inv, setInv] = useState(false);
  const due = db.installments.filter((i) => i.patientId === patientId && i.status !== 'paid');
  const tx = db.transactions.filter((x) => x.patientId === patientId).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <Card>
        <CardHeader title={t('upcomingPay')} action={<Button size="sm" variant="soft" icon={<Plus size={14} />} onClick={() => setInv(true)}>{t('newInvoice')}</Button>} />
        <div className="px-5 pb-5 space-y-2">
          {due.length === 0 && <Empty />}
          {due.map((i) => (
            <div key={i.id} className="flex items-center gap-3 p-3 rounded-2xl bg-ink-50 dark:bg-ink-800/60">
              <span className="flex-1 text-sm"><span className="block font-medium">{L(i.title)}</span><span className="text-xs text-ink-500">{fmtDate(i.dueDate, lang)}</span></span>
              <span className="font-semibold tabular-nums text-sm">{fmtMoney(i.amount, lang)}</span>
              <Button size="sm" variant="secondary" onClick={() => setPay(i)}>{t('markPaid')}</Button>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <CardHeader title={t('recentTx')} action={<Button size="sm" variant="soft" icon={<CircleDollarSign size={14} />} onClick={() => setPay(null)}>{t('recordPayment')}</Button>} />
        <div className="px-5 pb-5 divide-y divide-ink-100 dark:divide-ink-800">
          {tx.length === 0 && <Empty />}
          {tx.map((x) => (
            <div key={x.id} className="flex items-center gap-3 py-2.5 text-sm">
              <span className="flex-1"><span className="block">{L(x.description)}</span><span className="text-xs text-ink-500">{fmtDate(x.date, lang)} · {txMethodLabel(x.method, lang)}</span></span>
              <span className="font-semibold tabular-nums">{fmtMoney(x.amount, lang)}</span>
            </div>
          ))}
        </div>
      </Card>
      {pay !== undefined && <PaymentModal patientId={patientId} inst={pay ?? undefined} onClose={() => setPay(undefined)} />}
      {inv && <InvoiceModal patientId={patientId} onClose={() => setInv(false)} />}
    </div>
  );
}
