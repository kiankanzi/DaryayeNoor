import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Smartphone } from 'lucide-react';
import { useDB } from '../data/store';
import { markNotifications } from '../data/api';
import { useSession, useT } from '../lib/session';
import { Badge, Button, Card, Empty, PageHeader, cx } from '../components/ui';
import { fmtDateTime, relTime } from '../lib/format';
import { notifKindLabel } from '../lib/i18n';
import { linkOn } from '../lib/features';

export function Notifications() {
  const { user, subjectId } = useSession();
  const { t, L, lang } = useT();
  const staff = user!.role !== 'patient';
  const list = useDB((db) => db.notifications.filter((n) => (n.to === user!.id || (subjectId && n.to === subjectId) || (staff && n.to === 'staff')) && linkOn(n.link)));
  const unread = list.filter((n) => !n.read);
  return (
    <div>
      <PageHeader title={t('notifTitle')} icon={<Bell size={22} />}
        action={unread.length > 0 && <Button variant="secondary" icon={<CheckCheck size={16} />} onClick={() => markNotifications(unread.map((n) => n.id))}>{t('markAllRead')}</Button>} />
      <Card className="divide-y divide-ink-100 dark:divide-ink-800">
        {list.length === 0 && <Empty text={t('noNotif')} />}
        {list.map((n) => (
          <Link key={n.id} to={n.link ?? '#'} onClick={() => markNotifications([n.id])} className={cx('flex gap-4 p-4 hover:bg-ink-50/60 dark:hover:bg-ink-800/40', !n.read && 'bg-brand-50/40 dark:bg-brand-900/10')}>
            <span className={cx('mt-2 h-2.5 w-2.5 rounded-full shrink-0', n.read ? 'bg-ink-200 dark:bg-ink-700' : ['aiUnanswered', 'chatEscalation', 'aiNotHelpful'].includes(n.kind) ? 'bg-rose-500' : 'bg-brand-500')} />
            <span className="flex-1 min-w-0">
              <span className="flex flex-wrap items-center gap-2"><span className="font-medium">{L(n.title)}</span><Badge tone={['aiUnanswered', 'chatEscalation', 'aiNotHelpful'].includes(n.kind) ? 'rose' : 'slate'}>{notifKindLabel(n.kind, lang)}</Badge>{n.sms && <Badge tone="blue"><Smartphone size={11} />{t('smsSent')}</Badge>}</span>
              <span className="block text-sm text-ink-600 dark:text-ink-300 mt-0.5">{L(n.body)}</span>
              <span className="block text-xs text-ink-400 mt-1">{fmtDateTime(n.at, lang)} · {relTime(n.at, lang)}</span>
            </span>
          </Link>
        ))}
      </Card>
    </div>
  );
}
