import { useState } from 'react';
import { Wallet, CreditCard, CheckCircle2, Receipt, ShieldCheck, Landmark, Loader2, CalendarClock, AlertTriangle } from 'lucide-react';
import { useDB } from '../../data/store';
import { payInstallment } from '../../data/api';
import { usePatientId, useT } from '../../lib/session';
import { Badge, Button, Card, CardHeader, Empty, Modal, PageHeader, Stat, cx } from '../../components/ui';
import { download, fmtDate, fmtMoney, relTime, toDigits } from '../../lib/format';
import { txMethodLabel } from '../../lib/i18n';
import type { Installment, Transaction } from '../../data/types';

export function Payments() {
  const pid = usePatientId();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const tx = db.transactions.filter((x) => x.patientId === pid).sort((a, b) => b.date.localeCompare(a.date));
  const inst = db.installments.filter((x) => x.patientId === pid && x.status !== 'paid').sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const paid = tx.filter((x) => x.method !== 'insurance').reduce((s, x) => s + x.amount, 0);
  const insurance = tx.filter((x) => x.method === 'insurance').reduce((s, x) => s + x.amount, 0);
  const due = inst.reduce((s, x) => s + x.amount, 0);
  const [paying, setPaying] = useState<Installment | null>(null);
  const [receipt, setReceipt] = useState<Transaction | null>(null);

  return (
    <div>
      <PageHeader title={t('paymentsTitle')} icon={<Wallet size={22} />} />
      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <Stat label={t('totalPaid')} value={fmtMoney(paid, lang)} icon={<CheckCircle2 size={18} />} tone="green" />
        <Stat label={t('totalDue')} value={fmtMoney(due, lang)} icon={<CalendarClock size={18} />} tone="amber" />
        <Stat label={t('insurancePaid')} value={fmtMoney(insurance, lang)} icon={<ShieldCheck size={18} />} tone="blue" />
      </div>
      <div className="grid lg:grid-cols-[1fr_1.4fr] gap-5">
        <Card>
          <CardHeader title={t('upcomingPay')} icon={<CalendarClock size={16} />} />
          <div className="px-5 pb-5 space-y-3">
            {inst.length === 0 && <Empty />}
            {inst.map((i) => {
              const overdue = i.status === 'overdue' || new Date(i.dueDate).getTime() < Date.now();
              return (
                <div key={i.id} className={cx('rounded-3xl p-4 ring-1', overdue ? 'ring-rose-200 bg-rose-50/60 dark:bg-rose-900/10 dark:ring-rose-900' : 'ring-ink-100 dark:ring-ink-800')}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-sm">{L(i.title)}</p>
                      <p className={cx('text-xs mt-1 flex items-center gap-1', overdue ? 'text-rose-600' : 'text-ink-500')}>
                        {overdue && <AlertTriangle size={12} />}{overdue ? t('overdue') : t('dueOn')}: {fmtDate(i.dueDate, lang)} · {relTime(i.dueDate, lang)}
                      </p>
                    </div>
                    <p className="font-bold tabular-nums whitespace-nowrap">{fmtMoney(i.amount, lang)}</p>
                  </div>
                  <Button size="sm" className="mt-3 w-full" variant={overdue ? 'danger' : 'primary'} icon={<CreditCard size={14} />} onClick={() => setPaying(i)}>{t('payNow')}</Button>
                </div>
              );
            })}
          </div>
        </Card>
        <Card>
          <CardHeader title={t('recentTx')} icon={<Receipt size={16} />} />
          <div className="divide-y divide-ink-100 dark:divide-ink-800">
            {tx.length === 0 && <Empty />}
            {tx.map((x) => (
              <div key={x.id} className="flex items-center gap-3 px-5 py-3.5">
                <span className={cx('grid place-items-center h-10 w-10 rounded-2xl shrink-0', x.method === 'insurance' ? 'bg-sky-50 text-sky-600 dark:bg-sky-900/30' : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30')}>
                  {x.method === 'insurance' ? <ShieldCheck size={18} /> : x.method === 'online' ? <Landmark size={18} /> : <CreditCard size={18} />}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium truncate">{L(x.description)}</span>
                  <span className="block text-xs text-ink-500">{fmtDate(x.date, lang)} · {txMethodLabel(x.method, lang)}</span>
                </span>
                <span className="text-end">
                  <span className="block font-semibold tabular-nums text-sm">{fmtMoney(x.amount, lang)}</span>
                  <button onClick={() => setReceipt(x)} className="text-[11px] text-brand-600 hover:underline">{t('receipt')}</button>
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      {paying && <Checkout inst={paying} onClose={() => setPaying(null)} />}
      {receipt && <ReceiptModal tx={receipt} onClose={() => setReceipt(null)} />}
    </div>
  );
}

function Checkout({ inst, onClose }: { inst: Installment; onClose: () => void }) {
  const { t, L, lang } = useT();
  const [method, setMethod] = useState<'online' | 'card'>('online');
  const [stage, setStage] = useState<'choose' | 'processing' | 'done'>('choose');
  const [ref, setRef] = useState('');
  return (
    <Modal open onClose={onClose} title={t('checkoutTitle')}
      footer={stage === 'choose' ? <Button icon={<CreditCard size={16} />} onClick={() => { setStage('processing'); setTimeout(() => { setRef(payInstallment(inst.id, method)); setStage('done'); }, 1400); }}>{t('payNow')} · {fmtMoney(inst.amount, lang)}</Button>
        : stage === 'done' ? <Button onClick={onClose}>{t('close')}</Button> : undefined}>
      {stage === 'choose' && (
        <div className="space-y-4">
          <div className="rounded-3xl p-5 bg-gradient-to-br from-brand-500 to-brand-800 text-white">
            <p className="text-sm text-brand-100">{L(inst.title)}</p>
            <p className="text-3xl font-bold mt-1 tabular-nums">{fmtMoney(inst.amount, lang)}</p>
          </div>
          <p className="text-sm font-medium">{t('payMethod')}</p>
          <div className="grid grid-cols-2 gap-2">
            {([['online', lang === 'fa' ? 'درگاه بانکی (شاپرک)' : 'Bank gateway (Shaparak)', Landmark], ['card', lang === 'fa' ? 'کارت ذخیره‌شده' : 'Saved card', CreditCard]] as const).map(([m, label, Icon]) => (
              <button key={m} onClick={() => setMethod(m)} className={cx('p-4 rounded-2xl ring-1 text-start', method === m ? 'ring-2 ring-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'ring-ink-200 dark:ring-ink-700')}>
                <Icon size={20} className="text-brand-600" /><span className="block text-sm mt-2">{label}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-ink-500 bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-200 rounded-2xl p-3">{t('checkoutNote')}</p>
        </div>
      )}
      {stage === 'processing' && <div className="py-12 grid place-items-center"><Loader2 size={36} className="animate-spin text-brand-600" /></div>}
      {stage === 'done' && (
        <div className="py-6 text-center">
          <div className="mx-auto grid place-items-center h-16 w-16 rounded-3xl bg-emerald-50 text-emerald-600"><CheckCircle2 size={34} /></div>
          <p className="text-lg font-bold mt-4">{t('paySuccess')}</p>
          <p className="text-sm text-ink-500 mt-1">{t('refCode')}: <span className="font-mono" dir="ltr">{toDigits(ref, lang)}</span></p>
        </div>
      )}
    </Modal>
  );
}

function ReceiptModal({ tx, onClose }: { tx: Transaction; onClose: () => void }) {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const patient = db.users.find((u) => u.id === tx.patientId);
  const rows: [string, string][] = [[t('patient'), L(patient?.name)], [t('description'), L(tx.description)], [t('date'), fmtDate(tx.date, lang)], [t('payMethod'), txMethodLabel(tx.method, lang)], [t('refCode'), toDigits(tx.id.toUpperCase(), lang)], [t('amount'), fmtMoney(tx.amount, lang)]];
  const html = `<!doctype html><html dir="${lang === 'fa' ? 'rtl' : 'ltr'}"><meta charset="utf-8"><body style="font-family:Vazirmatn,Tahoma,sans-serif;max-width:480px;margin:40px auto"><h2>${L(db.settings.clinicName)}</h2><h3>${t('receipt')}</h3><table style="width:100%">${rows.map(([a, b]) => `<tr><td>${a}</td><td style="text-align:end"><b>${b}</b></td></tr>`).join('')}</table></body></html>`;
  return (
    <Modal open onClose={onClose} title={t('receipt')} footer={<Button variant="secondary" onClick={() => download(`receipt-${tx.id}.html`, html, 'text/html')}>{t('download')}</Button>}>
      <div className="rounded-3xl ring-1 ring-dashed ring-ink-200 dark:ring-ink-700 p-5">
        <div className="flex items-center gap-3 pb-4 border-b border-dashed border-ink-200 dark:border-ink-700">
          <img src="./brand/logo.svg" className="h-10 w-10 rounded-xl" alt="" /><p className="font-bold">{L(db.settings.clinicName)}</p>
          <Badge tone="green" className="ms-auto">{t('paySuccess')}</Badge>
        </div>
        <dl className="mt-3 space-y-2 text-sm">
          {rows.map(([a, b]) => <div key={a} className="flex justify-between gap-4"><dt className="text-ink-500">{a}</dt><dd className="font-medium text-end">{b}</dd></div>)}
        </dl>
      </div>
    </Modal>
  );
}
