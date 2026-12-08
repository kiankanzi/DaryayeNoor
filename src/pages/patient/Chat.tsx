import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MessagesSquare, Plus, Info, CalendarPlus } from 'lucide-react';
import { useDB } from '../../data/store';
import { consultChatWindow, createThread, threadVisible } from '../../data/api';
import { on } from '../../lib/features';
import { usePatientId, useT } from '../../lib/session';
import { Button, Card, Field, Input, Modal, PageHeader, Textarea, toast } from '../../components/ui';
import { ChatView } from '../../components/ChatView';
import { fmtNum } from '../../lib/format';

export function PatientChat() {
  const pid = usePatientId();
  const { t, lang } = useT();
  const db = useDB((d) => d);
  const [params] = useSearchParams();
  const initial = params.get('thread') ?? undefined;
  // Consultation chats appear once they open (10 minutes before the start) or once they have messages.
  const visible = (id: string, apptId?: string) => {
    if (!apptId) return true;
    const a = db.appointments.find((x) => x.id === apptId);
    return !!a && (db.messages.some((m) => m.threadId === id) || Date.now() >= consultChatWindow(db, a).opens);
  };
  const threads = db.threads.filter((th) => th.patientId === pid && threadVisible(th) && visible(th.id, th.appointmentId))
    .sort((a, b) => lastAt(b.id).localeCompare(lastAt(a.id)));
  function lastAt(id: string) { const m = db.messages.filter((x) => x.threadId === id); return m[m.length - 1]?.at ?? ''; }
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const [key, setKey] = useState(0);

  return (
    <div>
      <PageHeader title={t('chatTitle')} icon={<MessagesSquare size={22} />} action={on('openChat') ? <Button icon={<Plus size={16} />} onClick={() => setOpen(true)}>{t('newConversation')}</Button> : undefined} />
      <p className="flex gap-2 text-xs text-ink-500 mb-3"><Info size={14} className="shrink-0" />{t(on('openChat') ? 'dentistChatNote' : 'consultChatNote', { h: fmtNum(db.settings.followUpChatHours, lang) })}</p>
      {threads.length === 0 && !on('openChat') ? (
        <Card className="p-8 text-center" data-testid="no-consult-chat">
          <MessagesSquare size={30} className="mx-auto text-brand-400" />
          <p className="text-sm text-ink-600 dark:text-ink-300 mt-3 max-w-md mx-auto leading-relaxed">{t('noConsultChat', { h: fmtNum(db.settings.followUpChatHours, lang) })}</p>
          <Link to="/book"><Button className="mt-4" icon={<CalendarPlus size={16} />}>{t('bookTitle')}</Button></Link>
        </Card>
      ) : <ChatView key={key + (initial ?? '')} threads={threads} initialId={initial} />}
      {/* New conversations go to the front desk; chatting with a dentist happens through an online consultation. */}
      <Modal open={open} onClose={() => setOpen(false)} title={`${t('newConversation')} — ${t('channelReception')}`}
        footer={<Button disabled={!subject.trim() || !text.trim()} onClick={() => {
          createThread(pid, 'reception', subject.trim(), text.trim());
          setOpen(false); setSubject(''); setText(''); setKey((k) => k + 1); toast(t('send'));
        }}>{t('send')}</Button>}>
        <div className="space-y-4">
          <Field label={t('subject')}><Input value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>
          <Field label={t('typeMessage')}><Textarea value={text} onChange={(e) => setText(e.target.value)} /></Field>
        </div>
      </Modal>
    </div>
  );
}
