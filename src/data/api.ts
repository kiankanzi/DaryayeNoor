// Every write in the portal goes through these functions. Today they change the mock
// store; to use the real backend, re-implement them with fetch() calls to
// `${import.meta.env.VITE_API_BASE_URL}/...` and keep the same signatures.

import { getDB, uid, update } from './store';
import type {
  Appointment, ApptMode, DB, DocItem, KBArticle, L10n, Notification, NotifKind, Patient, Procedure,
  ServiceId, Settings, Surface, ToothRecord, User, AIExchange, FormSubmission,
} from './types';

const nowIso = () => new Date().toISOString();
const STAFF = 'staff';

export function userName(db: DB, id: string): L10n {
  return db.users.find((u) => u.id === id)?.name ?? { fa: '—', en: '—' };
}

function notify(db: DB, to: string, kind: NotifKind, title: L10n, body: L10n, link?: string, refId?: string) {
  const n: Notification = { id: uid('n'), to, kind, title, body, at: nowIso(), read: false, link, refId };
  db.notifications.unshift(n);
}

function log(db: DB, actorId: string, action: L10n) {
  db.activity.unshift({ id: uid('ac'), at: nowIso(), actorId, action });
  db.activity = db.activity.slice(0, 300);
}

const svcName = (db: DB, s: ServiceId) => db.settings.services.find((x) => x.id === s)?.name ?? { fa: s, en: s };

// ---------------- Appointments ----------------
export function requestAppointment(input: {
  patientId: string; dentistId: string; service: ServiceId; start: string; mode: ApptMode; reason?: string; painLevel?: number; byUserId: string;
}) {
  update((db) => {
    const svc = db.settings.services.find((s) => s.id === input.service);
    const appt: Appointment = {
      id: uid('ap'), patientId: input.patientId, dentistId: input.dentistId, service: input.service, start: input.start,
      duration: svc?.duration ?? 30, mode: input.mode, status: 'requested', reason: input.reason, painLevel: input.painLevel, createdAt: nowIso(),
    };
    db.appointments.push(appt);
    const p = userName(db, input.patientId), d = userName(db, input.dentistId), s = svcName(db, input.service);
    const urgent = (input.painLevel ?? 0) >= 7;
    notify(db, STAFF, 'booking',
      { fa: urgent ? 'درخواست نوبت فوری' : 'درخواست نوبت جدید', en: urgent ? 'Urgent booking request' : 'New booking request' },
      { fa: `${p.fa} — ${s.fa} — ${d.fa}${input.mode === 'video' ? ' (ویدیویی)' : ''}`, en: `${p.en} — ${s.en} — ${d.en}${input.mode === 'video' ? ' (video)' : ''}` },
      '/admin/requests', appt.id);
    log(db, input.byUserId, { fa: `درخواست نوبت ${s.fa} ثبت کرد`, en: `Requested a ${s.en} appointment` });
  });
}

export function setAppointmentStatus(id: string, status: Appointment['status'], byUserId: string, newStart?: string) {
  update((db) => {
    const a = db.appointments.find((x) => x.id === id);
    if (!a) return;
    const prev = a.status;
    a.status = status;
    if (newStart) a.start = newStart;
    const s = svcName(db, a.service);
    const msgs: Partial<Record<Appointment['status'], [string, string]>> = {
      confirmed: [newStart ? 'زمان نوبت شما تغییر کرد و تأیید شد' : 'نوبت شما تأیید شد', newStart ? 'Your appointment was rescheduled and confirmed' : 'Your appointment is confirmed'],
      declined: ['درخواست نوبت شما رد شد؛ لطفاً زمان دیگری انتخاب کنید', 'Your booking request was declined; please pick another time'],
      cancelled: ['نوبت لغو شد', 'Appointment cancelled'],
    };
    const m = msgs[status];
    if (m && byUserId !== a.patientId) {
      notify(db, a.patientId, 'bookingUpdate', { fa: m[0], en: m[1] }, { fa: s.fa, en: s.en }, '/appointments', a.id);
    }
    if (status === 'cancelled' && byUserId === a.patientId) {
      notify(db, STAFF, 'bookingUpdate', { fa: 'لغو نوبت توسط بیمار', en: 'Patient cancelled' },
        { fa: `${userName(db, a.patientId).fa} — ${s.fa}`, en: `${userName(db, a.patientId).en} — ${s.en}` }, '/admin/calendar', a.id);
    }
    db.notifications.forEach((n) => { if (n.refId === id && n.to === STAFF && prev === 'requested') n.read = true; });
    log(db, byUserId, { fa: `وضعیت نوبت ${userName(db, a.patientId).fa} را «${status}» کرد`, en: `Set ${userName(db, a.patientId).en}’s appointment to ${status}` });
  });
}

export function requestReschedule(id: string, newStart: string, byUserId: string) {
  update((db) => {
    const a = db.appointments.find((x) => x.id === id);
    if (!a) return;
    a.start = newStart;
    a.status = 'requested';
    const p = userName(db, a.patientId), s = svcName(db, a.service);
    notify(db, STAFF, 'booking', { fa: 'درخواست تغییر زمان نوبت', en: 'Reschedule request' },
      { fa: `${p.fa} — ${s.fa}`, en: `${p.en} — ${s.en}` }, '/admin/requests', a.id);
    log(db, byUserId, { fa: 'درخواست تغییر زمان نوبت داد', en: 'Requested a reschedule' });
  });
}

export function rateAppointment(id: string, stars: number, comment?: string) {
  update((db) => {
    const a = db.appointments.find((x) => x.id === id);
    if (!a) return;
    a.rating = { stars, comment, at: nowIso() };
    notify(db, STAFF, 'feedback', { fa: `بازخورد جدید: ${'★'.repeat(stars)}`, en: `New feedback: ${'★'.repeat(stars)}` },
      { fa: `${userName(db, a.patientId).fa}${comment ? ` — «${comment}»` : ''}`, en: `${userName(db, a.patientId).en}${comment ? ` — “${comment}”` : ''}` }, '/admin');
  });
}

// ---------------- Chat ----------------
export function createThread(patientId: string, channel: 'reception' | 'dentist', subject: string, text: string, dentistId?: string) {
  const id = uid('th');
  update((db) => {
    db.threads.unshift({ id, patientId, channel, dentistId, subject, status: 'open', createdAt: nowIso() });
    db.messages.push({ id: uid('m'), threadId: id, from: patientId, text, at: nowIso(), readBy: [patientId] });
    notify(db, channel === 'dentist' && dentistId ? dentistId : STAFF, 'chat',
      { fa: `پیام جدید از ${userName(db, patientId).fa}`, en: `New message from ${userName(db, patientId).en}` }, { fa: subject, en: subject }, '/admin/inbox', id);
  });
  return id;
}

export function sendMessage(threadId: string, from: string, text: string, attachment?: { name: string; dataUrl?: string; kind: 'image' | 'file' }) {
  update((db) => {
    const th = db.threads.find((t) => t.id === threadId);
    if (!th) return;
    db.messages.push({ id: uid('m'), threadId, from, text, at: nowIso(), readBy: [from], attachment });
    th.status = 'open';
    const fromPatient = from === th.patientId || db.patients.find((p) => p.id === th.patientId)?.guardianOf?.includes(from);
    if (fromPatient) {
      th.escalatedAt = undefined;
    } else {
      th.escalatedAt = undefined;
      db.notifications.forEach((n) => { if (n.refId === threadId && n.to === STAFF) n.read = true; });
      notify(db, th.patientId, 'chat', { fa: `پاسخ جدید از ${userName(db, from).fa}`, en: `New reply from ${userName(db, from).en}` },
        { fa: text.slice(0, 80), en: text.slice(0, 80) }, '/chat', threadId);
    }
  });
}

export function markThreadRead(threadId: string, userId: string) {
  const db = getDB();
  if (!db.messages.some((m) => m.threadId === threadId && !m.readBy.includes(userId))) return;
  update((d) => { d.messages.forEach((m) => { if (m.threadId === threadId && !m.readBy.includes(userId)) m.readBy.push(userId); }); });
}

export function setThread(threadId: string, patch: { status?: 'open' | 'closed'; assigneeId?: string }) {
  update((db) => { const th = db.threads.find((t) => t.id === threadId); if (th) Object.assign(th, patch); });
}

/** Flags patient messages with no staff reply after the configured number of hours. */
export function checkChatEscalations() {
  const db = getDB();
  const limit = db.settings.chatEscalationHours * 3600_000;
  const due = db.threads.filter((th) => {
    if (th.status !== 'open' || th.escalatedAt) return false;
    const msgs = db.messages.filter((m) => m.threadId === th.id);
    const last = msgs[msgs.length - 1];
    return last && last.from === th.patientId && Date.now() - new Date(last.at).getTime() > limit;
  });
  if (!due.length) return;
  update((d) => {
    for (const th0 of due) {
      const th = d.threads.find((t) => t.id === th0.id)!;
      th.escalatedAt = nowIso();
      const p = userName(d, th.patientId);
      notify(d, STAFF, 'chatEscalation',
        { fa: `گفتگوی بی‌پاسخ بیش از ${d.settings.chatEscalationHours} ساعت`, en: `Chat unanswered for ${d.settings.chatEscalationHours}+ hours` },
        { fa: `${p.fa}: «${th.subject}»`, en: `${p.en}: “${th.subject}”` }, '/admin/requests', th.id);
    }
  });
}

// ---------------- AI assistant ----------------
export function logAIExchange(ex: Omit<AIExchange, 'id' | 'at'>) {
  const id = uid('ai');
  update((db) => {
    db.ai.unshift({ ...ex, id, at: nowIso() });
    if (!ex.answered) {
      const p = userName(db, ex.patientId);
      notify(db, STAFF, 'aiUnanswered', { fa: 'سؤال بی‌پاسخ دستیار هوشمند', en: 'Unanswered AI question' },
        { fa: `${p.fa}: «${ex.question}»`, en: `${p.en}: “${ex.question}”` }, '/admin/requests', id);
    }
  });
  return id;
}

export function aiFeedback(id: string, feedback: 'up' | 'down') {
  update((db) => {
    const ex = db.ai.find((a) => a.id === id);
    if (!ex) return;
    ex.feedback = feedback;
    if (feedback === 'down') {
      const p = userName(db, ex.patientId);
      notify(db, STAFF, 'aiNotHelpful', { fa: 'پاسخ دستیار مفید نبود', en: 'AI answer marked not helpful' },
        { fa: `${p.fa}: «${ex.question}»`, en: `${p.en}: “${ex.question}”` }, '/admin/requests', id);
    }
  });
}

export function escalateAI(id: string) {
  update((db) => {
    const ex = db.ai.find((a) => a.id === id);
    if (!ex || !ex.answered) return;
    ex.answered = false;
    const p = userName(db, ex.patientId);
    notify(db, STAFF, 'aiUnanswered', { fa: 'بیمار درخواست پاسخ کارکنان دارد', en: 'Patient asked for a staff answer' },
      { fa: `${p.fa}: «${ex.question}»`, en: `${p.en}: “${ex.question}”` }, '/admin/requests', id);
  });
}

export function resolveAI(id: string, staffId: string, reply: string) {
  update((db) => {
    const ex = db.ai.find((a) => a.id === id);
    if (!ex) return;
    ex.resolvedBy = staffId;
    ex.staffReply = reply;
    db.notifications.forEach((n) => { if (n.refId === id && n.to === STAFF) n.read = true; });
    notify(db, ex.patientId, 'chat', { fa: 'کلینیک به سؤال شما پاسخ داد', en: 'The clinic answered your question' },
      { fa: `«${ex.question}» — ${reply.slice(0, 80)}`, en: `“${ex.question}” — ${reply.slice(0, 80)}` }, '/ai', id);
    log(db, staffId, { fa: 'به سؤال دستیار پاسخ داد', en: 'Answered an AI question' });
  });
}

// ---------------- Knowledge base ----------------
export function saveArticle(a: KBArticle, byUserId: string) {
  update((db) => {
    const i = db.kb.findIndex((x) => x.id === a.id);
    const art = { ...a, updatedAt: nowIso() };
    if (i >= 0) db.kb[i] = art; else db.kb.unshift(art);
    log(db, byUserId, { fa: `مقاله «${a.title.fa}» را ذخیره کرد`, en: `Saved article “${a.title.en}”` });
  });
}
export function deleteArticle(id: string, byUserId: string) {
  update((db) => {
    const a = db.kb.find((x) => x.id === id);
    db.kb = db.kb.filter((x) => x.id !== id);
    if (a) log(db, byUserId, { fa: `مقاله «${a.title.fa}» را حذف کرد`, en: `Deleted article “${a.title.en}”` });
  });
}

// ---------------- Payments & plans ----------------
export function payInstallment(id: string, method: 'online' | 'card') {
  const ref = Math.floor(100000000 + Math.random() * 899999999).toString();
  update((db) => {
    const ins = db.installments.find((x) => x.id === id);
    if (!ins) return;
    ins.status = 'paid';
    ins.paidAt = nowIso();
    db.transactions.unshift({ id: uid('tx'), patientId: ins.patientId, date: nowIso(), description: ins.title, amount: ins.amount, method, status: 'paid', planId: ins.planId });
    notify(db, STAFF, 'payment', { fa: 'پرداخت آنلاین', en: 'Online payment' },
      { fa: `${userName(db, ins.patientId).fa} — ${ins.title.fa}`, en: `${userName(db, ins.patientId).en} — ${ins.title.en}` }, '/admin/billing');
  });
  return ref;
}

export function recordPayment(patientId: string, description: L10n, amount: number, method: 'card' | 'cash' | 'online' | 'insurance', byUserId: string, installmentId?: string) {
  update((db) => {
    db.transactions.unshift({ id: uid('tx'), patientId, date: nowIso(), description, amount, method, status: 'paid' });
    if (installmentId) { const i = db.installments.find((x) => x.id === installmentId); if (i) { i.status = 'paid'; i.paidAt = nowIso(); } }
    log(db, byUserId, { fa: `پرداخت ${amount.toLocaleString('fa-IR')} تومان برای ${userName(db, patientId).fa} ثبت کرد`, en: `Recorded ${amount.toLocaleString('en')} Toman for ${userName(db, patientId).en}` });
  });
}

export function createInstallment(patientId: string, title: L10n, amount: number, dueDate: string, byUserId: string) {
  update((db) => {
    db.installments.push({ id: uid('in'), patientId, title, amount, dueDate, status: 'due' });
    notify(db, patientId, 'payment', { fa: 'صورتحساب جدید', en: 'New invoice' }, title, '/payments');
    log(db, byUserId, { fa: `صورتحساب برای ${userName(db, patientId).fa} صادر کرد`, en: `Issued an invoice to ${userName(db, patientId).en}` });
  });
}

export function acceptPlan(planId: string, signature: string, installments: number) {
  update((db) => {
    const plan = db.plans.find((p) => p.id === planId);
    if (!plan) return;
    plan.status = 'accepted';
    plan.acceptedAt = nowIso();
    plan.signature = signature;
    const total = plan.items.reduce((s, i) => s + (i.done ? 0 : i.cost), 0) - (plan.insuranceCover ?? 0);
    const each = Math.round(Math.max(total, 0) / installments / 10000) * 10000;
    for (let k = 0; k < installments; k++) {
      const due = new Date(); due.setDate(due.getDate() + 7 + k * 30);
      db.installments.push({
        id: uid('in'), patientId: plan.patientId, planId, amount: each, dueDate: due.toISOString(), status: 'due',
        title: { fa: `${plan.title.fa} — قسط ${k + 1}`, en: `${plan.title.en} — installment ${k + 1}` },
      });
    }
    db.documents.unshift({
      id: uid('doc'), patientId: plan.patientId, kind: 'consent', date: nowIso(), dentistId: plan.dentistId,
      title: { fa: `رضایت‌نامه: ${plan.title.fa}`, en: `Consent: ${plan.title.en}` },
      body: { fa: `طرح درمان «${plan.title.fa}» توسط بیمار پذیرفته و امضا شد.`, en: `Treatment plan “${plan.title.en}” accepted and signed by the patient.` },
      dataUrl: signature, mime: 'image/png',
    });
    notify(db, STAFF, 'plan', { fa: 'طرح درمان پذیرفته شد', en: 'Treatment plan accepted' },
      { fa: `${userName(db, plan.patientId).fa} — ${plan.title.fa}`, en: `${userName(db, plan.patientId).en} — ${plan.title.en}` }, '/admin/patients');
  });
}

// ---------------- Records & forms ----------------
export function addDocument(doc: Omit<DocItem, 'id'>) {
  update((db) => {
    db.documents.unshift({ ...doc, id: uid('doc') });
    if (doc.uploadedBy === 'patient') {
      notify(db, STAFF, 'document', { fa: 'سند جدید بارگذاری شد', en: 'New document uploaded' },
        { fa: `${userName(db, doc.patientId).fa} — ${doc.title.fa}`, en: `${userName(db, doc.patientId).en} — ${doc.title.en}` }, '/admin/patients');
    }
  });
}

export function submitForm(f: Omit<FormSubmission, 'id' | 'at'>) {
  update((db) => {
    db.forms.unshift({ ...f, id: uid('fm'), at: nowIso() });
    notify(db, STAFF, 'document', { fa: 'فرم جدید تکمیل شد', en: 'New form submitted' },
      { fa: `${userName(db, f.patientId).fa} — ${f.title.fa}`, en: `${userName(db, f.patientId).en} — ${f.title.en}` }, '/admin/patients');
  });
}

export function addToothRecord(r: { patientId: string; tooth: number; procedure: Procedure; surfaces?: Surface[]; dentistId: string; status: 'done' | 'planned'; notes?: L10n; cost?: number; date?: string }) {
  update((db) => {
    const rec: ToothRecord = { id: uid('tr'), date: r.date ?? nowIso(), ...r };
    db.toothRecords.push(rec);
    const care = db.kb.find((a) => a.category === 'care' && a.procedures?.includes(r.procedure));
    if (r.status === 'done' && care) {
      notify(db, r.patientId, 'aftercare', { fa: `مراقبت پس از ${care.title.fa.replace(/^مراقبت‌(های لازم )?(پس از )?/, '')}`, en: care.title.en },
        { fa: 'نکات مراقبتی درمان امروز را مرور کنید.', en: 'Review the care instructions for today’s treatment.' }, '/care', care.id);
    }
    log(db, r.dentistId, { fa: `درمان دندان ${r.tooth} برای ${userName(db, r.patientId).fa} ثبت کرد`, en: `Recorded treatment on tooth ${r.tooth} for ${userName(db, r.patientId).en}` });
  });
}

// ---------------- Profile & users ----------------
export function updateProfile(userId: string, user: Partial<User>, patient?: Partial<Patient>) {
  update((db) => {
    const u = db.users.find((x) => x.id === userId);
    if (u) Object.assign(u, user);
    if (patient) { const p = db.patients.find((x) => x.id === userId); if (p) Object.assign(p, patient); }
    log(db, userId, { fa: 'اطلاعات حساب را به‌روزرسانی کرد', en: 'Updated account details' });
  });
}

export function saveUser(user: User, byUserId: string, extra?: { specialty?: L10n; primaryDentistId?: string }) {
  update((db) => {
    const i = db.users.findIndex((x) => x.id === user.id);
    if (i >= 0) db.users[i] = user; else db.users.push(user);
    if (user.role === 'dentist' && !db.dentists.some((d) => d.id === user.id)) {
      db.dentists.push({ id: user.id, specialty: extra?.specialty ?? { fa: 'دندانپزشک عمومی', en: 'General dentist' }, bio: { fa: '', en: '' }, workDays: [6, 0, 1, 2, 3], services: ['checkup', 'filling', 'scaling'] });
    }
    if (user.role === 'patient' && !db.patients.some((p) => p.id === user.id)) {
      db.patients.push({
        id: user.id, birthDate: '1990-01-01', gender: 'f', nationalId: '', address: { fa: '', en: '' }, emergencyContact: { name: '', phone: '' },
        insurance: { primary: '' }, allergies: [], medications: [], conditions: [], primaryDentistId: extra?.primaryDentistId ?? db.dentists[0].id,
        dentition: 'adult', notify: { sms: true, email: false, push: true },
      });
    }
    if (user.role === 'patient' && extra?.primaryDentistId) {
      const p = db.patients.find((x) => x.id === user.id); if (p) p.primaryDentistId = extra.primaryDentistId;
    }
    log(db, byUserId, { fa: `کاربر «${user.name.fa}» را ذخیره کرد`, en: `Saved user “${user.name.en}”` });
  });
}

export function saveSettings(s: Settings, byUserId: string) {
  update((db) => { db.settings = s; log(db, byUserId, { fa: 'تنظیمات کلینیک را تغییر داد', en: 'Changed clinic settings' }); });
}

// ---------------- Notifications ----------------
export function markNotifications(ids: string[]) {
  update((db) => { db.notifications.forEach((n) => { if (ids.includes(n.id)) n.read = true; }); });
}

// ---------------- Slots ----------------
export function freeSlots(db: DB, dentistId: string, day: Date): Date[] {
  const dentist = db.dentists.find((d) => d.id === dentistId);
  const hours = db.settings.hours.find((h) => h.day === day.getDay());
  if (!dentist || !hours || !dentist.workDays.includes(day.getDay())) return [];
  const [oh, om] = hours.open.split(':').map(Number);
  const [ch, cm] = hours.close.split(':').map(Number);
  const step = db.settings.slotMinutes;
  const taken = db.appointments.filter((a) => a.dentistId === dentistId && ['requested', 'confirmed'].includes(a.status));
  const out: Date[] = [];
  const start = new Date(day); start.setHours(oh, om, 0, 0);
  const end = new Date(day); end.setHours(ch, cm, 0, 0);
  for (let t = new Date(start); t < end; t = new Date(t.getTime() + step * 60000)) {
    if (t.getTime() < Date.now() + 3600_000) continue;
    const clash = taken.some((a) => {
      const s = new Date(a.start).getTime(), e = s + a.duration * 60000;
      return t.getTime() >= s && t.getTime() < e;
    });
    // deterministic "busy" pattern so the calendar looks realistic
    const pseudoBusy = (t.getDate() * 7 + t.getHours() * 3 + t.getMinutes() + dentistId.length) % 5 === 0;
    if (!clash && !pseudoBusy) out.push(t);
  }
  return out;
}
