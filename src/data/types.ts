// Domain model for the portal. These shapes are what the real API should return later.

export type Lang = 'fa' | 'en';
export type L10n = { fa: string; en: string };

export type Role = 'patient' | 'dentist' | 'receptionist' | 'admin';

export interface User {
  id: string;
  role: Role;
  name: L10n;
  phone: string;
  email?: string;
  active: boolean;
  avatarHue: number; // for generated avatars
  createdAt: string;
}

export interface Dentist {
  id: string; // same as user id
  specialty: L10n;
  bio: L10n;
  workDays: number[]; // 0=Sun … 6=Sat (JS getDay)
  services: ServiceId[];
}

export interface Patient {
  id: string; // same as user id
  birthDate: string;
  gender: 'f' | 'm';
  nationalId: string;
  address: L10n;
  emergencyContact: { name: string; phone: string };
  insurance: { primary: string; supplementary?: string; number?: string };
  allergies: L10n[];
  medications: L10n[];
  conditions: L10n[];
  primaryDentistId: string;
  dentition: 'adult' | 'primary';
  notify: { sms: boolean; email: boolean; push: boolean };
  guardianOf?: string[];
}

export type ServiceId =
  | 'checkup' | 'implant' | 'ortho' | 'cosmetic' | 'laminate' | 'bleaching' | 'rootCanal'
  | 'surgery' | 'gum' | 'pediatric' | 'filling' | 'crown' | 'scaling' | 'prosthesis' | 'emergency';

export interface Service {
  id: ServiceId;
  name: L10n;
  duration: number; // minutes
  price: number; // Toman, consultation / starting price
}

export type ApptStatus = 'requested' | 'confirmed' | 'completed' | 'cancelled' | 'declined' | 'noShow';
export type ApptMode = 'inPerson' | 'video';

export interface Appointment {
  id: string;
  patientId: string;
  dentistId: string;
  service: ServiceId;
  start: string; // ISO
  duration: number;
  mode: ApptMode;
  status: ApptStatus;
  reason?: string;
  painLevel?: number;
  notes?: L10n;
  createdAt: string;
  rating?: { stars: number; comment?: string; at: string };
}

// ---------- Teeth ----------
export type Surface = 'M' | 'O' | 'D' | 'B' | 'L';
export type Procedure =
  | 'exam' | 'scaling' | 'sealant' | 'filling' | 'rootCanal' | 'pulpotomy' | 'crown' | 'veneer'
  | 'extraction' | 'implant' | 'bridge' | 'boneGraft' | 'whitening' | 'watch';

export interface ToothRecord {
  id: string;
  patientId: string;
  tooth: number; // FDI
  procedure: Procedure;
  surfaces?: Surface[];
  date: string;
  dentistId: string;
  status: 'done' | 'planned';
  notes?: L10n;
  cost?: number;
  documentIds?: string[];
  material?: L10n;
}

// ---------- Documents & imaging ----------
export type DocKind = 'xray-pano' | 'xray-pa' | 'xray-bw' | 'prescription' | 'invoice' | 'consent' | 'lab' | 'upload' | 'form';

export interface DocItem {
  id: string;
  patientId: string;
  kind: DocKind;
  title: L10n;
  date: string;
  teeth?: number[];
  dentistId?: string;
  body?: L10n; // for text documents
  dataUrl?: string; // uploaded file
  mime?: string;
  uploadedBy?: 'patient' | 'staff';
}

// ---------- Plans & money ----------
export interface PlanItem {
  id: string;
  tooth?: number;
  procedure: Procedure;
  label: L10n;
  cost: number;
  phase: number;
  done: boolean;
}

export interface TreatmentPlan {
  id: string;
  patientId: string;
  dentistId: string;
  title: L10n;
  createdAt: string;
  status: 'proposed' | 'accepted' | 'inProgress' | 'completed';
  items: PlanItem[];
  acceptedAt?: string;
  signature?: string;
  insuranceCover?: number;
}

export type TxMethod = 'card' | 'cash' | 'online' | 'insurance';
export interface Transaction {
  id: string;
  patientId: string;
  date: string;
  description: L10n;
  amount: number; // positive = payment received
  method: TxMethod;
  status: 'paid' | 'refunded' | 'pending';
  appointmentId?: string;
  planId?: string;
}

export interface Installment {
  id: string;
  patientId: string;
  planId?: string;
  title: L10n;
  dueDate: string;
  amount: number;
  status: 'due' | 'paid' | 'overdue';
  paidAt?: string;
}

// ---------- Communication ----------
export interface ChatMessage {
  id: string;
  threadId: string;
  from: string; // user id
  text: string;
  at: string;
  attachment?: { name: string; dataUrl?: string; kind: 'image' | 'file' };
  readBy: string[];
}

export interface ChatThread {
  id: string;
  patientId: string;
  channel: 'reception' | 'dentist';
  dentistId?: string;
  subject: string;
  status: 'open' | 'closed';
  assigneeId?: string;
  createdAt: string;
  escalatedAt?: string;
}

export interface KBArticle {
  id: string;
  category: 'care' | 'service' | 'faq' | 'clinic';
  title: L10n;
  body: { fa: string[]; en: string[] };
  tags: string[]; // bilingual keywords
  procedures?: Procedure[];
  source?: string;
  updatedAt: string;
}

export interface AIExchange {
  id: string;
  patientId: string;
  question: string;
  answer?: string;
  articleIds: string[];
  tooth?: number;
  at: string;
  answered: boolean;
  feedback?: 'up' | 'down';
  resolvedBy?: string;
  staffReply?: string;
}

export type NotifKind =
  | 'booking' | 'bookingUpdate' | 'chat' | 'chatEscalation' | 'aiUnanswered' | 'aiNotHelpful'
  | 'payment' | 'reminder' | 'recall' | 'aftercare' | 'plan' | 'feedback' | 'document' | 'system';

export interface Notification {
  id: string;
  to: string; // user id, or 'staff' for the shared clinic inbox
  kind: NotifKind;
  title: L10n;
  body: L10n;
  at: string;
  read: boolean;
  link?: string;
  refId?: string;
}

export interface FormSubmission {
  id: string;
  patientId: string;
  kind: 'medicalHistory' | 'consent';
  title: L10n;
  at: string;
  answers: Record<string, string | boolean>;
  signature?: string;
}

export interface ActivityEntry {
  id: string;
  at: string;
  actorId: string;
  action: L10n;
}

export interface Settings {
  clinicName: L10n;
  address: L10n;
  phones: string[];
  whatsapp: string;
  hours: { day: number; open: string; close: string }[]; // JS getDay
  slotMinutes: number;
  cancelWindowHours: number;
  chatEscalationHours: number;
  reminderHours: number;
  recallMonths: number;
  services: Service[];
}

export interface DB {
  version: number;
  users: User[];
  dentists: Dentist[];
  patients: Patient[];
  appointments: Appointment[];
  toothRecords: ToothRecord[];
  documents: DocItem[];
  plans: TreatmentPlan[];
  transactions: Transaction[];
  installments: Installment[];
  threads: ChatThread[];
  messages: ChatMessage[];
  kb: KBArticle[];
  ai: AIExchange[];
  notifications: Notification[];
  forms: FormSubmission[];
  activity: ActivityEntry[];
  settings: Settings;
}
