import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Paperclip, Send, CheckCheck, Check, ArrowRight, ArrowLeft, FileText, AlertCircle, Lock, Clock } from 'lucide-react';
import { useDB } from '../data/store';
import { addDocument, consultChatWindow, markThreadRead, sendMessage, setThread, threadWritable } from '../data/api';
import { useSession, useT } from '../lib/session';
import { Avatar, Badge, Select, cx, Empty, toast } from './ui';
import { fmtDate, fmtTime, relTime } from '../lib/format';
import { modeLabel, roleLabel } from '../lib/i18n';
import { readImage } from '../lib/image';
import { ModeIcon, serviceName } from './appointments';
import type { ChatMessage, ChatThread, DB } from '../data/types';

/** Image in a message: stored inline, or (consultation chats) as one of the patient's documents. */
export const attachmentSrc = (db: DB, att: NonNullable<ChatMessage['attachment']>) => att.dataUrl ?? (att.docId ? db.documents.find((d) => d.id === att.docId)?.dataUrl : undefined);

/** Sends a file in a thread. In a consultation chat, images are saved to the patient's documents so the dentist can show them and draw on them. */
export async function sendFile(db: DB, th: ChatThread, from: string, f: File, text = '') {
  if (f.type.startsWith('image/')) {
    let dataUrl: string;
    try { dataUrl = await readImage(f); } catch { return false; }
    if (th.appointmentId) {
      const fromStaff = db.users.find((u) => u.id === from)?.role !== 'patient';
      const docId = addDocument({ patientId: th.patientId, kind: 'upload', title: { fa: f.name, en: f.name }, date: new Date().toISOString(), dataUrl, mime: 'image/jpeg', uploadedBy: fromStaff ? 'staff' : 'patient', appointmentId: th.appointmentId });
      return sendMessage(th.id, from, text, { name: f.name, kind: 'image', docId });
    }
    return sendMessage(th.id, from, text, { name: f.name, dataUrl, kind: 'image' });
  }
  if (f.size > 1_000_000) return sendMessage(th.id, from, text, { name: f.name, kind: 'file' });
  return new Promise<boolean>((res) => { const r = new FileReader(); r.onload = () => res(!!sendMessage(th.id, from, text, { name: f.name, dataUrl: String(r.result), kind: 'file' })); r.readAsDataURL(f); });
}

const typingChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('dn-typing') : null;

export function ChatView({ threads, staff, header, initialId }: { threads: ChatThread[]; staff?: boolean; header?: React.ReactNode; initialId?: string }) {
  const { user } = useSession();
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const [activeId, setActiveId] = useState<string | null>(initialId ?? threads[0]?.id ?? null);
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const active = threads.find((th) => th.id === activeId) ?? null;
  const msgs = useMemo(() => db.messages.filter((m) => m.threadId === activeId).sort((a, b) => a.at.localeCompare(b.at)), [db.messages, activeId]);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const lastTyping = useRef(0);
  const Back = lang === 'fa' ? ArrowRight : ArrowLeft;

  useEffect(() => { if (!activeId && threads[0]) setActiveId(threads[0].id); }, [threads, activeId]);
  useEffect(() => { if (activeId && user) markThreadRead(activeId, user.id); }, [activeId, msgs.length, user]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs.length, activeId, typing]);
  useEffect(() => {
    if (!typingChannel) return;
    let timer: ReturnType<typeof setTimeout>;
    const h = (e: MessageEvent) => {
      if (e.data?.threadId === activeId && e.data?.userId !== user?.id) {
        setTyping(e.data.userId); clearTimeout(timer); timer = setTimeout(() => setTyping(null), 2500);
      }
    };
    typingChannel.addEventListener('message', h);
    return () => { typingChannel.removeEventListener('message', h); clearTimeout(timer); };
  }, [activeId, user]);

  const send = (attachment?: { name: string; dataUrl?: string; kind: 'image' | 'file' }) => {
    if (!active || !user || (!draft.trim() && !attachment)) return;
    sendMessage(active.id, user.id, draft.trim(), attachment);
    setDraft('');
  };
  const staffIds = new Set(db.users.filter((u) => u.role !== 'patient').map((u) => u.id));
  const nameOf = (id: string) => db.users.find((u) => u.id === id);

  const threadTitle = (th: ChatThread) => staff ? L(nameOf(th.patientId)?.name) : th.channel === 'dentist' ? L(nameOf(th.dentistId ?? '')?.name) : t('channelReception');
  const apptOf = (th: ChatThread) => (th.appointmentId ? db.appointments.find((a) => a.id === th.appointmentId) : undefined);
  const subjectOf = (th: ChatThread) => {
    const a = apptOf(th);
    return a ? `${L(serviceName(db, a.service))} · ${modeLabel(a.mode, lang)} · ${fmtDate(a.start, lang)}` : th.subject;
  };
  const writable = active ? threadWritable(db, active) : false;
  const activeAppt = active ? apptOf(active) : undefined;
  const win = activeAppt ? consultChatWindow(db, activeAppt) : undefined;
  const when = (ms: number) => `${fmtDate(new Date(ms).toISOString(), lang)} ${fmtTime(new Date(ms).toISOString(), lang)}`;

  return (
    <div className="grid md:grid-cols-[320px_1fr] h-[calc(100vh-12rem)] min-h-[480px] rounded-4xl overflow-hidden bg-white/90 dark:bg-ink-900/80 ring-1 ring-ink-100 dark:ring-ink-800 shadow-soft">
      {/* Thread list */}
      <div className={cx('border-e border-ink-100 dark:border-ink-800 flex flex-col min-h-0', mobileShowThread && 'hidden md:flex')}>
        {header}
        <div className="flex-1 overflow-y-auto">
          {threads.length === 0 && <Empty />}
          {threads.map((th) => {
            const tm = db.messages.filter((m) => m.threadId === th.id);
            const last = tm[tm.length - 1];
            const unread = tm.filter((m) => user && !m.readBy.includes(user.id) && m.from !== user.id).length;
            const waiting = staff && last && !staffIds.has(last.from);
            const other = staff ? nameOf(th.patientId) : th.channel === 'dentist' ? nameOf(th.dentistId ?? '') : null;
            return (
              <button key={th.id} onClick={() => { setActiveId(th.id); setMobileShowThread(true); }}
                className={cx('w-full flex gap-3 px-4 py-3.5 text-start border-b border-ink-50 dark:border-ink-800/60 transition',
                  th.id === activeId ? 'bg-brand-50/80 dark:bg-brand-900/20' : 'hover:bg-ink-50 dark:hover:bg-ink-800/50')}>
                {other ? <Avatar name={other.name} hue={other.avatarHue} size={40} /> : <img src="./brand/logo.svg" className="h-10 w-10 rounded-full" alt="" />}
                <span className="flex-1 min-w-0">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm truncate">{threadTitle(th)}</span>
                    {last && <span className="text-[10px] text-ink-400 shrink-0">{relTime(last.at, lang)}</span>}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-ink-500 truncate">{apptOf(th) && <ModeIcon mode={apptOf(th)!.mode} />}{subjectOf(th)}</span>
                  <span className="flex items-center gap-1.5 mt-1">
                    <span className="text-xs text-ink-400 truncate flex-1">{last?.text || (last?.attachment ? '📎 ' + last.attachment.name : '')}</span>
                    {unread > 0 && <span className="min-w-5 h-5 px-1 rounded-full bg-brand-600 text-white text-[10px] grid place-items-center">{unread}</span>}
                    {waiting && th.status === 'open' && <Badge tone={th.escalatedAt ? 'rose' : 'amber'}>{th.escalatedAt ? <AlertCircle size={10} /> : null}{t('waitingReply')}</Badge>}
                    {th.status === 'closed' && <Badge>{t('closed')}</Badge>}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Conversation */}
      <div className={cx('flex flex-col min-h-0', !mobileShowThread && 'hidden md:flex')}>
        {!active ? <div className="flex-1 grid place-items-center"><Empty text={t('noThread')} /></div> : (
          <>
            <div className="flex items-center gap-3 px-4 sm:px-5 h-16 border-b border-ink-100 dark:border-ink-800">
              <button className="md:hidden p-1.5 -ms-1.5" onClick={() => setMobileShowThread(false)}><Back size={20} /></button>
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{threadTitle(active)}</p>
                <p className="text-xs text-ink-500 truncate">{subjectOf(active)}{typing && <span className="text-brand-600 ms-2">· {t('typing')}</span>}</p>
              </div>
              {staff && (
                <div className="flex items-center gap-2">
                  <Select value={active.assigneeId ?? ''} onChange={(e) => setThread(active.id, { assigneeId: e.target.value || undefined })} className="!py-1.5 !text-xs w-36 hidden sm:block" aria-label={t('assignTo')}>
                    <option value="">{t('assignTo')}…</option>
                    {db.users.filter((u) => u.role !== 'patient' && u.active).map((u) => <option key={u.id} value={u.id}>{L(u.name)}</option>)}
                  </Select>
                  <button onClick={() => setThread(active.id, { status: active.status === 'open' ? 'closed' : 'open' })} className="text-xs px-3 h-8 rounded-lg ring-1 ring-ink-200 dark:ring-ink-700 hover:bg-ink-50 dark:hover:bg-ink-800 whitespace-nowrap">
                    {active.status === 'open' ? t('closeThread') : t('reopen')}
                  </button>
                </div>
              )}
            </div>
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-3 bg-[radial-gradient(circle_at_1px_1px,rgba(139,92,246,0.08)_1px,transparent_0)] [background-size:18px_18px]">
              {msgs.map((m, i) => {
                const fromStaff = staffIds.has(m.from);
                const isMe = staff ? fromStaff : m.from === user?.id || !fromStaff;
                const author = nameOf(m.from);
                const newDay = i === 0 || fmtDate(msgs[i - 1].at, lang) !== fmtDate(m.at, lang);
                const seen = m.readBy.some((r) => r !== m.from);
                return (
                  <div key={m.id}>
                    {newDay && <div className="text-center my-3"><span className="text-[11px] text-ink-400 bg-white/80 dark:bg-ink-800 rounded-full px-3 py-1">{fmtDate(m.at, lang)}</span></div>}
                    <div className={cx('flex items-end gap-2', isMe ? 'flex-row-reverse' : '')}>
                      {!isMe && author && <Avatar name={author.name} hue={author.avatarHue} size={28} />}
                      <div className={cx('max-w-[78%] rounded-3xl px-4 py-2.5 shadow-sm', isMe ? 'bg-gradient-to-br from-brand-500 to-brand-700 text-white rounded-ee-md' : 'bg-white dark:bg-ink-800 ring-1 ring-ink-100 dark:ring-ink-700 rounded-es-md')}>
                        {!isMe && !staff && author && <p className="text-[11px] font-semibold text-brand-600 dark:text-brand-300 mb-0.5">{L(author.name)}{author.role === 'receptionist' && ` · ${roleLabel('receptionist', lang)}`}</p>}
                        {staff && isMe && author && m.from !== user?.id && <p className="text-[11px] font-semibold text-brand-100 mb-0.5">{L(author.name)}</p>}
                        {m.attachment && (m.attachment.kind === 'image' && attachmentSrc(db, m.attachment)
                          ? <img src={attachmentSrc(db, m.attachment)} alt={m.attachment.name} className="rounded-2xl max-h-52 mb-1.5" />
                          : <span className="flex items-center gap-2 text-sm mb-1"><FileText size={16} />{m.attachment.name}</span>)}
                        {m.text && <p className="text-sm whitespace-pre-wrap leading-relaxed">{m.text}</p>}
                        <span className={cx('flex items-center gap-1 justify-end text-[10px] mt-1', isMe ? 'text-brand-100' : 'text-ink-400')}>
                          {fmtTime(m.at, lang)}{isMe && (seen ? <CheckCheck size={13} /> : <Check size={13} />)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
              {typing && (
                <div className="flex items-center gap-1 ps-10">
                  {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 rounded-full bg-brand-400 animate-pulse2" style={{ animationDelay: `${i * 0.2}s` }} />)}
                </div>
              )}
              <div ref={endRef} />
            </div>
            {activeAppt && win && (
              <div className={cx('flex flex-wrap items-center gap-2 px-4 py-2.5 text-xs border-t', writable ? 'bg-brand-50/70 dark:bg-brand-900/20 text-brand-800 dark:text-brand-200 border-brand-100 dark:border-brand-900/40' : 'bg-ink-50 dark:bg-ink-800/60 text-ink-600 dark:text-ink-300 border-ink-100 dark:border-ink-800')} data-testid="consult-chat-window">
                {writable ? <Clock size={14} /> : <Lock size={14} />}
                <span className="flex-1">{writable ? t('chatOpenUntil', { when: when(win.closes) }) : Date.now() < win.opens ? t('chatNotYet', { when: when(win.opens) }) : t('chatClosedNote', { when: when(win.closes) })}</span>
                {!writable && !staff && Date.now() >= win.closes && <Link to="/book" className="font-semibold text-brand-600 hover:underline">{t('bookConsult')}</Link>}
              </div>
            )}
            {writable && <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-2 p-3 border-t border-ink-100 dark:border-ink-800">
              <label className="p-2.5 rounded-xl text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800 cursor-pointer" title={t('upload')}>
                <Paperclip size={20} />
                <input type="file" className="hidden" onChange={async (e) => {
                  const f = e.target.files?.[0]; e.target.value = ''; if (!f || !user) return;
                  if (!(await sendFile(db, active, user.id, f, draft.trim()))) toast(t('tooLarge'), 'warn'); else setDraft('');
                }} />
              </label>
              <textarea value={draft} rows={1} placeholder={t('typeMessage')}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (Date.now() - lastTyping.current > 1200) { lastTyping.current = Date.now(); typingChannel?.postMessage({ threadId: activeId, userId: user?.id }); }
                }}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
                className="flex-1 resize-none max-h-32 rounded-2xl bg-ink-50 dark:bg-ink-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
              <button type="submit" disabled={!draft.trim()} className="h-11 w-11 grid place-items-center rounded-2xl bg-brand-600 text-white disabled:opacity-40 shadow-glow">
                <Send size={18} className="rtl:-scale-x-100" />
              </button>
            </form>}
          </>
        )}
      </div>
    </div>
  );
}
