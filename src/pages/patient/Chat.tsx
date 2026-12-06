import { useState } from 'react';
import { MessagesSquare, Plus } from 'lucide-react';
import { useDB } from '../../data/store';
import { createThread } from '../../data/api';
import { usePatientId, useT } from '../../lib/session';
import { Button, Field, Input, Modal, PageHeader, Select, Textarea, toast } from '../../components/ui';
import { ChatView } from '../../components/ChatView';

export function PatientChat() {
  const pid = usePatientId();
  const { t, L } = useT();
  const db = useDB((d) => d);
  const threads = db.threads.filter((th) => th.patientId === pid)
    .sort((a, b) => lastAt(b.id).localeCompare(lastAt(a.id)));
  function lastAt(id: string) { const m = db.messages.filter((x) => x.threadId === id); return m[m.length - 1]?.at ?? ''; }
  const [open, setOpen] = useState(false);
  const [channel, setChannel] = useState<'reception' | 'dentist'>('reception');
  const patient = db.patients.find((p) => p.id === pid);
  const [dentistId, setDentistId] = useState(patient?.primaryDentistId ?? '');
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const [key, setKey] = useState(0);

  return (
    <div>
      <PageHeader title={t('chatTitle')} icon={<MessagesSquare size={22} />} action={<Button icon={<Plus size={16} />} onClick={() => setOpen(true)}>{t('newConversation')}</Button>} />
      <ChatView key={key} threads={threads} />
      <Modal open={open} onClose={() => setOpen(false)} title={t('newConversation')}
        footer={<Button disabled={!subject.trim() || !text.trim()} onClick={() => {
          createThread(pid, channel, subject.trim(), text.trim(), channel === 'dentist' ? dentistId : undefined);
          setOpen(false); setSubject(''); setText(''); setKey((k) => k + 1); toast(t('send'));
        }}>{t('send')}</Button>}>
        <div className="space-y-4">
          <Field label={t('sendTo')}>
            <Select value={channel} onChange={(e) => setChannel(e.target.value as 'reception' | 'dentist')}>
              <option value="reception">{t('channelReception')}</option>
              <option value="dentist">{t('channelDentist')}</option>
            </Select>
          </Field>
          {channel === 'dentist' && (
            <Field label={t('dentist')}>
              <Select value={dentistId} onChange={(e) => setDentistId(e.target.value)}>
                {db.dentists.filter((d) => !patient?.careTeam.length || patient.careTeam.includes(d.id)).map((d) => <option key={d.id} value={d.id}>{L(db.users.find((u) => u.id === d.id)?.name)}</option>)}
              </Select>
            </Field>
          )}
          <Field label={t('subject')}><Input value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>
          <Field label={t('typeMessage')}><Textarea value={text} onChange={(e) => setText(e.target.value)} /></Field>
        </div>
      </Modal>
    </div>
  );
}
