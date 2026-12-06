import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, Plus, Pencil, Trash2, Search, FlaskConical, CheckCircle2, XCircle, ExternalLink } from 'lucide-react';
import { useDB, uid } from '../../data/store';
import { deleteArticle, saveArticle } from '../../data/api';
import { useSession, useT } from '../../lib/session';
import { Badge, Button, Card, CardHeader, Field, Input, Modal, PageHeader, Select, Tabs, Textarea, toast } from '../../components/ui';
import { normalizeText, relTime } from '../../lib/format';
import { answer } from '../../lib/assistant';
import { allProcedures, procLabel, type TKey } from '../../lib/i18n';
import type { KBArticle, Procedure } from '../../data/types';

type Cat = KBArticle['category'];

export function KnowledgeBase() {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const kb = useDB((d) => d.kb);
  const [params] = useSearchParams();
  const nav = useNavigate();
  const [cat, setCat] = useState<Cat | 'all'>('all');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<KBArticle | null>(null);
  const [test, setTest] = useState('');
  const blank = (title = ''): KBArticle => ({ id: uid('kb'), category: 'faq', title: { fa: title, en: '' }, body: { fa: [], en: [] }, tags: [], updatedAt: new Date().toISOString() });

  // Opened from "Add to knowledge base" on an unanswered question
  useEffect(() => {
    const n = params.get('new');
    if (n) { setEditing(blank(n)); setTest(n); nav('/admin/kb', { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const list = kb.filter((a) => (cat === 'all' || a.category === cat) && (!q || normalizeText(a.title.fa + a.title.en + a.tags.join(' ')).includes(normalizeText(q))));
  const res = test.trim() ? answer(test, kb, lang) : null;

  return (
    <div>
      <PageHeader title={t('kbTitle')} sub={t('kbSub')} icon={<BookOpen size={22} />} action={<Button icon={<Plus size={16} />} onClick={() => setEditing(blank())}>{t('newArticle')}</Button>} />
      <div className="grid xl:grid-cols-[1.6fr_1fr] gap-5 items-start">
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <Tabs value={cat} onChange={setCat} items={[{ value: 'all', label: t('all'), count: kb.length }, ...(['care', 'service', 'faq', 'clinic'] as Cat[]).map((c) => ({ value: c, label: t(`cat_${c}` as TKey), count: kb.filter((a) => a.category === c).length }))]} />
            <div className="relative flex-1 min-w-[180px]">
              <Search size={16} className="absolute top-1/2 -translate-y-1/2 start-3 text-ink-400" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} className="ps-9" />
            </div>
          </div>
          <Card className="divide-y divide-ink-100 dark:divide-ink-800">
            {list.map((a) => (
              <div key={a.id} className="flex items-start gap-3 p-4">
                <span className="flex-1 min-w-0">
                  <span className="flex flex-wrap items-center gap-2"><span className="font-medium">{L(a.title)}</span><Badge tone="brand">{t(`cat_${a.category}` as TKey)}</Badge>{!a.body.en.length && <Badge tone="amber">FA</Badge>}</span>
                  <span className="block text-xs text-ink-500 mt-1 line-clamp-1">{a.body[lang][0] ?? a.body.fa[0]}</span>
                  <span className="block text-[11px] text-ink-400 mt-1">{a.tags.slice(0, 6).join(' · ')} — {relTime(a.updatedAt, lang)}</span>
                </span>
                {a.source && <a href={a.source} target="_blank" rel="noreferrer" className="p-2 text-ink-400 hover:text-brand-600" aria-label="source"><ExternalLink size={15} /></a>}
                <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={() => setEditing(a)}>{t('edit')}</Button>
              </div>
            ))}
          </Card>
        </div>
        <Card className="xl:sticky xl:top-24">
          <CardHeader title={lang === 'fa' ? 'آزمایش دستیار' : 'Test the assistant'} icon={<FlaskConical size={16} />} />
          <div className="px-5 pb-5 space-y-3">
            <Input value={test} onChange={(e) => setTest(e.target.value)} placeholder={t('aiPlaceholder')} />
            {res && (
              <div className="rounded-2xl p-4 bg-ink-50 dark:bg-ink-800 text-sm space-y-2">
                {res.answered ? <Badge tone="green"><CheckCircle2 size={11} />{lang === 'fa' ? 'پاسخ می‌دهد' : 'Will answer'}</Badge> : <Badge tone="rose"><XCircle size={11} />{lang === 'fa' ? 'پاسخی ندارد — به کارکنان ارجاع می‌شود' : 'No answer — goes to staff'}</Badge>}
                {res.emergency && <Badge tone="rose">{t('aiEmergency').slice(0, 40)}…</Badge>}
                {res.article && <p className="font-medium">{L(res.article.title)}</p>}
                <ul className="list-disc ps-5 text-ink-600 dark:text-ink-300">{res.bullets.slice(0, 3).map((b, i) => <li key={i}>{b}</li>)}</ul>
              </div>
            )}
          </div>
        </Card>
      </div>
      {editing && <ArticleModal a={editing} isNew={!kb.some((x) => x.id === editing.id)} onClose={() => setEditing(null)} byUserId={user!.id} />}
    </div>
  );
}

function ArticleModal({ a: a0, isNew, onClose, byUserId }: { a: KBArticle; isNew: boolean; onClose: () => void; byUserId: string }) {
  const { t, lang } = useT();
  const [a, setA] = useState(a0);
  const [fa, setFa] = useState(a0.body.fa.join('\n'));
  const [en, setEn] = useState(a0.body.en.join('\n'));
  const [tags, setTags] = useState(a0.tags.join(', '));
  const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
  const valid = a.title.fa.trim() && lines(fa).length;
  return (
    <Modal open onClose={onClose} wide title={isNew ? t('newArticle') : t('edit')}
      footer={<div className="flex w-full items-center gap-2">
        {!isNew && <Button variant="danger" icon={<Trash2 size={16} />} onClick={() => { if (confirm(t('delete') + '?')) { deleteArticle(a.id, byUserId); onClose(); } }}>{t('delete')}</Button>}
        <span className="flex-1" />
        <Button disabled={!valid} onClick={() => {
          saveArticle({ ...a, title: { fa: a.title.fa, en: a.title.en || a.title.fa }, body: { fa: lines(fa), en: lines(en) }, tags: tags.split(/[،,]/).map((x) => x.trim()).filter(Boolean) }, byUserId);
          toast(t('saved')); onClose();
        }}>{t('save')}</Button>
      </div>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label={t('titleFa')}><Input value={a.title.fa} onChange={(e) => setA({ ...a, title: { ...a.title, fa: e.target.value } })} /></Field>
        <Field label={t('titleEn')}><Input dir="ltr" value={a.title.en} onChange={(e) => setA({ ...a, title: { ...a.title, en: e.target.value } })} /></Field>
        <Field label={t('category')}>
          <Select value={a.category} onChange={(e) => setA({ ...a, category: e.target.value as Cat })}>{(['care', 'service', 'faq', 'clinic'] as Cat[]).map((c) => <option key={c} value={c}>{t(`cat_${c}` as TKey)}</option>)}</Select>
        </Field>
        <Field label={lang === 'fa' ? 'مرتبط با درمان' : 'Linked treatment'}>
          <Select value={a.procedures?.[0] ?? ''} onChange={(e) => setA({ ...a, procedures: e.target.value ? [e.target.value as Procedure] : undefined })}>
            <option value="">—</option>{allProcedures.map((p) => <option key={p} value={p}>{procLabel(p, lang)}</option>)}
          </Select>
        </Field>
        <Field label={t('bodyFa')}><Textarea rows={7} value={fa} onChange={(e) => setFa(e.target.value)} /></Field>
        <Field label={t('bodyEn')}><Textarea rows={7} dir="ltr" value={en} onChange={(e) => setEn(e.target.value)} /></Field>
        <div className="sm:col-span-2"><Field label={t('tags')}><Input value={tags} onChange={(e) => setTags(e.target.value)} /></Field></div>
      </div>
    </Modal>
  );
}
