import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Mic, MicOff, Video, VideoOff, PhoneOff, MessageSquare, ShieldCheck, Send } from 'lucide-react';
import { useDB } from '../data/store';
import { useSession, useT } from '../lib/session';
import { Avatar, Button, cx } from '../components/ui';
import { serviceName } from '../components/appointments';
import { toDigits } from '../lib/format';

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
  const [chatOpen, setChatOpen] = useState(false);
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
        <span className="tabular-nums text-sm bg-white/10 rounded-full px-3 py-1">{joined ? mmss : t('connecting')}</span>
      </header>

      <div className="flex-1 flex gap-4 px-4 pb-4 min-h-0">
        <div className="flex-1 relative rounded-4xl overflow-hidden bg-ink-900/60 ring-1 ring-white/10 grid place-items-center">
          {/* remote participant (simulated) */}
          <div className="text-center">
            <div className="relative inline-block">
              {joined && <span className="absolute inset-0 rounded-full ring-4 ring-brand-400/60 animate-ping" />}
              <Avatar name={other.name} hue={other.avatarHue} size={140} className="relative ring-4 ring-white/10" />
            </div>
            <p className="mt-5 text-lg font-semibold">{L(other.name)}</p>
            <p className="text-sm text-brand-200 mt-1">{joined ? `${L(other.name)} ${t('joined')}` : `${t('waitingFor')} ${L(other.name)}…`}</p>
          </div>
          {/* self view */}
          <div className="absolute bottom-4 end-4 w-40 sm:w-56 aspect-video rounded-2xl overflow-hidden ring-2 ring-white/20 bg-ink-800 shadow-2xl">
            {!camErr && <video ref={videoRef} autoPlay muted playsInline className={cx('w-full h-full object-cover -scale-x-100', !cam && 'hidden')} />}
            {(camErr || !cam) && <div className="w-full h-full grid place-items-center"><Avatar name={user.name} hue={user.avatarHue} size={56} /></div>}
            {!mic && <span className="absolute top-2 start-2 bg-rose-500 rounded-full p-1"><MicOff size={12} /></span>}
          </div>
          {camErr && <p className="absolute top-4 inset-x-4 text-center text-xs text-amber-200">{t('noCamera')}</p>}
        </div>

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

      <footer className="flex items-center justify-center gap-3 pb-6">
        <CtrlBtn on={mic} onClick={() => setMic(!mic)} label={mic ? t('mute') : t('unmute')}>{mic ? <Mic /> : <MicOff />}</CtrlBtn>
        <CtrlBtn on={cam} onClick={() => setCam(!cam)} label={cam ? t('camOff') : t('camOn')}>{cam ? <Video /> : <VideoOff />}</CtrlBtn>
        <CtrlBtn on={!chatOpen} onClick={() => setChatOpen(!chatOpen)} label={t('inCallChat')}><MessageSquare /></CtrlBtn>
        <button onClick={end} className="h-14 px-6 rounded-full bg-rose-600 hover:bg-rose-500 font-semibold inline-flex items-center gap-2 shadow-lg"><PhoneOff size={20} />{t('endCall')}</button>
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
