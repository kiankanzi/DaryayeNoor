import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Sparkles, Send, ThumbsUp, ThumbsDown, ExternalLink, AlertTriangle, Phone, MessageCircleQuestion, ShieldCheck, Bot } from 'lucide-react';
import { useDB } from '../../data/store';
import { aiFeedback, escalateAI, logAIExchange } from '../../data/api';
import { usePatientId, useT } from '../../lib/session';
import { answer, SUGGESTIONS, type Answer } from '../../lib/assistant';
import { Avatar, Badge, Card, PageHeader, Select, cx, toast } from '../../components/ui';
import { fmtDate, relTime, toDigits } from '../../lib/format';
import { procLabel } from '../../lib/i18n';
import type { AIExchange } from '../../data/types';

export function Assistant() {
  const pid = usePatientId();
  const { t, lang } = useT();
  const db = useDB((d) => d);
  const [params] = useSearchParams();
  const [q, setQ] = useState('');
  const [tooth, setTooth] = useState<number | ''>(() => (params.get('tooth') ? Number(params.get('tooth')) : ''));
  const [thinking, setThinking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const records = db.toothRecords.filter((r) => r.patientId === pid);
  const history = db.ai.filter((a) => a.patientId === pid).sort((a, b) => a.at.localeCompare(b.at)).slice(-30);
  const me = db.users.find((u) => u.id === pid)!;
  const treatedTeeth = useMemo(() => Array.from(new Set(records.filter((r) => r.tooth && r.status === 'done').map((r) => r.tooth))).sort((a, b) => a - b), [records]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [history.length, thinking]);

  const ask = (question: string) => {
    if (!question.trim() || thinking) return;
    setQ('');
    setThinking(true);
    setTimeout(() => {
      const a = answer(question, db.kb, lang, records, tooth || undefined);
      logAIExchange({ patientId: pid, question: question.trim(), articleIds: a.article ? [a.article.id] : [], tooth: tooth || undefined, answered: a.answered });
      setThinking(false);
    }, 650);
  };

  return (
    <div>
      <PageHeader title={t('aiTitle')} sub={t('aiSub')} icon={<Sparkles size={22} />} />
      <div className="grid lg:grid-cols-[1fr_300px] gap-5">
        <Card className="flex flex-col h-[calc(100vh-14rem)] min-h-[520px] overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
            <Bubble bot>
              <p className="text-sm">{lang === 'fa' ? 'سلام! من دستیار هوشمند کلینیک دریای نور هستم. درباره مراقبت‌های پس از درمان، خدمات، ساعات کاری و نشانی کلینیک از من بپرسید.' : 'Hi! I’m the Daryaye Noor assistant. Ask me about aftercare, services, opening hours or the clinic’s address.'}</p>
              <p className="text-xs text-ink-500 mt-2 flex items-center gap-1.5"><ShieldCheck size={13} className="text-brand-500" />{t('aiSub')}</p>
            </Bubble>
            {history.map((ex) => <Exchange key={ex.id} ex={ex} meName={me.name} meHue={me.avatarHue} onAsk={ask} />)}
            {thinking && (
              <Bubble bot>
                <span className="flex items-center gap-2 text-sm text-ink-500">
                  {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 rounded-full bg-brand-400 animate-pulse2" style={{ animationDelay: `${i * 0.2}s` }} />)}
                  {t('aiThinking')}
                </span>
              </Bubble>
            )}
            <div ref={endRef} />
          </div>
          <div className="border-t border-ink-100 dark:border-ink-800 p-3 space-y-2">
            {history.length < 2 && (
              <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1">
                {SUGGESTIONS[lang].map((s) => <button key={s} onClick={() => ask(s)} className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-900/30 dark:text-brand-200">{s}</button>)}
              </div>
            )}
            <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="flex items-end gap-2">
              <textarea value={q} onChange={(e) => setQ(e.target.value)} rows={1} placeholder={t('aiPlaceholder')}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(q); } }}
                className="flex-1 resize-none rounded-2xl bg-ink-50 dark:bg-ink-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
              <button disabled={!q.trim() || thinking} className="h-11 w-11 grid place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white disabled:opacity-40 shadow-glow"><Send size={18} className="rtl:-scale-x-100" /></button>
            </form>
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <p className="text-sm font-semibold mb-2">{t('aiPickTooth')}</p>
            <Select value={tooth} onChange={(e) => setTooth(e.target.value ? Number(e.target.value) : '')}>
              <option value="">—</option>
              {treatedTeeth.map((n) => {
                const last = records.filter((r) => r.tooth === n && r.status === 'done').sort((a, b) => b.date.localeCompare(a.date))[0];
                return <option key={n} value={n}>{toDigits(n, lang)} — {procLabel(last.procedure, lang)}</option>;
              })}
            </Select>
            <p className="text-xs text-ink-500 mt-2">{lang === 'fa' ? 'با انتخاب دندان، پاسخ‌ها بر اساس آخرین درمان آن دندان دقیق‌تر می‌شوند.' : 'Picking a tooth focuses answers on its latest treatment.'}</p>
          </Card>
          <Card className="p-5">
            <p className="text-sm font-semibold mb-3 flex items-center gap-2"><Bot size={16} className="text-brand-500" />{lang === 'fa' ? 'منابع دانش' : 'Knowledge sources'}</p>
            <p className="text-xs text-ink-500 leading-relaxed">{lang === 'fa' ? `${toDigits(db.kb.length, lang)} مقاله از وب‌سایت daryayenoorclinic.com — مراقبت‌ها، خدمات، پرسش‌های متداول و اطلاعات کلینیک.` : `${db.kb.length} articles from daryayenoorclinic.com — care instructions, services, FAQ and clinic information.`}</p>
            <p className="text-xs text-ink-500 mt-3 leading-relaxed">{lang === 'fa' ? 'اگر پاسخ سؤالی در این منابع نباشد، پاسخی ساخته نمی‌شود و سؤال برای کارکنان کلینیک ارسال می‌شود.' : 'If the answer is not in these sources, no answer is made up: the question goes to the clinic staff.'}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Bubble({ bot, children, name, hue }: { bot?: boolean; children: React.ReactNode; name?: { fa: string; en: string }; hue?: number }) {
  return (
    <div className={cx('flex gap-3 items-start animate-fade-up', !bot && 'flex-row-reverse')}>
      {bot ? <span className="grid place-items-center h-9 w-9 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 text-white shrink-0 shadow-glow"><Sparkles size={16} /></span>
        : name && <Avatar name={name} hue={hue} size={36} />}
      <div className={cx('max-w-[85%] rounded-3xl px-4 py-3', bot ? 'bg-brand-50/70 dark:bg-ink-800 ring-1 ring-brand-100 dark:ring-ink-700 rounded-ss-md' : 'bg-gradient-to-br from-brand-500 to-brand-700 text-white rounded-se-md')}>{children}</div>
    </div>
  );
}

function Exchange({ ex, meName, meHue, onAsk }: { ex: AIExchange; meName: { fa: string; en: string }; meHue: number; onAsk: (q: string) => void }) {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const records = db.toothRecords.filter((r) => r.patientId === ex.patientId);
  const a: Answer = useMemo(() => answer(ex.question, db.kb, lang, records, ex.tooth), [ex.question, db.kb, lang, records, ex.tooth]);
  const staff = ex.resolvedBy ? db.users.find((u) => u.id === ex.resolvedBy) : null;
  const al = a.lang;
  return (
    <>
      <Bubble name={meName} hue={meHue}>
        {ex.tooth && <Badge tone="brand" className="!bg-white/20 !text-white !ring-white/30 mb-1">{t('aiAbout')} {toDigits(ex.tooth, lang)}</Badge>}
        <p className="text-sm whitespace-pre-wrap">{ex.question}</p>
        <p className="text-[10px] text-brand-100 mt-1">{relTime(ex.at, lang)}</p>
      </Bubble>
      <Bubble bot>
        {a.emergency && (
          <div className="mb-3 rounded-2xl bg-rose-50 dark:bg-rose-900/30 ring-1 ring-rose-200 dark:ring-rose-800 p-3 text-sm text-rose-800 dark:text-rose-200 flex gap-2">
            <AlertTriangle size={18} className="shrink-0" />
            <span>{t('aiEmergency')}<a href={`tel:${db.settings.phones[0]}`} className="font-bold underline inline-flex items-center gap-1" dir="ltr"><Phone size={12} />{db.settings.phones[0]}</a></span>
          </div>
        )}
        {a.answered && a.article ? (
          <div className="text-sm" dir={al === 'fa' ? 'rtl' : 'ltr'}>
            {a.toothContext && <p className="text-xs text-ink-500 mb-2">{t('aiToothCtx', { n: toDigits(a.toothContext.tooth, lang), p: procLabel(a.toothContext.procedure, lang), d: fmtDate(a.toothContext.date, lang) })}</p>}
            <p className="font-medium mb-2">{al === 'fa' ? `طبق راهنمای کلینیک درباره «${a.article.title.fa}»:` : `According to the clinic’s guide “${a.article.title.en}”:`}</p>
            <ul className="space-y-1.5">
              {a.bullets.map((b, i) => (
                <li key={i} className={cx('flex gap-2', /هشدار|Warning/.test(b) && 'text-rose-700 dark:text-rose-300')}>
                  <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand-500 shrink-0" />{b}
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a href={a.article.source} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full bg-white dark:bg-ink-900 ring-1 ring-ink-200 dark:ring-ink-700 hover:ring-brand-300">
                <ExternalLink size={11} />{t('aiSource')}: {L(a.article.title)}
              </a>
              {a.related.map((r) => (
                <button key={r.id} onClick={() => onAsk(L(r.title))} className="text-[11px] px-2.5 py-1 rounded-full bg-brand-100/60 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200 hover:bg-brand-100">{L(r.title)}</button>
              ))}
            </div>
            <p className="text-[11px] text-ink-400 mt-2">{t('aiDisclaimer')}</p>
          </div>
        ) : (
          <div className="text-sm">
            <p>{t('aiNoAnswer')}</p>
            <p className="text-xs text-ink-500 mt-2 flex items-center gap-1.5"><MessageCircleQuestion size={13} />{ex.resolvedBy ? t('resolved') : t('waitingReply')}</p>
          </div>
        )}
        <div className="mt-3 pt-2 border-t border-brand-100/70 dark:border-ink-700 flex flex-wrap items-center gap-1">
          {a.answered && (
            <>
              <FeedbackBtn active={ex.feedback === 'up'} onClick={() => aiFeedback(ex.id, 'up')} title={t('aiHelpful')}><ThumbsUp size={14} /></FeedbackBtn>
              <FeedbackBtn active={ex.feedback === 'down'} onClick={() => { aiFeedback(ex.id, 'down'); toast(t('aiFeedbackSent')); }} title={t('aiNotHelpful')}><ThumbsDown size={14} /></FeedbackBtn>
              {!ex.resolvedBy && <button onClick={() => { escalateAI(ex.id); toast(t('aiFeedbackSent')); }} className="ms-auto text-xs text-brand-600 hover:underline inline-flex items-center gap-1"><MessageCircleQuestion size={13} />{t('aiAskClinic')}</button>}
            </>
          )}
        </div>
      </Bubble>
      {ex.staffReply && staff && (
        <div className="flex gap-3 items-start animate-fade-up">
          <Avatar name={staff.name} hue={staff.avatarHue} size={36} />
          <div className="max-w-[85%] rounded-3xl rounded-ss-md px-4 py-3 bg-emerald-50 dark:bg-emerald-900/20 ring-1 ring-emerald-100 dark:ring-emerald-900">
            <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 mb-1">{t('aiStaffReplied')} · {L(staff.name)}</p>
            <p className="text-sm whitespace-pre-wrap">{ex.staffReply}</p>
          </div>
        </div>
      )}
    </>
  );
}

function FeedbackBtn({ active, onClick, title, children }: { active: boolean; onClick: () => void; title: string; children: React.ReactNode }) {
  return <button onClick={onClick} title={title} aria-label={title} className={cx('p-1.5 rounded-lg transition', active ? 'bg-brand-600 text-white' : 'text-ink-400 hover:bg-white dark:hover:bg-ink-700 hover:text-brand-600')}>{children}</button>;
}
