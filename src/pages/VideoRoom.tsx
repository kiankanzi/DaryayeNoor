import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Mic, MicOff, Video, VideoOff, PhoneOff, MessageSquare, ShieldCheck, Send, FolderOpen, Upload, X, PenLine, MoveUpRight, Circle, Type, Undo2, Eraser, ScanLine, FileText, Eye } from 'lucide-react';
import { useDB } from '../data/store';
import { addDocument, addMark, clearMarks, setSharedDoc, undoMark } from '../data/api';
import { useSession, useT } from '../lib/session';
import { Avatar, Button, cx, toast } from '../components/ui';
import { serviceName } from '../components/appointments';
import { DocStage, MARK_COLORS, type Tool } from '../components/AnnotatedDoc';
import { fmtDate, toDigits } from '../lib/format';
import { docKindLabel } from '../lib/i18n';
import type { Appointment, User } from '../data/types';

// Simulated video visit. In production this page embeds the clinic's video provider (WebRTC).
export function VideoRoom() {
  const { id } = useParams();
  const { user } = useSession();
  const { t, L, lang } = useT();
  const nav = useNavigate();
  const db = useDB((d) => d);
  const appt = db.appointments.find((a) => a.id === id);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cam, setCam] = useState(true);
  const [mic, setMic] = useState(true);
  const [camErr, setCamErr] = useState(false);
  const [joined, setJoined] = useState(false);
  const [ended, setEnded] = useState(false);
  const [secs, setSecs] = useState(0);
  const [panel, setPanel] = useState<'docs' | 'chat' | null>(null);
  const chatOpen = panel === 'chat';
  const [msgs, setMsgs] = useState<{ me: boolean; text: string }[]>([]);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    let cancelled = false;
    navigator.mediaDevices?.getUserMedia({ video: true, audio: true })
      .then((s) => { if (cancelled) { s.getTracks().forEach((x) => x.stop()); return; } streamRef.current = s; if (videoRef.current) videoRef.current.srcObject = s; })
      .catch(() => setCamErr(true));
    const j = setTimeout(() => setJoined(true), 2500);
    return () => { cancelled = true; clearTimeout(j); streamRef.current?.getTracks().forEach((x) => x.stop()); };
  }, []);
  useEffect(() => { if (!joined || ended) return; const i = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(i); }, [joined, ended]);
  useEffect(() => { streamRef.current?.getVideoTracks().forEach((tr) => (tr.enabled = cam)); }, [cam]);
  useEffect(() => { streamRef.current?.getAudioTracks().forEach((tr) => (tr.enabled = mic)); }, [mic]);
  useEffect(() => {
    if (!joined) return;
    const greet = setTimeout(() => setMsgs((m) => [...m, { me: false, text: lang === 'fa' ? 'سلام، صدای من را دارید؟ 🙂' : 'Hi, can you hear me? 🙂' }]), 1800);
    return () => clearTimeout(greet);
  }, [joined, lang]);

  if (!appt || !user) return <div className="p-10 text-center">404 · <Link to="/" className="text-brand-600">{t('back')}</Link></div>;
  const otherId = user.id === appt.patientId || user.role === 'patient' ? appt.dentistId : appt.patientId;
  const other = db.users.find((u) => u.id === otherId)!;
  const shared = appt.sharedDocId ? db.documents.find((d) => d.id === appt.sharedDocId) : undefined;
  const mmss = toDigits(`${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`, lang);

  const end = () => { streamRef.current?.getTracks().forEach((x) => x.stop()); setEnded(true); };

  if (ended) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-to-br from-brand-950 via-ink-950 to-brand-900 text-white p-6">
        <div className="text-center">
          <div className="mx-auto grid place-items-center h-16 w-16 rounded-3xl bg-white/10"><PhoneOff size={28} /></div>
          <h1 className="text-2xl font-bold mt-4">{t('callEnded')}</h1>
          <p className="text-brand-200 mt-1 tabular-nums">{mmss}</p>
          <Button className="mt-6" variant="secondary" onClick={() => nav(user.role === 'patient' ? '/appointments' : '/admin/calendar')}>{t('back')}</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-brand-950 via-ink-950 to-brand-900 text-white">
      <header className="flex items-center justify-between px-5 h-16">
        <div className="flex items-center gap-3">
          <img src="./brand/logo.svg" className="h-9 w-9 rounded-xl" alt="" />
          <div className="leading-tight">
            <p className="font-semibold text-sm">{t('videoRoom')} · {L(serviceName(db, appt.service))}</p>
            <p className="text-[11px] text-brand-200 flex items-center gap-1"><ShieldCheck size={12} />{t('videoDemo')}</p>
          </div>
        </div>
        <span className="tabular-nums text-sm bg-white/10 rounded-full px-3 py-1 whitespace-nowrap shrink-0">{joined ? mmss : t('connecting')}</span>
      </header>

      <div className="flex-1 flex gap-4 px-4 pb-4 min-h-0">
        <div className="flex-1 relative rounded-4xl overflow-hidden bg-ink-900/60 ring-1 ring-white/10 flex flex-col min-h-[60vh] min-w-0">
          {shared ? (
            <SharedDoc appt={appt} docId={shared.id} user={user} />
          ) : (
            <div className="flex-1 grid place-items-center">
              {/* remote participant (simulated) */}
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
          {/* remote participant shrinks to a tile while a document is on screen */}
          {shared && (
            <div className="absolute top-4 end-4 w-32 sm:w-44 aspect-video rounded-2xl ring-2 ring-white/20 bg-ink-800 shadow-2xl grid place-items-center z-20">
              <div className="text-center"><Avatar name={other.name} hue={other.avatarHue} size={40} className="mx-auto" /><p className="text-[10px] mt-1 px-1 truncate">{L(other.name)}</p></div>
            </div>
          )}
          {/* self view */}
          <div className={cx('absolute bottom-4 end-4 aspect-video rounded-2xl overflow-hidden ring-2 ring-white/20 bg-ink-800 shadow-2xl z-20', shared ? 'w-24 sm:w-32' : 'w-40 sm:w-56')}>
            {!camErr && <video ref={videoRef} autoPlay muted playsInline className={cx('w-full h-full object-cover -scale-x-100', !cam && 'hidden')} />}
            {(camErr || !cam) && <div className="w-full h-full grid place-items-center"><Avatar name={user.name} hue={user.avatarHue} size={56} /></div>}
            {!mic && <span className="absolute top-2 start-2 bg-rose-500 rounded-full p-1"><MicOff size={12} /></span>}
          </div>
          {camErr && !shared && <p className="absolute top-4 inset-x-4 text-center text-xs text-amber-200">{t('noCamera')}</p>}
        </div>

        {panel === 'docs' && <DocsPanel appt={appt} user={user} onClose={() => setPanel(null)} />}

        {chatOpen && (
          <aside className="hidden md:flex w-80 flex-col rounded-4xl bg-white/5 ring-1 ring-white/10 overflow-hidden">
            <p className="px-4 py-3 font-semibold text-sm border-b border-white/10">{t('inCallChat')}</p>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {msgs.map((m, i) => (
                <div key={i} className={cx('max-w-[85%] rounded-2xl px-3 py-2 text-sm', m.me ? 'ms-auto bg-brand-600' : 'bg-white/10')}>{m.text}</div>
              ))}
            </div>
            <form className="flex gap-2 p-3 border-t border-white/10" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) { setMsgs((m) => [...m, { me: true, text: draft.trim() }]); setDraft(''); } }}>
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t('typeMessage')} className="flex-1 bg-white/10 rounded-xl px-3 text-sm placeholder:text-white/40 focus:outline-none" />
              <button className="p-2 rounded-xl bg-brand-600"><Send size={16} className="rtl:-scale-x-100" /></button>
            </form>
          </aside>
        )}
      </div>

      <footer className="flex items-center justify-center gap-2 sm:gap-3 pb-6">
        <CtrlBtn on={mic} onClick={() => setMic(!mic)} label={mic ? t('mute') : t('unmute')}>{mic ? <Mic /> : <MicOff />}</CtrlBtn>
        <CtrlBtn on={cam} onClick={() => setCam(!cam)} label={cam ? t('camOff') : t('camOn')}>{cam ? <Video /> : <VideoOff />}</CtrlBtn>
        <CtrlBtn on={panel !== 'docs'} onClick={() => setPanel(panel === 'docs' ? null : 'docs')} label={t('sharedDocs')}><FolderOpen /></CtrlBtn>
        <CtrlBtn on={!chatOpen} onClick={() => setPanel(chatOpen ? null : 'chat')} label={t('inCallChat')}><MessageSquare /></CtrlBtn>
        <button onClick={end} aria-label={t('endCall')} className="h-14 px-5 sm:px-6 rounded-full bg-rose-600 hover:bg-rose-500 font-semibold inline-flex items-center gap-2 shadow-lg whitespace-nowrap"><PhoneOff size={20} /><span className="hidden sm:inline">{t('endCall')}</span></button>
      </footer>
    </div>
  );
}

function CtrlBtn({ on, onClick, label, children }: { on: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} title={label} aria-label={label}
      className={cx('h-14 w-14 rounded-full grid place-items-center transition', on ? 'bg-white/10 hover:bg-white/20' : 'bg-white text-ink-900')}>
      {children}
    </button>
  );
}

/** The patient's documents, listed during the call. Either side can put one on screen or upload a new one. */
function DocsPanel({ appt, user, onClose }: { appt: Appointment; user: User; onClose: () => void }) {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const fileRef = useRef<HTMLInputElement>(null);
  const docs = db.documents.filter((d) => d.patientId === appt.patientId && d.kind !== 'invoice').sort((a, b) => b.date.localeCompare(a.date));
  const upload = (f: File) => {
    if (f.size > 1_000_000) { toast(t('tooLarge'), 'warn'); return; }
    const r = new FileReader();
    r.onload = () => {
      const id = addDocument({ patientId: appt.patientId, kind: 'upload', title: { fa: f.name, en: f.name }, date: new Date().toISOString(), dataUrl: String(r.result), mime: f.type, uploadedBy: user.role === 'patient' ? 'patient' : 'staff' });
      setSharedDoc(appt.id, id);
    };
    r.readAsDataURL(f);
  };
  return (
    <aside className="absolute md:static z-30 inset-x-4 bottom-28 md:inset-auto max-h-[55vh] md:max-h-none md:w-80 flex flex-col rounded-4xl bg-ink-950/95 md:bg-white/5 ring-1 ring-white/10 overflow-hidden backdrop-blur" data-testid="docs-panel">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <p className="font-semibold text-sm">{t('sharedDocs')}</p>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10" aria-label={t('close')}><X size={16} /></button>
      </div>
      <div className="p-3 border-b border-white/10">
        <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
        <button onClick={() => fileRef.current?.click()} className="w-full flex items-center justify-center gap-2 rounded-2xl border border-dashed border-white/25 py-2.5 text-sm hover:bg-white/5">
          <Upload size={15} />{t('uploadInCall')}
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {docs.map((d) => {
          const on = appt.sharedDocId === d.id;
          const marks = db.marks.filter((m) => m.docId === d.id).length;
          return (
            <button key={d.id} onClick={() => setSharedDoc(appt.id, on ? null : d.id)}
              className={cx('w-full flex items-center gap-3 rounded-2xl p-2.5 text-start transition', on ? 'bg-brand-600/40 ring-1 ring-brand-400' : 'hover:bg-white/10')}>
              <span className="grid place-items-center h-10 w-10 shrink-0 rounded-xl bg-white/10">{d.kind.startsWith('xray') ? <ScanLine size={17} /> : <FileText size={17} />}</span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm truncate">{L(d.title)}</span>
                <span className="block text-[11px] text-white/50">{docKindLabel(d.kind, lang)} · {fmtDate(d.date, lang)}{marks > 0 && ` · ✎ ${toDigits(marks, lang)}`}</span>
              </span>
              <span className={cx('text-[11px] rounded-full px-2 py-0.5 shrink-0', on ? 'bg-brand-400 text-ink-950 font-semibold' : 'bg-white/10')}>{on ? t('sharingNow') : <span className="inline-flex items-center gap-1"><Eye size={11} />{t('showDoc')}</span>}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}

/** The shared document on the main stage. Staff get drawing tools; the patient sees every mark as it is made. */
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
      <div className="flex flex-wrap items-center gap-2 pe-36 sm:pe-48">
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
        {/* 16:9 stage, as large as fits both the width and the height left above the call controls */}
        <DocStage doc={doc} marks={marks} tool={canDraw ? tool : null} color={color} className="ring-1 ring-white/10 shadow-2xl" style={{ width: 'min(100%, calc((100vh - 270px) * 16 / 9))' }}
          onMark={canDraw ? (m) => addMark({ ...m, docId, appointmentId: appt.id, byUserId: user.id }) : undefined} />
      </div>
    </div>
  );
}
