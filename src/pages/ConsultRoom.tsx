import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Mic, MicOff, Video, VideoOff, PhoneOff, MessageSquare, ShieldCheck, Send, FolderOpen, Upload, X, PenLine, MoveUpRight, Circle, Type, Undo2,
  Eraser, ScanLine, FileText, Eye, Phone, PhoneCall, Paperclip, ClipboardList, Smile, LogOut, MessagesSquare, Link2, ExternalLink,
} from 'lucide-react';
import { useDB, uid } from '../data/store';
import { addDocument, addMark, clearMarks, consultChatWindow, markThreadRead, openConsultThread, sendMessage, setAppointmentStatus, setSharedDoc, threadWritable, undoMark } from '../data/api';
import { useSession, useT } from '../lib/session';
import { Avatar, Button, Modal, cx, toast } from '../components/ui';
import { ModeIcon, serviceName } from '../components/appointments';
import { attachmentSrc, sendFile } from '../components/ChatView';
import { DocStage, MARK_COLORS, type Tool } from '../components/AnnotatedDoc';
import { FindingsBoard } from '../components/teeth/Findings';
import { PlanEditor } from './patient/Plans';
import { fmtDate, fmtTime, toDigits } from '../lib/format';
import { docKindLabel, modeLabel, roleLabel } from '../lib/i18n';
import { readImage } from '../lib/image';
import type { Appointment, TreatmentPlan, User } from '../data/types';
import { OpenLink } from '../components/XrayLink';

/**
 * One room for every online consultation. Video: camera call (simulated in the demo). Phone: the dentist calls the
 * patient's number and both use this page to look at documents. Chat: text and photos. In all three the dentist can
 * show the patient's X-rays and photos and draw on them, update the dental chart, and suggest a treatment plan.
 */
export function ConsultRoom() {
  const { id } = useParams();
  const { user } = useSession();
  const { t, L, lang } = useT();
  const nav = useNavigate();
  const db = useDB((d) => d);
  const appt = db.appointments.find((a) => a.id === id);
  const mode = appt?.mode ?? 'video';
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cam, setCam] = useState(true);
  const [mic, setMic] = useState(true);
  const [camErr, setCamErr] = useState(false);
  const [joined, setJoined] = useState(mode === 'chat');
  const [left, setLeft] = useState(false);
  const [secs, setSecs] = useState(0);
  const [panel, setPanel] = useState<'docs' | 'chat' | null>(null);
  const [chart, setChart] = useState(false);
  const [plan, setPlan] = useState<TreatmentPlan | null>(null);

  useEffect(() => { if (appt) openConsultThread(appt.id); }, [appt?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (mode !== 'video') { const j = setTimeout(() => setJoined(true), mode === 'phone' ? 1500 : 0); return () => clearTimeout(j); }
    let cancelled = false;
    navigator.mediaDevices?.getUserMedia({ video: true, audio: true })
      .then((s) => { if (cancelled) { s.getTracks().forEach((x) => x.stop()); return; } streamRef.current = s; if (videoRef.current) videoRef.current.srcObject = s; })
      .catch(() => setCamErr(true));
    const j = setTimeout(() => setJoined(true), 2500);
    return () => { cancelled = true; clearTimeout(j); streamRef.current?.getTracks().forEach((x) => x.stop()); };
  }, [mode]);
  const ended = left || appt?.status === 'completed';
  useEffect(() => { if (!joined || ended) return; const i = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(i); }, [joined, ended]);
  useEffect(() => { streamRef.current?.getVideoTracks().forEach((tr) => (tr.enabled = cam)); }, [cam]);
  useEffect(() => { streamRef.current?.getAudioTracks().forEach((tr) => (tr.enabled = mic)); }, [mic]);
  useEffect(() => { if (ended) streamRef.current?.getTracks().forEach((x) => x.stop()); }, [ended]);

  if (!appt || !user) return <div className="p-10 text-center">404 · <Link to="/" className="text-brand-600">{t('back')}</Link></div>;
  const staff = user.role !== 'patient';
  const otherId = staff ? appt.patientId : appt.dentistId;
  const other = db.users.find((u) => u.id === otherId)!;
  const shared = appt.sharedDocId ? db.documents.find((d) => d.id === appt.sharedDocId) : undefined;
  const mmss = toDigits(`${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`, lang);
  // In a chat consultation the conversation is the main stage; it moves to the side while a document is shown.
  // In a chat consultation the chat moves to the side while a document is on screen (wide screens only; on a phone it would cover the document).
  const wide = typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches;
  const chatAside = panel === 'chat' || (mode === 'chat' && !!shared && panel !== 'docs' && wide);
  const back = staff ? '/admin/calendar' : '/appointments';

  const endConsult = () => {
    if (staff) {
      if (!confirm(t('endConsultConfirm', { h: db.settings.followUpChatHours }))) return;
      setAppointmentStatus(appt.id, 'completed', user.id);
    }
    setLeft(true);
  };
  const newPlan = (): TreatmentPlan => ({
    id: uid('plan'), patientId: appt.patientId, dentistId: appt.dentistId, title: serviceName(db, appt.service) ?? { fa: '', en: '' },
    createdAt: new Date().toISOString(), status: 'proposed', items: [], revisions: [], appointmentId: appt.id,
  });

  if (ended) {
    const w = consultChatWindow(db, appt);
    const open = !!appt.threadId && Date.now() < w.closes;
    const until = `${fmtDate(new Date(w.closes).toISOString(), lang)} ${fmtTime(new Date(w.closes).toISOString(), lang)}`;
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-to-br from-brand-950 via-ink-950 to-brand-900 text-white p-6">
        <div className="text-center max-w-md" data-testid="consult-ended">
          <div className="mx-auto grid place-items-center h-16 w-16 rounded-3xl bg-white/10"><PhoneOff size={28} /></div>
          <h1 className="text-2xl font-bold mt-4">{t('consultEnded')}</h1>
          {secs > 0 && <p className="text-brand-200 mt-1 tabular-nums">{mmss}</p>}
          {open && <p className="text-sm text-white/80 mt-4 leading-relaxed">{t('followUpUntil', { name: L(staff ? db.users.find((u) => u.id === appt.patientId)?.name : db.users.find((u) => u.id === appt.dentistId)?.name), when: until })}</p>}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {open && <Link to={staff ? `/admin/inbox?thread=${appt.threadId}` : `/chat?thread=${appt.threadId}`}><Button icon={<MessagesSquare size={16} />}>{t('followUpChat')}</Button></Link>}
            <Button variant="secondary" onClick={() => nav(back)}>{t('back')}</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-brand-950 via-ink-950 to-brand-900 text-white">
      <header className="flex items-center justify-between gap-3 px-5 h-16">
        <div className="flex items-center gap-3 min-w-0">
          <img src="./brand/logo.svg" className="h-9 w-9 rounded-xl shrink-0" alt="" />
          <div className="leading-tight min-w-0">
            <p className="font-semibold text-sm truncate flex items-center gap-1.5"><ModeIcon mode={appt.mode} size={14} />{modeLabel(appt.mode, lang)} · {L(serviceName(db, appt.service))}</p>
            <p className="text-[11px] text-brand-200 flex items-center gap-1 truncate"><ShieldCheck size={12} />{mode === 'video' ? t('videoDemo') : `${L(other.name)} · ${fmtTime(appt.start, lang)}`}</p>
          </div>
        </div>
        {mode !== 'chat' && <span className="tabular-nums text-sm bg-white/10 rounded-full px-3 py-1 whitespace-nowrap shrink-0">{joined ? mmss : t('connecting')}</span>}
      </header>

      <div className="flex-1 flex gap-4 px-4 pb-4 min-h-0">
        <div className="flex-1 relative rounded-4xl overflow-hidden bg-ink-900/60 ring-1 ring-white/10 flex flex-col min-h-[60vh] min-w-0">
          {shared ? <SharedDoc appt={appt} docId={shared.id} user={user} />
            : mode === 'chat' ? <ThreadPane appt={appt} user={user} big />
              : mode === 'phone' ? <PhoneStage appt={appt} user={user} other={other} joined={joined} />
                : (
                  <div className="flex-1 grid place-items-center">
                    <div className="text-center">
                      <div className="relative inline-block">
                        {joined && <span className="absolute inset-0 rounded-full ring-4 ring-brand-400/60 animate-ping" />}
                        <Avatar name={other.name} hue={other.avatarHue} size={140} className="relative ring-4 ring-white/10" />
                      </div>
                      <p className="mt-5 text-lg font-semibold">{L(other.name)}</p>
                      <p className="text-sm text-brand-200 mt-1">{joined ? `${L(other.name)} ${t('joined')}` : `${t('waitingFor')} ${L(other.name)}…`}</p>
                    </div>
                  </div>
                )}
          {/* the other person shrinks to a tile while a document is on screen */}
          {shared && mode !== 'chat' && (
            <div className="absolute top-4 end-4 w-32 sm:w-44 aspect-video rounded-2xl ring-2 ring-white/20 bg-ink-800 shadow-2xl grid place-items-center z-20">
              <div className="text-center"><Avatar name={other.name} hue={other.avatarHue} size={40} className="mx-auto" /><p className="text-[10px] mt-1 px-1 truncate">{L(other.name)}</p></div>
            </div>
          )}
          {mode === 'video' && (
            <div className={cx('absolute bottom-4 end-4 aspect-video rounded-2xl overflow-hidden ring-2 ring-white/20 bg-ink-800 shadow-2xl z-20', shared ? 'w-24 sm:w-32' : 'w-40 sm:w-56')}>
              {!camErr && <video ref={videoRef} autoPlay muted playsInline className={cx('w-full h-full object-cover -scale-x-100', !cam && 'hidden')} />}
              {(camErr || !cam) && <div className="w-full h-full grid place-items-center"><Avatar name={user.name} hue={user.avatarHue} size={56} /></div>}
              {!mic && <span className="absolute top-2 start-2 bg-rose-500 rounded-full p-1"><MicOff size={12} /></span>}
            </div>
          )}
          {mode === 'video' && camErr && !shared && <p className="absolute top-4 inset-x-4 text-center text-xs text-amber-200">{t('noCamera')}</p>}
        </div>

        {panel === 'docs' && <DocsPanel appt={appt} user={user} onClose={() => setPanel(null)} />}
        {chatAside && (
          <aside className="absolute md:static z-30 inset-x-4 bottom-24 sm:bottom-28 md:inset-auto h-[55vh] md:h-auto md:w-80 flex flex-col rounded-4xl bg-ink-950/95 md:bg-white/5 ring-1 ring-white/10 overflow-hidden backdrop-blur" data-testid="chat-panel">
            <ThreadPane appt={appt} user={user} />
          </aside>
        )}
      </div>

      <footer className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-3 pb-5 sm:pb-6 px-3">
        {mode === 'video' && <CtrlBtn on={mic} onClick={() => setMic(!mic)} label={mic ? t('mute') : t('unmute')}>{mic ? <Mic /> : <MicOff />}</CtrlBtn>}
        {mode === 'video' && <CtrlBtn on={cam} onClick={() => setCam(!cam)} label={cam ? t('camOff') : t('camOn')}>{cam ? <Video /> : <VideoOff />}</CtrlBtn>}
        <CtrlBtn on={panel !== 'docs'} onClick={() => setPanel(panel === 'docs' ? null : 'docs')} label={t('sharedDocs')}><FolderOpen /></CtrlBtn>
        {(mode !== 'chat' || shared) && <CtrlBtn on={!chatAside} onClick={() => setPanel(chatAside ? null : 'chat')} label={t('consultChat')}><MessageSquare /></CtrlBtn>}
        <CtrlBtn on={!chart} onClick={() => setChart(true)} label={staff ? t('updateChart') : t('chartTitle')}><Smile /></CtrlBtn>
        {staff && <CtrlBtn on onClick={() => setPlan(newPlan())} label={t('suggestPlan')}><ClipboardList /></CtrlBtn>}
        <button onClick={endConsult} aria-label={staff ? t('endConsult') : t('leave')} data-testid="end-consult"
          className="h-11 sm:h-14 px-4 sm:px-6 rounded-full bg-rose-600 hover:bg-rose-500 font-semibold inline-flex items-center gap-2 shadow-lg whitespace-nowrap">
          {staff ? <PhoneOff size={20} /> : <LogOut size={20} />}<span className="hidden sm:inline">{staff ? t('endConsult') : t('leave')}</span>
        </button>
      </footer>

      {chart && (
        <Modal open wide="xl" onClose={() => setChart(false)} title={staff ? t('updateChart') : t('chartTitle')}>
          <FindingsBoard patientId={appt.patientId} appointmentId={appt.id} dentistId={appt.dentistId} editable={staff} />
        </Modal>
      )}
      {plan && <PlanEditor plan={plan} isNew onClose={() => setPlan(null)} />}
    </div>
  );
}

function CtrlBtn({ on, onClick, label, children }: { on: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} title={label} aria-label={label}
      className={cx('h-11 w-11 sm:h-14 sm:w-14 rounded-full grid place-items-center transition [&>svg]:h-5 [&>svg]:w-5 sm:[&>svg]:h-6 sm:[&>svg]:w-6', on ? 'bg-white/10 hover:bg-white/20' : 'bg-white text-ink-900')}>
      {children}
    </button>
  );
}

/** Phone consultation: the dentist sees the patient's number to call; the patient is told the dentist will call. */
function PhoneStage({ appt, user, other, joined }: { appt: Appointment; user: User; other: User; joined: boolean }) {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const staff = user.role !== 'patient';
  const patient = db.users.find((u) => u.id === appt.patientId)!;
  return (
    <div className="flex-1 grid place-items-center p-6">
      <div className="text-center max-w-md" data-testid="phone-stage">
        <div className="relative inline-block">
          {joined && <span className="absolute inset-0 rounded-full ring-4 ring-emerald-400/50 animate-ping" />}
          <Avatar name={other.name} hue={other.avatarHue} size={120} className="relative ring-4 ring-white/10" />
          <span className="absolute -bottom-1 -end-1 grid place-items-center h-10 w-10 rounded-full bg-emerald-500 ring-4 ring-ink-950"><PhoneCall size={18} /></span>
        </div>
        <p className="mt-5 text-lg font-semibold">{L(other.name)}</p>
        {staff ? (
          <>
            <a href={`tel:${patient.phone.replace(/\s/g, '')}`} className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-500 px-5 h-12 font-semibold" dir="ltr">
              <Phone size={18} />{toDigits(patient.phone, lang)}
            </a>
            <p className="text-sm text-white/70 mt-4 leading-relaxed">{t('phoneConsultHint')}</p>
          </>
        ) : (
          <>
            <p className="text-sm text-brand-200 mt-2">{t('dentistWillCall', { name: L(other.name) })}</p>
            <p className="mt-3 text-sm">{t('yourNumber')}: <b dir="ltr">{toDigits(patient.phone, lang)}</b></p>
            <p className="text-sm text-white/70 mt-4 leading-relaxed">{t('phoneConsultPatientHint')}</p>
          </>
        )}
      </div>
    </div>
  );
}

/** The consultation chat (same messages as the follow-up chat in the inbox). Staff can put a sent photo on screen to draw on it. */
function ThreadPane({ appt, user, big }: { appt: Appointment; user: User; big?: boolean }) {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const th = db.threads.find((x) => x.id === appt.threadId);
  const msgs = useMemo(() => db.messages.filter((m) => m.threadId === appt.threadId).sort((a, b) => a.at.localeCompare(b.at)), [db.messages, appt.threadId]);
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const staff = user.role !== 'patient';
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [msgs.length]);
  useEffect(() => { if (th) markThreadRead(th.id, user.id); }, [th, msgs.length, user.id]);
  if (!th) return <div className="flex-1 grid place-items-center text-sm text-white/50">…</div>;
  const writable = threadWritable(db, th);
  const send = () => { if (draft.trim() && sendMessage(th.id, user.id, draft.trim())) setDraft(''); };
  return (
    <div className={cx('flex-1 flex flex-col min-h-0', big && 'max-w-3xl w-full mx-auto')} data-testid="consult-thread">
      <p className="px-4 py-3 font-semibold text-sm border-b border-white/10 flex items-center gap-2"><MessageSquare size={15} />{t('consultChat')}</p>
      <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2">
        {big && msgs.length === 0 && <p className="text-sm text-white/60 text-center py-10">{t('chatConsultHint')}</p>}
        {msgs.map((m) => {
          const me = m.from === user.id || (staff && db.users.find((u) => u.id === m.from)?.role !== 'patient');
          const src = m.attachment && attachmentSrc(db, m.attachment);
          const author = db.users.find((u) => u.id === m.from);
          return (
            <div key={m.id} className={cx('max-w-[85%] rounded-2xl px-3 py-2 text-sm', me ? 'ms-auto bg-brand-600' : 'bg-white/10')}>
              {!me && author && <p className="text-[10px] text-brand-200 font-semibold mb-0.5">{L(author.name)}{author.role === 'receptionist' && ` · ${roleLabel('receptionist', lang)}`}</p>}
              {src && m.attachment?.kind === 'image' && (
                <div className="relative">
                  <img src={src} alt={m.attachment.name} className="rounded-xl max-h-48 mb-1" />
                  {staff && m.attachment.docId && (
                    <button onClick={() => setSharedDoc(appt.id, m.attachment!.docId!)} className="absolute bottom-2 start-2 inline-flex items-center gap-1 rounded-full bg-ink-950/80 px-2 py-1 text-[11px] hover:bg-ink-950">
                      <PenLine size={11} />{t('showDoc')}
                    </button>
                  )}
                </div>
              )}
              {m.text && <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>}
              <p className={cx('text-[10px] mt-0.5', me ? 'text-brand-100' : 'text-white/40')}>{fmtTime(m.at, lang)}</p>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      {writable && (
        <form className="flex items-center gap-2 p-3 border-t border-white/10" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <label className="p-2 rounded-xl hover:bg-white/10 cursor-pointer" title={t('upload')} aria-label={t('upload')}>
            <Paperclip size={18} />
            <input type="file" accept="image/*" className="hidden" data-testid="thread-upload" onChange={async (e) => {
              const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
              if (!(await sendFile(db, th, user.id, f))) toast(t('tooLarge'), 'warn');
            }} />
          </label>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t('typeMessage')} aria-label={t('typeMessage')}
            className="flex-1 min-w-0 bg-white/10 rounded-xl px-3 h-10 text-sm placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-brand-400" />
          <button className="p-2.5 rounded-xl bg-brand-600 disabled:opacity-40" disabled={!draft.trim()} aria-label={t('send')}><Send size={16} className="rtl:-scale-x-100" /></button>
        </form>
      )}
    </div>
  );
}

/** The patient's documents. Files sent with this request come first. Either side can put one on screen or upload a new photo. */
function DocsPanel({ appt, user, onClose }: { appt: Appointment; user: User; onClose: () => void }) {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const fileRef = useRef<HTMLInputElement>(null);
  const docs = db.documents.filter((d) => d.patientId === appt.patientId && d.kind !== 'invoice')
    .sort((a, b) => Number(b.appointmentId === appt.id) - Number(a.appointmentId === appt.id) || b.date.localeCompare(a.date));
  const upload = async (f: File) => {
    let dataUrl: string;
    try { dataUrl = await readImage(f); } catch { toast(t('tooLarge'), 'warn'); return; }
    const id = addDocument({ patientId: appt.patientId, kind: 'upload', title: { fa: f.name, en: f.name }, date: new Date().toISOString(), dataUrl, mime: 'image/jpeg', uploadedBy: user.role === 'patient' ? 'patient' : 'staff', appointmentId: appt.id });
    setSharedDoc(appt.id, id);
  };
  return (
    <aside className="absolute md:static z-30 inset-x-4 bottom-24 sm:bottom-28 md:inset-auto max-h-[55vh] md:max-h-none md:w-80 flex flex-col rounded-4xl bg-ink-950/95 md:bg-white/5 ring-1 ring-white/10 overflow-hidden backdrop-blur" data-testid="docs-panel">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <p className="font-semibold text-sm">{t('sharedDocs')}</p>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10" aria-label={t('close')}><X size={16} /></button>
      </div>
      <div className="p-3 border-b border-white/10">
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
        <button onClick={() => fileRef.current?.click()} className="w-full flex items-center justify-center gap-2 rounded-2xl border border-dashed border-white/25 py-2.5 text-sm hover:bg-white/5">
          <Upload size={15} />{t('uploadInCall')}
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {docs.map((d) => {
          // A link to another practice's X-ray opens in a new tab; it cannot be put on screen or drawn on.
          if (d.kind === 'link') return (
            <OpenLink key={d.id} doc={d} className="w-full flex items-center gap-3 rounded-2xl p-2.5 text-start transition hover:bg-white/10">
              <span className="grid place-items-center h-10 w-10 shrink-0 rounded-xl bg-white/10"><Link2 size={17} /></span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm truncate">{L(d.title)}</span>
                <span className="block text-[11px] text-white/50">{d.appointmentId === appt.id ? <b className="text-gold-300">{t('sentWithRequest')}</b> : docKindLabel(d.kind, lang)} · {t('linkNoDraw')}</span>
              </span>
              <span className="text-[11px] rounded-full px-2 py-0.5 shrink-0 bg-white/10 inline-flex items-center gap-1"><ExternalLink size={11} />{t('openLink')}</span>
            </OpenLink>
          );
          const on = appt.sharedDocId === d.id;
          const marks = db.marks.filter((m) => m.docId === d.id).length;
          return (
            <button key={d.id} onClick={() => setSharedDoc(appt.id, on ? null : d.id)}
              className={cx('w-full flex items-center gap-3 rounded-2xl p-2.5 text-start transition', on ? 'bg-brand-600/40 ring-1 ring-brand-400' : 'hover:bg-white/10')}>
              {d.dataUrl && d.mime?.startsWith('image/')
                ? <img src={d.dataUrl} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
                : <span className="grid place-items-center h-10 w-10 shrink-0 rounded-xl bg-white/10">{d.kind.startsWith('xray') ? <ScanLine size={17} /> : <FileText size={17} />}</span>}
              <span className="flex-1 min-w-0">
                <span className="block text-sm truncate">{L(d.title)}</span>
                <span className="block text-[11px] text-white/50">
                  {d.appointmentId === appt.id ? <b className="text-gold-300">{t('sentWithRequest')}</b> : docKindLabel(d.kind, lang)} · {fmtDate(d.date, lang)}{marks > 0 && ` · ✎ ${toDigits(marks, lang)}`}
                </span>
              </span>
              <span className={cx('text-[11px] rounded-full px-2 py-0.5 shrink-0', on ? 'bg-brand-400 text-ink-950 font-semibold' : 'bg-white/10')}>{on ? t('sharingNow') : <span className="inline-flex items-center gap-1"><Eye size={11} />{t('showDoc')}</span>}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}

/** The shared document on the main stage. The dentist gets drawing tools; the patient sees every mark as it is made. */
function SharedDoc({ appt, docId, user }: { appt: Appointment; docId: string; user: User }) {
  const { t, L } = useT();
  const db = useDB((d) => d);
  const doc = db.documents.find((d) => d.id === docId)!;
  const marks = db.marks.filter((m) => m.docId === docId);
  const canDraw = user.role !== 'patient';
  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState(MARK_COLORS[0]);
  const tools: { k: Tool; icon: React.ReactNode; label: string }[] = [
    { k: 'pen', icon: <PenLine size={16} />, label: t('pen') },
    { k: 'arrow', icon: <MoveUpRight size={16} />, label: t('arrow') },
    { k: 'circle', icon: <Circle size={16} />, label: t('circle') },
    { k: 'text', icon: <Type size={16} />, label: t('textTool') },
  ];
  return (
    <div className="flex-1 flex flex-col p-3 sm:p-4 gap-3 min-h-0">
      <div className={cx('flex flex-wrap items-center gap-2', appt.mode !== 'chat' && 'pe-36 sm:pe-48')}>
        <span className="text-sm font-medium truncate max-w-[16rem]">{L(doc.title)}</span>
        {canDraw ? (
          <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-white/10 p-1" data-testid="mark-tools">
            {tools.map((x) => (
              <button key={x.k} onClick={() => setTool(x.k)} title={x.label} aria-label={x.label} aria-pressed={tool === x.k}
                className={cx('h-8 w-8 grid place-items-center rounded-xl', tool === x.k ? 'bg-white text-ink-900' : 'hover:bg-white/10')}>{x.icon}</button>
            ))}
            <span className="w-px h-5 bg-white/20 mx-1" />
            {MARK_COLORS.map((c) => (
              <button key={c} onClick={() => setColor(c)} aria-label={c} className={cx('h-6 w-6 rounded-full ring-2', color === c ? 'ring-white' : 'ring-transparent')} style={{ background: c }} />
            ))}
            <span className="w-px h-5 bg-white/20 mx-1" />
            <button onClick={() => undoMark(docId, user.id)} title={t('undo')} aria-label={t('undo')} className="h-8 w-8 grid place-items-center rounded-xl hover:bg-white/10"><Undo2 size={16} /></button>
            <button onClick={() => clearMarks(docId, appt.id)} title={t('clearMarks')} aria-label={t('clearMarks')} className="h-8 w-8 grid place-items-center rounded-xl hover:bg-white/10"><Eraser size={16} /></button>
          </div>
        ) : (
          <span className="text-xs text-brand-200">{t('patientSees')}</span>
        )}
        <Button size="sm" variant="secondary" icon={<X size={14} />} onClick={() => setSharedDoc(appt.id, null)}>{t('stopSharing')}</Button>
      </div>
      {canDraw && <p className="text-[11px] text-white/50 -mt-1">{t('drawHint')}</p>}
      <div className="flex-1 grid place-items-center min-h-0">
        {/* 16:9 stage, as large as fits both the width and the height left above the controls */}
        <DocStage doc={doc} marks={marks} tool={canDraw ? tool : null} color={color} className="ring-1 ring-white/10 shadow-2xl" style={{ width: 'min(100%, calc((100vh - 270px) * 16 / 9))' }}
          onMark={canDraw ? (m) => addMark({ ...m, docId, appointmentId: appt.id, byUserId: user.id }) : undefined} />
      </div>
    </div>
  );
}
