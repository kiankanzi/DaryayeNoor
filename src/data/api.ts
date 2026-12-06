// Every write in the portal goes through these functions. Today they change the mock
// store; to use the real backend, re-implement them with fetch() calls to
// `${import.meta.env.VITE_API_BASE_URL}/...` and keep the same signatures.

import { getDB, uid, update } from './store';
import type {
  Appointment, ApptMode, DB, DocItem, KBArticle, L10n, Notification, NotifKind, Patient, Procedure,
  ServiceId, Settings, Surface, ToothRecord, User, AIExchange, FormSubmission, TreatmentPlan, PlanItem, Referral, DocMark,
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

// When an admin "acts as" another user, every change is still attributed to the admin in the log.
let actingAdmin: string | null = null;
export function setActingAdmin(id: string | null) { actingAdmin = id; }

function log(db: DB, actorId: string, action: L10n) {
  db.activity.unshift({ id: uid('ac'), at: nowIso(), actorId, action, ...(actingAdmin && actingAdmin !== actorId ? { adminId: actingAdmin } : {}) });
  db.activity = db.activity.slice(0, 300);
}

const svcName = (db: DB, s: ServiceId) => db.settings.services.find((x) => x.id === s)?.name ?? { fa: s, en: s };

// ---------------- Appointments ----------------
export function requestAppointment(input: {
  patientId: string; dentistId: string; service: ServiceId; start: string; mode: ApptMode; reason?: string; painLevel?: number; byUserId: string;
}) {
  update((db) => {
    const svc = db.settings.services.find((s) => s.id === input.service);
    // Only consultations can be held by video; treatments are always in person.
    const mode: ApptMode = input.mode === 'video' && svc?.video ? 'video' : 'inPerson';
    const appt: Appointment = {
      id: uid('ap'), patientId: input.patientId, dentistId: input.dentistId, service: input.service, start: input.start,
      duration: svc?.duration ?? 30, mode, status: 'requested', reason: input.reason, painLevel: input.painLevel, createdAt: nowIso(),
    };
    db.appointments.push(appt);
    const p0 = db.patients.find((x) => x.id === input.patientId);
    if (p0 && !p0.careTeam.includes(input.dentistId)) p0.careTeam.push(input.dentistId);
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

export interface Estimate { price: number; duration: number; note?: string }

const money = (n: number) => ({ fa: n.toLocaleString('fa-IR'), en: n.toLocaleString('en') });

/** Staff confirm a booking and set the estimated price and time for this patient's treatment. */
export function confirmAppointment(id: string, est: Estimate, byUserId: string) {
  update((db) => {
    const a = db.appointments.find((x) => x.id === id);
    if (!a) return;
    a.status = 'confirmed';
    a.duration = est.duration;
    a.estimate = { ...est, byUserId, at: nowIso() };
    const s = svcName(db, a.service), m = money(est.price);
    notify(db, a.patientId, 'bookingUpdate', { fa: 'نوبت شما تأیید شد', en: 'Your appointment is confirmed' },
      { fa: `${s.fa} — هزینه تخمینی ${m.fa} تومان، حدود ${est.duration.toLocaleString('fa-IR')} دقیقه`, en: `${s.en} — estimated ${m.en} Toman, about ${est.duration} min` }, '/appointments', a.id);
    db.notifications.forEach((n) => { if (n.refId === id && n.to === STAFF) n.read = true; });
    log(db, byUserId, { fa: `نوبت ${userName(db, a.patientId).fa} را با برآورد ${m.fa} تومان تأیید کرد`, en: `Confirmed ${userName(db, a.patientId).en}’s appointment, estimate ${m.en} Toman` });
  });
}

/** Change the estimate of an already confirmed appointment. */
export function setEstimate(id: string, est: Estimate, byUserId: string) {
  update((db) => {
    const a = db.appointments.find((x) => x.id === id);
    if (!a) return;
    a.duration = est.duration;
    a.estimate = { ...est, byUserId, at: nowIso() };
    const m = money(est.price);
    notify(db, a.patientId, 'bookingUpdate', { fa: 'برآورد هزینه نوبت به‌روز شد', en: 'Appointment estimate updated' },
      { fa: `${svcName(db, a.service).fa} — ${m.fa} تومان، ${est.duration.toLocaleString('fa-IR')} دقیقه`, en: `${svcName(db, a.service).en} — ${m.en} Toman, ${est.duration} min` }, '/appointments', a.id);
    log(db, byUserId, { fa: `برآورد نوبت ${userName(db, a.patientId).fa} را تغییر داد`, en: `Changed the estimate for ${userName(db, a.patientId).en}’s appointment` });
  });
}

/** Staff book directly for a patient (phone or front desk); the booking is confirmed with its estimate. */
export function bookForPatient(input: { patientId: string; dentistId: string; service: ServiceId; start: string; mode: ApptMode; reason?: string; estimate: Estimate; byUserId: string }) {
  update((db) => {
    const svc = db.settings.services.find((s) => s.id === input.service);
    const mode: ApptMode = input.mode === 'video' && svc?.video ? 'video' : 'inPerson';
    const a: Appointment = {
      id: uid('ap'), patientId: input.patientId, dentistId: input.dentistId, service: input.service, start: input.start, duration: input.estimate.duration,
      mode, status: 'confirmed', reason: input.reason, createdAt: nowIso(), estimate: { ...input.estimate, byUserId: input.byUserId, at: nowIso() },
    };
    db.appointments.push(a);
    const p = db.patients.find((x) => x.id === input.patientId);
    if (p && !p.careTeam.includes(input.dentistId)) p.careTeam.push(input.dentistId);
    const s = svcName(db, input.service), m = money(input.estimate.price);
    notify(db, input.patientId, 'bookingUpdate', { fa: 'نوبت جدید برای شما ثبت شد', en: 'A new appointment was booked for you' },
      { fa: `${s.fa} با ${userName(db, input.dentistId).fa} — ${m.fa} تومان`, en: `${s.en} with ${userName(db, input.dentistId).en} — ${m.en} Toman` }, '/appointments', a.id);
    log(db, input.byUserId, { fa: `برای ${userName(db, input.patientId).fa} نوبت ${s.fa} ثبت کرد`, en: `Booked ${s.en} for ${userName(db, input.patientId).en}` });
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
    pushRevision(plan, plan.patientId, [{ fa: 'بیمار طرح را پذیرفت و امضا کرد', en: 'Patient accepted and signed the plan' }]);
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

function pushRevision(plan: TreatmentPlan, byUserId: string, changes: L10n[], note?: string) {
  plan.revisions = plan.revisions ?? [];
  plan.revisions.push({
    id: uid('rv'), at: nowIso(), byUserId, changes, note,
    snapshot: { title: plan.title, items: structuredClone(plan.items), insuranceCover: plan.insuranceCover, status: plan.status },
  });
}

/** Lists what changed between two versions of a plan, one bilingual line per change. */
function diffPlan(before: TreatmentPlan, after: TreatmentPlan) {
  const out: L10n[] = [];
  let scope = false; // true when the patient has to approve again
  const m = (n: number) => money(n);
  if (before.title.fa !== after.title.fa || before.title.en !== after.title.en) out.push({ fa: `عنوان: ${before.title.fa} ← ${after.title.fa}`, en: `Title: ${before.title.en} → ${after.title.en}` });
  for (const it of after.items) {
    const old = before.items.find((x) => x.id === it.id);
    if (!old) { scope = true; out.push({ fa: `افزوده شد: ${it.label.fa} (${m(it.cost).fa} تومان)`, en: `Added: ${it.label.en} (${m(it.cost).en} Toman)` }); continue; }
    if (old.label.fa !== it.label.fa || old.label.en !== it.label.en) out.push({ fa: `تغییر شرح: ${old.label.fa} ← ${it.label.fa}`, en: `Changed: ${old.label.en} → ${it.label.en}` });
    if (old.cost !== it.cost) { scope = true; out.push({ fa: `هزینه «${it.label.fa}»: ${m(old.cost).fa} ← ${m(it.cost).fa} تومان`, en: `Cost of “${it.label.en}”: ${m(old.cost).en} → ${m(it.cost).en} Toman` }); }
    if ((old.tooth ?? 0) !== (it.tooth ?? 0) || old.procedure !== it.procedure) { scope = true; out.push({ fa: `دندان/درمان «${it.label.fa}» تغییر کرد`, en: `Tooth or procedure of “${it.label.en}” changed` }); }
    if (old.phase !== it.phase) out.push({ fa: `«${it.label.fa}» به مرحله ${it.phase.toLocaleString('fa-IR')} منتقل شد`, en: `“${it.label.en}” moved to phase ${it.phase}` });
    if (old.done !== it.done) out.push(it.done ? { fa: `انجام شد: ${it.label.fa}`, en: `Done: ${it.label.en}` } : { fa: `انجام‌نشده: ${it.label.fa}`, en: `Marked not done: ${it.label.en}` });
  }
  for (const old of before.items) if (!after.items.some((x) => x.id === old.id)) { scope = true; out.push({ fa: `حذف شد: ${old.label.fa}`, en: `Removed: ${old.label.en}` }); }
  if ((before.insuranceCover ?? 0) !== (after.insuranceCover ?? 0)) { scope = true; out.push({ fa: `سهم بیمه: ${m(before.insuranceCover ?? 0).fa} ← ${m(after.insuranceCover ?? 0).fa} تومان`, en: `Insurance share: ${m(before.insuranceCover ?? 0).en} → ${m(after.insuranceCover ?? 0).en} Toman` }); }
  return { changes: out, scope };
}

/** Plan items that became done are written to the dental chart (a planned record becomes done). */
function recordDoneItems(db: DB, plan: TreatmentPlan, before: PlanItem[], byUserId: string) {
  for (const it of plan.items) {
    const was = before.find((x) => x.id === it.id);
    if (!it.done || was?.done || !it.tooth) continue;
    const planned = db.toothRecords.find((r) => r.patientId === plan.patientId && r.tooth === it.tooth && r.procedure === it.procedure && r.status === 'planned');
    const dentistId = db.dentists.some((d) => d.id === byUserId) ? byUserId : plan.dentistId;
    if (planned) { planned.status = 'done'; planned.date = nowIso(); planned.dentistId = dentistId; }
    else db.toothRecords.push({ id: uid('tr'), patientId: plan.patientId, tooth: it.tooth, procedure: it.procedure, date: nowIso(), dentistId, status: 'done', cost: it.cost, notes: it.label });
  }
}

/** Create a new plan or save changes to one. Every save is kept as a revision the patient can see. */
export function savePlan(plan: TreatmentPlan, byUserId: string, note?: string) {
  update((db) => {
    const i = db.plans.findIndex((x) => x.id === plan.id);
    const pName = userName(db, plan.patientId);
    if (i < 0) {
      const p: TreatmentPlan = { ...plan, status: 'proposed', createdAt: nowIso(), revisions: [] };
      pushRevision(p, byUserId, [{ fa: `طرح درمان ایجاد شد (${p.items.length.toLocaleString('fa-IR')} مورد)`, en: `Plan created (${p.items.length} items)` }], note);
      db.plans.push(p);
      notify(db, plan.patientId, 'plan', { fa: 'طرح درمان جدید', en: 'New treatment plan' },
        { fa: `${userName(db, plan.dentistId).fa} طرح «${plan.title.fa}» را برای شما ارسال کرد.`, en: `${userName(db, plan.dentistId).en} sent you the plan “${plan.title.en}”.` }, '/plans', p.id);
      log(db, byUserId, { fa: `طرح درمان «${plan.title.fa}» برای ${pName.fa} ایجاد کرد`, en: `Created plan “${plan.title.en}” for ${pName.en}` });
      return;
    }
    const before = db.plans[i];
    const { changes, scope } = diffPlan(before, plan);
    if (!changes.length && !note) return;
    const next: TreatmentPlan = { ...before, title: plan.title, items: plan.items, insuranceCover: plan.insuranceCover };
    if (next.status === 'accepted' && next.items.some((x) => x.done)) next.status = 'inProgress';
    const accepted = before.status !== 'proposed';
    if (accepted && scope) next.changePending = true;
    pushRevision(next, byUserId, changes, note);
    recordDoneItems(db, next, before.items, byUserId);
    db.plans[i] = next;
    notify(db, plan.patientId, 'plan',
      accepted && scope ? { fa: 'طرح درمان شما تغییر کرد — نیاز به تأیید', en: 'Your treatment plan changed — please approve' } : { fa: 'طرح درمان به‌روز شد', en: 'Treatment plan updated' },
      { fa: `«${next.title.fa}»: ${changes.map((c) => c.fa).slice(0, 2).join('، ')}`, en: `“${next.title.en}”: ${changes.map((c) => c.en).slice(0, 2).join(', ')}` }, '/plans', next.id);
    log(db, byUserId, { fa: `طرح «${next.title.fa}» (${pName.fa}) را ویرایش کرد`, en: `Edited plan “${next.title.en}” (${pName.en})` });
  });
}

export function completePlan(planId: string, byUserId: string, note?: string) {
  update((db) => {
    const plan = db.plans.find((x) => x.id === planId);
    if (!plan) return;
    const before = structuredClone(plan.items);
    const finished = plan.items.filter((x) => !x.done);
    plan.items = plan.items.map((x) => ({ ...x, done: true }));
    plan.status = 'completed';
    plan.completedAt = nowIso();
    plan.changePending = false;
    pushRevision(plan, byUserId, [{ fa: 'طرح درمان تکمیل شد', en: 'Plan marked complete' }, ...finished.map((x) => ({ fa: `انجام شد: ${x.label.fa}`, en: `Done: ${x.label.en}` }))], note);
    recordDoneItems(db, plan, before, byUserId);
    notify(db, plan.patientId, 'plan', { fa: 'طرح درمان شما تکمیل شد 🎉', en: 'Your treatment plan is complete 🎉' },
      { fa: `«${plan.title.fa}» — نکات مراقبتی را در بخش مراقبت‌ها ببینید.`, en: `“${plan.title.en}” — see your aftercare instructions.` }, '/plans', plan.id);
    log(db, byUserId, { fa: `طرح «${plan.title.fa}» را تکمیل کرد`, en: `Completed plan “${plan.title.en}”` });
  });
}

/** The patient signs off on changes made after they accepted the plan. */
export function approvePlanChanges(planId: string, signature: string) {
  update((db) => {
    const plan = db.plans.find((x) => x.id === planId);
    if (!plan) return;
    plan.changePending = false;
    pushRevision(plan, plan.patientId, [{ fa: 'بیمار تغییرات را تأیید کرد', en: 'Patient approved the changes' }]);
    db.documents.unshift({
      id: uid('doc'), patientId: plan.patientId, kind: 'consent', date: nowIso(), dentistId: plan.dentistId,
      title: { fa: `تأیید تغییرات: ${plan.title.fa}`, en: `Approved changes: ${plan.title.en}` },
      body: { fa: `بیمار نسخه جدید طرح «${plan.title.fa}» را تأیید و امضا کرد.`, en: `The patient approved and signed the updated plan “${plan.title.en}”.` },
      dataUrl: signature, mime: 'image/png',
    });
    notify(db, plan.dentistId, 'plan', { fa: 'تغییرات طرح تأیید شد', en: 'Plan changes approved' },
      { fa: `${userName(db, plan.patientId).fa} — ${plan.title.fa}`, en: `${userName(db, plan.patientId).en} — ${plan.title.en}` }, `/admin/patients/${plan.patientId}`);
    log(db, plan.patientId, { fa: `تغییرات طرح «${plan.title.fa}» را تأیید کرد`, en: `Approved changes to “${plan.title.en}”` });
  });
}

// ---------------- Referrals & care team ----------------
export function createReferral(r: Omit<Referral, 'id' | 'status' | 'createdAt'>) {
  update((db) => {
    const ref: Referral = { ...r, id: uid('rf'), status: 'pending', createdAt: nowIso() };
    db.referrals.unshift(ref);
    const p = userName(db, r.patientId), from = userName(db, r.fromId);
    notify(db, r.toId, 'referral', { fa: r.priority === 'urgent' ? 'ارجاع فوری' : 'ارجاع جدید', en: r.priority === 'urgent' ? 'Urgent referral' : 'New referral' },
      { fa: `${from.fa}، ${p.fa} را به شما ارجاع داد: ${r.reason}`, en: `${from.en} referred ${p.en} to you: ${r.reason}` }, '/admin/requests', ref.id);
    notify(db, r.patientId, 'referral', { fa: 'ارجاع به متخصص', en: 'Referral to a specialist' },
      { fa: `${from.fa} شما را به ${userName(db, r.toId).fa} ارجاع داد. پس از پذیرش، می‌توانید نوبت بگیرید.`, en: `${from.en} referred you to ${userName(db, r.toId).en}. You can book once they accept.` }, '/profile', ref.id);
    log(db, r.fromId, { fa: `${p.fa} را به ${userName(db, r.toId).fa} ارجاع داد`, en: `Referred ${p.en} to ${userName(db, r.toId).en}` });
  });
}

export function respondReferral(id: string, accept: boolean, byUserId: string, response?: string) {
  update((db) => {
    const r = db.referrals.find((x) => x.id === id);
    if (!r || r.status !== 'pending') return;
    r.status = accept ? 'accepted' : 'declined';
    r.respondedAt = nowIso();
    r.respondedBy = byUserId;
    r.response = response;
    const to = userName(db, r.toId), p = userName(db, r.patientId);
    if (accept) {
      const pt = db.patients.find((x) => x.id === r.patientId);
      if (pt && !pt.careTeam.includes(r.toId)) pt.careTeam.push(r.toId);
      notify(db, r.patientId, 'referral', { fa: `${to.fa} به تیم درمان شما پیوست`, en: `${to.en} joined your care team` },
        { fa: 'اکنون می‌توانید با ایشان نوبت بگیرید.', en: 'You can now book a visit with them.' }, `/book?dentist=${r.toId}`, r.id);
    }
    notify(db, r.fromId, 'referral', { fa: accept ? 'ارجاع پذیرفته شد' : 'ارجاع رد شد', en: accept ? 'Referral accepted' : 'Referral declined' },
      { fa: `${to.fa} — ${p.fa}${response ? `: ${response}` : ''}`, en: `${to.en} — ${p.en}${response ? `: ${response}` : ''}` }, `/admin/patients/${r.patientId}`, r.id);
    db.notifications.forEach((n) => { if (n.refId === id && n.to === r.toId) n.read = true; });
    log(db, byUserId, { fa: `ارجاع ${p.fa} به ${to.fa} را ${accept ? 'پذیرفت' : 'رد کرد'}`, en: `${accept ? 'Accepted' : 'Declined'} the referral of ${p.en} to ${to.en}` });
  });
}

export function setCareTeam(patientId: string, dentistIds: string[], primaryId: string, byUserId: string) {
  update((db) => {
    const p = db.patients.find((x) => x.id === patientId);
    if (!p) return;
    p.primaryDentistId = primaryId;
    p.careTeam = Array.from(new Set([primaryId, ...dentistIds]));
    log(db, byUserId, { fa: `تیم درمان ${userName(db, patientId).fa} را تغییر داد`, en: `Changed ${userName(db, patientId).en}’s care team` });
  });
}

// ---------------- Video visit: shared documents & marks ----------------
export function setSharedDoc(appointmentId: string, docId: string | null) {
  update((db) => {
    const a = db.appointments.find((x) => x.id === appointmentId);
    if (a) a.sharedDocId = docId ?? undefined;
  });
}

export function addMark(m: Omit<DocMark, 'id' | 'at'>) {
  update((db) => { db.marks.push({ ...m, id: uid('mk'), at: nowIso() }); });
}

export function undoMark(docId: string, byUserId: string) {
  update((db) => {
    for (let i = db.marks.length - 1; i >= 0; i--) {
      if (db.marks[i].docId === docId && db.marks[i].byUserId === byUserId) { db.marks.splice(i, 1); return; }
    }
  });
}

export function clearMarks(docId: string, appointmentId: string) {
  update((db) => { db.marks = db.marks.filter((m) => !(m.docId === docId && m.appointmentId === appointmentId)); });
}

// ---------------- Records & forms ----------------
export function addDocument(doc: Omit<DocItem, 'id'>): string {
  const id = uid('doc');
  update((db) => {
    db.documents.unshift({ ...doc, id });
    if (doc.uploadedBy === 'patient') {
      notify(db, STAFF, 'document', { fa: 'سند جدید بارگذاری شد', en: 'New document uploaded' },
        { fa: `${userName(db, doc.patientId).fa} — ${doc.title.fa}`, en: `${userName(db, doc.patientId).en} — ${doc.title.en}` }, '/admin/patients');
    }
  });
  return id;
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
export function updateProfile(userId: string, user: Partial<User>, patient?: Partial<Patient>, byUserId: string = userId) {
  update((db) => {
    const u = db.users.find((x) => x.id === userId);
    if (u) Object.assign(u, user);
    if (patient) { const p = db.patients.find((x) => x.id === userId); if (p) Object.assign(p, patient); }
    log(db, byUserId, byUserId === userId ? { fa: 'اطلاعات حساب را به‌روزرسانی کرد', en: 'Updated account details' }
      : { fa: `اطلاعات ${userName(db, userId).fa} را ویرایش کرد`, en: `Edited ${userName(db, userId).en}’s details` });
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
        careTeam: [extra?.primaryDentistId ?? db.dentists[0].id],
        dentition: 'adult', notify: { sms: true, email: false, push: true },
      });
    }
    if (user.role === 'patient' && extra?.primaryDentistId) {
      const p = db.patients.find((x) => x.id === user.id);
      if (p) { p.primaryDentistId = extra.primaryDentistId; if (!p.careTeam.includes(extra.primaryDentistId)) p.careTeam.unshift(extra.primaryDentistId); }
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
