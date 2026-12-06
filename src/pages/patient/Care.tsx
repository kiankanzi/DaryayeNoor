import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { HeartPulse, ExternalLink, AlertTriangle, Search, Star } from 'lucide-react';
import { useDB } from '../../data/store';
import { usePatientId, useT } from '../../lib/session';
import { Badge, Card, Input, PageHeader, Tabs, cx } from '../../components/ui';
import { normalizeText } from '../../lib/format';
import type { KBArticle } from '../../data/types';
import type { TKey } from '../../lib/i18n';

export function Care() {
  const pid = usePatientId();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const loc = useLocation();
  const [cat, setCat] = useState<'care' | 'service' | 'faq' | 'clinic'>('care');
  const [q, setQ] = useState('');
  const mineProcs = new Set(db.toothRecords.filter((r) => r.patientId === pid && r.status === 'done').map((r) => r.procedure));
  const forYou = (a: KBArticle) => a.category === 'care' && a.procedures?.some((p) => mineProcs.has(p));
  const list = db.kb.filter((a) => a.category === cat && (!q || normalizeText(L(a.title) + ' ' + a.body[lang].join(' ') + a.tags.join(' ')).includes(normalizeText(q))))
    .sort((a, b) => Number(forYou(b)) - Number(forYou(a)));

  useEffect(() => {
    const id = loc.hash.slice(1);
    if (id) { const a = db.kb.find((x) => x.id === id); if (a) setCat(a.category); setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100); }
  }, [loc.hash, db.kb]);

  return (
    <div>
      <PageHeader title={t('careTitle')} sub={t('careSub')} icon={<HeartPulse size={22} />} />
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <Tabs value={cat} onChange={setCat} items={(['care', 'service', 'faq', 'clinic'] as const).map((c) => ({ value: c, label: t(`cat_${c}` as TKey) }))} />
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={16} className="absolute top-1/2 -translate-y-1/2 start-3 text-ink-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} className="ps-9" />
        </div>
      </div>
      <div className="columns-1 md:columns-2 gap-5 [&>*]:mb-5">
        {list.map((a) => {
          const target = loc.hash.slice(1) === a.id;
          return (
            <Card key={a.id} id={a.id} className={cx('p-5 break-inside-avoid', target && 'ring-2 ring-brand-500')}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold">{L(a.title)}</h3>
                {forYou(a) && <Badge tone="brand"><Star size={11} />{t('forYou')}</Badge>}
              </div>
              <ul className="mt-3 space-y-2">
                {a.body[lang].map((b, i) => {
                  const warn = /هشدار|Warning|فوراً|straight away/.test(b);
                  return (
                    <li key={i} className={cx('flex gap-2.5 text-sm leading-relaxed', warn && 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-900/20 rounded-xl p-2.5')}>
                      {warn ? <AlertTriangle size={16} className="shrink-0 mt-0.5" /> : <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand-500 shrink-0" />}{b}
                    </li>
                  );
                })}
              </ul>
              {a.source && <a href={a.source} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-xs text-brand-600 hover:underline"><ExternalLink size={12} />daryayenoorclinic.com</a>}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
