import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessagesSquare } from 'lucide-react';
import { useDB } from '../../data/store';
import { useSession, useT } from '../../lib/session';
import { PageHeader, Tabs } from '../../components/ui';
import { ChatView } from '../../components/ChatView';
import { threadVisible } from '../../data/api';

export function StaffInbox() {
  const { user } = useSession();
  const { t } = useT();
  const [params] = useSearchParams();
  const initial = params.get('thread') ?? undefined;
  const [status, setStatus] = useState<'open' | 'closed'>('open');
  const all = useDB((db) => db.threads);
  const msgs = useDB((db) => db.messages);
  const mine = all.filter((th) => threadVisible(th) && (user!.role !== 'dentist' || th.dentistId === user!.id));
  const lastAt = (id: string) => msgs.filter((m) => m.threadId === id).reduce((s, m) => (m.at > s ? m.at : s), '');
  const threads = mine.filter((th) => th.status === status || th.id === initial).sort((a, b) => lastAt(b.id).localeCompare(lastAt(a.id)));
  return (
    <div>
      <PageHeader title={t('nav_inbox')} icon={<MessagesSquare size={22} />} />
      <ChatView key={status + (initial ?? '')} threads={threads} staff initialId={initial}
        header={<div className="p-3 border-b border-ink-100 dark:border-ink-800"><Tabs value={status} onChange={setStatus} items={[
          { value: 'open', label: t('openThreads'), count: mine.filter((x) => x.status === 'open').length },
          { value: 'closed', label: t('closedThreads') },
        ]} /></div>} />
    </div>
  );
}
