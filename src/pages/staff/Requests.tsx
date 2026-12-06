import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Inbox, Check, X, Sparkles, ThumbsDown, MessageSquareWarning, BookPlus, Reply, AlertTriangle, Clock } from 'lucide-react';
import { useDB } from '../../data/store';
import { resolveAI, setAppointmentStatus } from '../../data/api';
import { useSession, useT } from '../../lib/session';
import { Avatar, Badge, Button, Card, Empty, Modal, PageHeader, Tabs, Textarea, cx, toast } from '../../components/ui';
import { ApptRow } from '../../components/appointments';
import { fmtNum, relTime, toothLabelSafe } from './util';
import type { AIExchange } from '../../data/types';

export function Requests() {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const nav = useNavigate();
  const isDentist = user!.role === 'dentist';
  const bookings = db.appointments.filter((a) => a.status === 'requested' && (!isDentist || a.dentistId === user!.id)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const ai = db.ai.filter((a) => (!a.answered || a.feedback === 'down')).sort((a, b) => Number(!!a.resolvedBy) - Number(!!b.resolvedBy) || b.at.localeCompare(a.at));
  const aiOpen = ai.filter((a) => !a.resolvedBy).length;
  const chats = db.threads.filter((th) => th.escalatedAt && (!isDentist || th.dentistId === user!.id)).sort((a, b) => Number(a.status === 'closed') - Number(b.status === 'closed'));
  const chatsOpen = chats.filter((c) => c.status === 'open').length;
  const [tab, setTab] = useState<'bookings' | 'ai' | 'chats'>(bookings.length || (!aiOpen && !chatsOpen) ? 'bookings' : aiOpen ? 'ai' : 'chats');
  const [replying, setReplying] = useState<AIExchange | null>(null);

  return (
    <div>
      <PageHeader title={t('requestsTitle')} icon={<Inbox size={22} />} />
      <Tabs className="mb-5" value={tab} onChange={setTab} items={[
        { value: 'bookings', label: t('bookingRequests'), count: bookings.length },
        { value: 'ai', label: t('aiEscalations'), count: aiOpen },
        { value: 'chats', label: t('chatEscalations'), count: chatsOpen },
      ]} />

      {tab === 'bookings' && (
        <Card className="divide-y divide-ink-100 dark:divide-ink-800">
          {bookings.length === 0 && <Empty text={t('empty')} />}
          {bookings.map((a) => (
            <div key={a.id}>
              <ApptRow a={a} showPatient actions={<>
                <Button size="sm" icon={<Check size={14} />} onClick={() => { setAppointmentStatus(a.id, 'confirmed', user!.id); toast(t('appt_confirmed')); }}>{t('approve')}</Button>
                <Button size="sm" variant="secondary" icon={<X size={14} />} onClick={() => { setAppointmentStatus(a.id, 'declined', user!.id); toast(t('appt_declined'), 'info'); }}>{t('decline')}</Button>
              </>} />
              {(a.reason || a.painLevel) && (
                <div className="px-4 pb-4 -mt-1 flex flex-wrap gap-2 ms-[4.5rem]">
                  {!!a.painLevel && <Badge tone={a.painLevel >= 7 ? 'rose' : 'amber'}><AlertTriangle size={11} />{t('painLevel')}: {fmtNum(a.painLevel, lang)}/{fmtNum(10, lang)}</Badge>}
                  {a.reason && <p className="text-sm text-ink-600 dark:text-ink-300 bg-ink-50 dark:bg-ink-800 rounded-2xl px-3 py-1.5">{a.reason}</p>}
                  <span className="text-xs text-ink-400 self-center">{relTime(a.createdAt, lang)}</span>
                </div>
              )}
            </div>
          ))}
        </Card>
      )}

      {tab === 'ai' && (
        <div className="space-y-3">
          {ai.length === 0 && <Card><Empty /></Card>}
          {ai.map((a) => {
            const p = db.users.find((u) => u.id === a.patientId)!;
            const done = !!a.resolvedBy;
            return (
              <Card key={a.id} className={cx('p-5', done && 'opacity-70')}>
                <div className="flex flex-wrap items-start gap-3">
                  <Avatar name={p.name} hue={p.avatarHue} size={40} />
                  <div className="flex-1 min-w-[220px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={`/admin/patients/${p.id}`} className="font-semibold hover:text-brand-600">{L(p.name)}</Link>
                      {done ? <Badge tone="green"><Check size={11} />{t('resolved')}</Badge>
                        : a.feedback === 'down' && a.answered ? <Badge tone="amber"><ThumbsDown size={11} />{t('aiNotHelpful')}</Badge>
                          : <Badge tone="rose"><Sparkles size={11} />{t('unanswered')}</Badge>}
                      {a.tooth ? <Badge tone="brand">{t('tooth')} {toothLabelSafe(a.tooth, lang)}</Badge> : null}
                      <span className="text-xs text-ink-400 inline-flex items-center gap-1"><Clock size={11} />{relTime(a.at, lang)}</span>
                    </div>
                    <p className="mt-2 text-[15px]">«{a.question}»</p>
                    {a.answer && <p className="mt-2 text-sm text-ink-500 border-s-2 border-ink-200 dark:border-ink-700 ps-3">{t('answer')}: {a.answer}</p>}
                    {a.staffReply && <p className="mt-2 text-sm text-emerald-700 dark:text-emerald-300 border-s-2 border-emerald-300 ps-3">{L(db.users.find((u) => u.id === a.resolvedBy)?.name)}: {a.staffReply}</p>}
                  </div>
                  {!done && (
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" icon={<Reply size={14} />} onClick={() => setReplying(a)}>{t('replyPatient')}</Button>
                      {user!.role === 'admin' && <Button size="sm" variant="soft" icon={<BookPlus size={14} />} onClick={() => nav(`/admin/kb?new=${encodeURIComponent(a.question)}`)}>{t('addToKB')}</Button>}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === 'chats' && (
        <Card className="divide-y divide-ink-100 dark:divide-ink-800">
          {chats.length === 0 && <Empty />}
          {chats.map((th) => {
            const p = db.users.find((u) => u.id === th.patientId)!;
            const msgs = db.messages.filter((m) => m.threadId === th.id);
            const last = msgs[msgs.length - 1];
            const waiting = last && last.from === th.patientId;
            return (
              <Link key={th.id} to={`/admin/inbox?thread=${th.id}`} className="flex items-center gap-4 p-4 hover:bg-ink-50/60 dark:hover:bg-ink-800/40">
                <Avatar name={p.name} hue={p.avatarHue} size={40} />
                <span className="flex-1 min-w-0">
                  <span className="flex flex-wrap items-center gap-2"><span className="font-semibold">{L(p.name)}</span><span className="text-sm text-ink-500">· {th.subject}</span>
                    {th.status === 'closed' ? <Badge tone="slate">{t('resolved')}</Badge> : waiting ? <Badge tone="rose"><MessageSquareWarning size={11} />{t('slaLate')}</Badge> : <Badge tone="green">{t('answerSent')}</Badge>}
                  </span>
                  {last && <span className="block text-sm text-ink-500 truncate mt-0.5">{last.text}</span>}
                </span>
                {last && <span className="text-xs text-ink-400 whitespace-nowrap">{t('waitingSince')} {relTime(last.at, lang)}</span>}
              </Link>
            );
          })}
        </Card>
      )}

      {replying && <ReplyModal ex={replying} onClose={() => setReplying(null)} />}
    </div>
  );
}

function ReplyModal({ ex, onClose }: { ex: AIExchange; onClose: () => void }) {
  const { user } = useSession();
  const { t } = useT();
  const [text, setText] = useState('');
  return (
    <Modal open onClose={onClose} title={t('replyPatient')}
      footer={<Button disabled={!text.trim()} icon={<Reply size={16} />} onClick={() => { resolveAI(ex.id, user!.id, text.trim()); toast(t('answerSent')); onClose(); }}>{t('send')}</Button>}>
      <p className="text-sm bg-ink-50 dark:bg-ink-800 rounded-2xl p-3 mb-3"><b>{t('question')}:</b> {ex.question}</p>
      <Textarea autoFocus rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('typeMessage')} />
    </Modal>
  );
}
