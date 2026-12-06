import { useState } from 'react';
import { History, Download } from 'lucide-react';
import { useDB } from '../../data/store';
import { useT } from '../../lib/session';
import { Avatar, Badge, Button, Card, Empty, PageHeader, Select } from '../../components/ui';
import { download, fmtDateTime, relTime } from '../../lib/format';
import { roleLabel } from '../../lib/i18n';
import { toCsv } from './util';

export function Activity() {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const [actor, setActor] = useState('all');
  const actors = Array.from(new Set(db.activity.map((a) => a.actorId))).map((id) => db.users.find((u) => u.id === id)).filter(Boolean);
  const list = db.activity.filter((a) => actor === 'all' || a.actorId === actor);
  const exportCsv = () => download('activity.csv', toCsv([[t('date'), t('role'), t('fullName'), t('description')],
    ...list.map((a) => { const u = db.users.find((x) => x.id === a.actorId); return [fmtDateTime(a.at, lang), u ? roleLabel(u.role, lang) : '', L(u?.name), L(a.action)]; })]), 'text/csv');
  return (
    <div>
      <PageHeader title={t('activityTitle')} icon={<History size={22} />} action={<Button variant="secondary" icon={<Download size={16} />} onClick={exportCsv}>CSV</Button>} />
      <Select value={actor} onChange={(e) => setActor(e.target.value)} className="!w-auto mb-4">
        <option value="all">{t('all')}</option>
        {actors.map((u) => <option key={u!.id} value={u!.id}>{L(u!.name)}</option>)}
      </Select>
      <Card className="p-5">
        {list.length === 0 && <Empty />}
        <ol className="relative border-s-2 border-brand-100 dark:border-brand-900/50 ms-4 space-y-5">
          {list.map((a) => {
            const u = db.users.find((x) => x.id === a.actorId);
            return (
              <li key={a.id} className="ps-6 relative">
                <span className="absolute -start-[17px] top-0">{u ? <Avatar name={u.name} hue={u.avatarHue} size={30} className="ring-4 ring-white dark:ring-ink-900" /> : null}</span>
                <p className="text-sm"><b>{L(u?.name)}</b> {u && <Badge tone="slate" className="mx-1">{roleLabel(u.role, lang)}</Badge>} {L(a.action)}</p>
                <p className="text-xs text-ink-400 mt-0.5" title={fmtDateTime(a.at, lang)}>{relTime(a.at, lang)} · {fmtDateTime(a.at, lang)}</p>
              </li>
            );
          })}
        </ol>
      </Card>
    </div>
  );
}
