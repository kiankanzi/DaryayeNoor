import type {
  Appointment, ChatMessage, ChatThread, DB, Dentist, DocItem, Installment, Notification, Patient,
  Procedure, Settings, Surface, ToothRecord, Transaction, TreatmentPlan, User, AIExchange, FormSubmission,
  ActivityEntry, ServiceId, PlanItem, PlanRevision, Referral, DocMark, ToothFinding,
} from './types';
import { seedKB } from './kb';

export const DB_VERSION = 10;

// All dates are relative to the moment the demo data is created, so the demo always looks current.
function at(days: number, h = 10, m = 0): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  d.setHours(h, m, 0, 0);
  // Fridays are closed: move to Saturday
  if (d.getDay() === 5 && days > 0) d.setDate(d.getDate() + 1);
  if (d.getDay() === 5 && days <= 0) d.setDate(d.getDate() - 1);
  // Thursdays close at 15:00
  if (d.getDay() === 4 && h >= 15) d.setHours(h - 5);
  return d.toISOString();
}
function hoursAgo(h: number) { return new Date(Date.now() - h * 3600_000).toISOString(); }
/** A start time `min` minutes from now, on a 5-minute mark (negative: already started). */
function minutesFromNow(min: number) { const t = Date.now() + min * 60_000; return new Date(t - (t % 300_000)).toISOString(); }

const u = (id: string, role: User['role'], fa: string, en: string, phone: string, hue: number, email?: string): User => ({
  id, role, name: { fa, en }, phone, email, active: true, avatarHue: hue, createdAt: at(-400),
});

export function buildSeed(): DB {
  const users: User[] = [
    // Dentists (names and specialties from the clinic website)
    u('d-azadbakht', 'dentist', 'دکتر مجتبی آزادبخت', 'Dr. Mojtaba Azadbakht', '0912 000 1101', 265),
    u('d-mohammadi', 'dentist', 'دکتر محمد محمدی', 'Dr. Mohammad Mohammadi', '0912 000 1102', 285),
    u('d-ghobadi', 'dentist', 'دکتر گلاره قبادی', 'Dr. Gelareh Ghobadi', '0912 000 1103', 305),
    u('d-rezvan', 'dentist', 'دکتر مهرنوش رضوان', 'Dr. Mehrnoosh Rezvan', '0912 000 1104', 245),
    u('d-rezaei', 'dentist', 'دکتر رُزا رضایی', 'Dr. Roza Rezaei', '0912 000 1105', 325),
    u('d-shokravi', 'dentist', 'دکتر علیرضا شکروی', 'Dr. Alireza Shokravi', '0912 000 1106', 225),
    // Staff (fictional)
    u('r-karimi', 'receptionist', 'سارا کریمی', 'Sara Karimi', '0912 000 2201', 200),
    u('r-nouri', 'receptionist', 'الهام نوری', 'Elham Nouri', '0912 000 2202', 180),
    u('a-tavakoli', 'admin', 'مریم توکلی', 'Maryam Tavakoli', '0912 000 3301', 275, 'admin@example.com'),
    // Patients (fictional)
    u('p-niloufar', 'patient', 'نیلوفر صادقی', 'Niloufar Sadeghi', '0912 345 6789', 290, 'niloufar@example.com'),
    u('p-arash', 'patient', 'آرش کاظمی', 'Arash Kazemi', '0935 222 4411', 210, 'arash@example.com'),
    u('p-sina', 'patient', 'سینا کاظمی', 'Sina Kazemi', '0935 222 4411', 160),
    u('p-mina', 'patient', 'مینا رستمی', 'Mina Rostami', '0919 880 1020', 330),
    u('p-reza', 'patient', 'رضا جعفرزاده', 'Reza Jafarzadeh', '0912 771 3030', 190),
    u('p-sahar', 'patient', 'سحر موسوی', 'Sahar Mousavi', '0901 456 7788', 310),
    u('p-kaveh', 'patient', 'کاوه شریفی', 'Kaveh Sharifi', '0912 655 9090', 230),
    u('p-leila', 'patient', 'لیلا امینی', 'Leila Amini', '0936 120 4545', 280),
    u('p-omid', 'patient', 'امید حسینی', 'Omid Hosseini', '0917 300 6060', 200),
    u('p-parisa', 'patient', 'پریسا یزدانی', 'Parisa Yazdani', '0912 909 1212', 340),
    u('p-babak', 'patient', 'بابک نادری', 'Babak Naderi', '0939 404 5656', 215),
    u('p-shirin', 'patient', 'شیرین فرهادی', 'Shirin Farhadi', '0912 818 7878', 300),
  ];

  const satToWed = [6, 0, 1, 2, 3];
  const dentists: Dentist[] = [
    { id: 'd-azadbakht', specialty: { fa: 'متخصص جراحی دهان، فک و صورت و ایمپلنت', en: 'Oral & maxillofacial surgeon, implants' }, bio: { fa: 'جراحی‌های دندان عقل، ایمپلنت، پیوند استخوان و سینوس لیفت.', en: 'Wisdom teeth, implants, bone grafts and sinus lifts.' }, workDays: [6, 1, 3], services: ['implant', 'surgery', 'checkup', 'emergency'], videoHours: [] },
    { id: 'd-mohammadi', specialty: { fa: 'متخصص پروتزهای دندانی', en: 'Prosthodontist' }, bio: { fa: 'روکش، بریج، لمینت و پروتزهای متکی بر ایمپلنت.', en: 'Crowns, bridges, laminates and implant-supported prostheses.' }, workDays: [0, 2, 4], services: ['crown', 'prosthesis', 'laminate', 'cosmetic', 'checkup', 'emergency'], videoHours: [] },
    { id: 'd-ghobadi', specialty: { fa: 'متخصص درمان ریشه (اندودانتیست)', en: 'Endodontist (root canal)' }, bio: { fa: 'درمان ریشه با اپکس لوکیتور، فایل روتاری و لیزر.', en: 'Root canals with apex locator, rotary files and laser.' }, workDays: satToWed, services: ['rootCanal', 'emergency', 'checkup'], videoHours: [] },
    { id: 'd-rezvan', specialty: { fa: 'متخصص جراحی لثه (پریودانتیست)', en: 'Periodontist (gum surgery)' }, bio: { fa: 'جراحی لثه، پیوند لثه و درمان‌های پریودنتال.', en: 'Gum surgery, gum grafts and periodontal care.' }, workDays: [6, 0, 2], services: ['gum', 'scaling', 'checkup', 'emergency'], videoHours: [] },
    { id: 'd-rezaei', specialty: { fa: 'دندانپزشک عمومی، ارتودنسی', en: 'General dentist, orthodontics' }, bio: { fa: 'ترمیم، زیبایی و ارتودنسی ثابت.', en: 'Fillings, cosmetic work and fixed orthodontics.' }, workDays: [...satToWed, 4], services: ['checkup', 'filling', 'ortho', 'bleaching', 'cosmetic', 'pediatric', 'scaling', 'emergency'], videoHours: [] },
    { id: 'd-shokravi', specialty: { fa: 'دندانپزشک عمومی', en: 'General dentist' }, bio: { fa: 'بیش از ۱۷ سال سابقه؛ فارغ‌التحصیل ۱۳۸۲ تهران.', en: '17+ years of experience; graduated in Tehran, 2003.' }, workDays: [...satToWed, 4], services: ['checkup', 'filling', 'scaling', 'pediatric', 'emergency', 'bleaching'], videoHours: [] },
  ];

  const P = (id: string, birth: string, gender: 'f' | 'm', dentist: string, extra: Partial<Patient> = {}): Patient => ({
    id, birthDate: birth, gender, nationalId: '00' + Math.abs(hash(id)).toString().padEnd(8, '7').slice(0, 8),
    address: { fa: 'تهران', en: 'Tehran' }, emergencyContact: { name: '—', phone: '—' },
    insurance: { primary: 'تأمین اجتماعی' }, allergies: [], medications: [], conditions: [],
    primaryDentistId: dentist, careTeam: [dentist], dentition: 'adult', notify: { sms: true, email: false, push: true }, ...extra,
  });
  const patients: Patient[] = [
    P('p-niloufar', '1992-04-18', 'f', 'd-mohammadi', {
      address: { fa: 'تهران، سعادت‌آباد، خیابان سرو غربی، پلاک ۱۲', en: '12 Sarv-e Gharbi St., Saadat Abad, Tehran' },
      emergencyContact: { name: 'Kian Sadeghi', phone: '0912 111 2233' },
      insurance: { primary: 'تأمین اجتماعی', supplementary: 'بیمه دی', number: 'DI-4471-2290' },
      allergies: [{ fa: 'پنی‌سیلین', en: 'Penicillin' }],
      medications: [{ fa: 'لووتیروکسین ۵۰ میکروگرم', en: 'Levothyroxine 50 mcg' }],
      conditions: [{ fa: 'کم‌کاری تیروئید', en: 'Hypothyroidism' }],
      notify: { sms: true, email: true, push: true },
    }),
    P('p-arash', '1985-11-02', 'm', 'd-ghobadi', {
      address: { fa: 'تهران، ونک، خیابان ملاصدرا', en: 'Mollasadra St., Vanak, Tehran' },
      emergencyContact: { name: 'Shiva Kazemi', phone: '0935 222 4412' },
      insurance: { primary: 'خدمات درمانی', supplementary: 'بیمه آسیا' },
      guardianOf: ['p-sina'],
    }),
    P('p-sina', '2019-06-21', 'm', 'd-rezaei', { dentition: 'primary', emergencyContact: { name: 'Arash Kazemi', phone: '0935 222 4411' } }),
    P('p-mina', '1990-01-15', 'f', 'd-rezaei'), P('p-reza', '1978-08-09', 'm', 'd-azadbakht'),
    P('p-sahar', '1996-03-30', 'f', 'd-mohammadi'), P('p-kaveh', '1988-12-12', 'm', 'd-shokravi'),
    P('p-leila', '1975-05-05', 'f', 'd-rezvan'), P('p-omid', '2001-09-17', 'm', 'd-rezaei'),
    P('p-parisa', '1994-07-07', 'f', 'd-ghobadi'), P('p-babak', '1969-02-20', 'm', 'd-azadbakht'),
    P('p-shirin', '1999-10-10', 'f', 'd-shokravi'),
  ];

  // ---------------- Tooth records ----------------
  let rid = 0;
  const R = (patientId: string, tooth: number, procedure: Procedure, daysAgo: number, dentistId: string, opts: Partial<ToothRecord> = {}): ToothRecord => ({
    id: `tr-${++rid}`, patientId, tooth, procedure, date: at(-daysAgo, 11), dentistId, status: 'done', ...opts,
  });
  const S = (...s: Surface[]) => s;
  const toothRecords: ToothRecord[] = [
    // Niloufar: showcase patient
    R('p-niloufar', 38, 'extraction', 1150, 'd-azadbakht', { cost: 2_800_000, notes: { fa: 'کشیدن دندان عقل نهفته با جراحی.', en: 'Surgical removal of impacted wisdom tooth.' } }),
    R('p-niloufar', 48, 'extraction', 1150, 'd-azadbakht', { cost: 2_800_000, notes: { fa: 'کشیدن دندان عقل نهفته با جراحی.', en: 'Surgical removal of impacted wisdom tooth.' } }),
    R('p-niloufar', 16, 'filling', 820, 'd-rezaei', { surfaces: S('M', 'O'), cost: 1_900_000, material: { fa: 'کامپوزیت', en: 'Composite' } }),
    R('p-niloufar', 26, 'filling', 820, 'd-rezaei', { surfaces: S('O'), cost: 1_500_000, material: { fa: 'کامپوزیت', en: 'Composite' } }),
    R('p-niloufar', 14, 'filling', 610, 'd-shokravi', { surfaces: S('D', 'O'), cost: 1_700_000, material: { fa: 'کامپوزیت', en: 'Composite' } }),
    R('p-niloufar', 36, 'rootCanal', 540, 'd-ghobadi', { cost: 6_500_000, notes: { fa: 'درمان ریشه سه کاناله با فایل روتاری و ضدعفونی لیزر.', en: 'Three-canal root canal with rotary files and laser disinfection.' }, documentIds: ['doc-pa-36'] }),
    R('p-niloufar', 36, 'crown', 500, 'd-mohammadi', { cost: 9_500_000, material: { fa: 'روکش زیرکونیا', en: 'Zirconia crown' } }),
    R('p-niloufar', 11, 'veneer', 380, 'd-mohammadi', { cost: 12_000_000, material: { fa: 'لمینت سرامیکی', en: 'Ceramic laminate' } }),
    R('p-niloufar', 21, 'veneer', 380, 'd-mohammadi', { cost: 12_000_000, material: { fa: 'لمینت سرامیکی', en: 'Ceramic laminate' } }),
    R('p-niloufar', 46, 'extraction', 240, 'd-azadbakht', { cost: 2_200_000, notes: { fa: 'دندان با شکستگی عمودی ریشه؛ قابل حفظ نبود.', en: 'Vertical root fracture; tooth could not be saved.' }, documentIds: ['doc-pa-46'] }),
    R('p-niloufar', 46, 'boneGraft', 238, 'd-azadbakht', { cost: 7_000_000 }),
    R('p-niloufar', 46, 'implant', 70, 'd-azadbakht', { cost: 28_000_000, material: { fa: 'فیکسچر ۴٫۵×۱۰ میلی‌متر', en: '4.5×10 mm fixture' }, notes: { fa: 'کاشت ایمپلنت؛ ثبات اولیه مطلوب.', en: 'Implant placed; good primary stability.' } }),
    R('p-niloufar', 37, 'watch', 70, 'd-azadbakht', { notes: { fa: 'شروع پوسیدگی سطح دیستال؛ در معاینه بعدی بررسی شود.', en: 'Early decay on the distal surface; recheck next visit.' }, surfaces: S('D') }),
    R('p-niloufar', 46, 'crown', -5, 'd-mohammadi', { status: 'planned', cost: 14_000_000, material: { fa: 'روکش زیرکونیا روی ایمپلنت', en: 'Zirconia crown on implant' } }),
    R('p-niloufar', 0, 'scaling', 70, 'd-rezvan', { cost: 1_800_000 }),
    // Arash
    R('p-arash', 18, 'extraction', 2000, 'd-shokravi', { cost: 1_200_000 }),
    R('p-arash', 28, 'extraction', 2000, 'd-shokravi', { cost: 1_200_000 }),
    R('p-arash', 17, 'crown', 1500, 'd-mohammadi', { cost: 7_500_000, material: { fa: 'متال سرامیک', en: 'Porcelain-fused-to-metal' } }),
    R('p-arash', 15, 'rootCanal', 900, 'd-ghobadi', { cost: 5_000_000 }),
    R('p-arash', 15, 'crown', 860, 'd-mohammadi', { cost: 9_000_000, material: { fa: 'زیرکونیا', en: 'Zirconia' } }),
    R('p-arash', 24, 'filling', 400, 'd-shokravi', { surfaces: S('M', 'O', 'D'), cost: 2_300_000 }),
    R('p-arash', 34, 'filling', 300, 'd-shokravi', { surfaces: S('B'), cost: 1_400_000 }),
    R('p-arash', 47, 'filling', 120, 'd-rezaei', { surfaces: S('O'), cost: 1_500_000 }),
    R('p-arash', 31, 'watch', 120, 'd-rezaei', { notes: { fa: 'تحلیل لثه خفیف.', en: 'Mild gum recession.' } }),
    R('p-arash', 25, 'rootCanal', -12, 'd-ghobadi', { status: 'planned', cost: 6_000_000 }),
    // Sina (primary teeth)
    R('p-sina', 54, 'filling', 200, 'd-rezaei', { surfaces: S('O'), cost: 1_200_000 }),
    R('p-sina', 85, 'sealant', 200, 'd-rezaei', { cost: 600_000 }),
    R('p-sina', 75, 'sealant', 200, 'd-rezaei', { cost: 600_000 }),
    R('p-sina', 74, 'pulpotomy', 90, 'd-rezaei', { cost: 2_000_000, notes: { fa: 'پالپوتومی دندان شیری.', en: 'Pulpotomy on baby molar.' } }),
    R('p-sina', 74, 'crown', 90, 'd-rezaei', { cost: 2_500_000, material: { fa: 'روکش استیل', en: 'Stainless steel crown' } }),
    R('p-sina', 84, 'filling', 40, 'd-rezaei', { surfaces: S('O', 'D'), cost: 1_300_000 }),
    R('p-sina', 64, 'watch', 40, 'd-rezaei'),
    // Others: light history
    R('p-mina', 26, 'filling', 100, 'd-rezaei', { surfaces: S('O') }), R('p-reza', 36, 'implant', 180, 'd-azadbakht'),
    R('p-reza', 46, 'extraction', 300, 'd-azadbakht'), R('p-sahar', 12, 'veneer', 60, 'd-mohammadi'), R('p-sahar', 22, 'veneer', 60, 'd-mohammadi'),
    R('p-kaveh', 47, 'rootCanal', 150, 'd-ghobadi'), R('p-leila', 16, 'crown', 500, 'd-mohammadi'), R('p-parisa', 27, 'rootCanal', 30, 'd-ghobadi'),
    R('p-babak', 35, 'extraction', 700, 'd-azadbakht'), R('p-babak', 36, 'bridge', 650, 'd-mohammadi'),
  ];

  // ---------------- Appointments ----------------
  let aid = 0;
  const A = (patientId: string, dentistId: string, service: ServiceId, start: string, status: Appointment['status'], opts: Partial<Appointment> = {}): Appointment => ({
    id: `ap-${++aid}`, patientId, dentistId, service, start, duration: 30, mode: 'inPerson', status, createdAt: hoursAgo(72), ...opts,
  });
  const appointments: Appointment[] = [
    // Niloufar
    A('p-niloufar', 'd-rezvan', 'checkup', at(2, 18, 0), 'confirmed', { mode: 'video', reason: 'خونریزی لثه هنگام مسواک — مشاوره', notes: { fa: 'مشاوره ویدیویی پس از جرمگیری.', en: 'Video consultation after scaling.' } }),
    A('p-niloufar', 'd-mohammadi', 'crown', at(5, 10, 30), 'confirmed', { duration: 60, notes: { fa: 'قالب‌گیری دیجیتال و نصب روکش ایمپلنت ۴۶.', en: 'Digital impression and crown fitting on implant 46.' } }),
    A('p-niloufar', 'd-rezaei', 'bleaching', at(12, 16, 0), 'requested', { reason: 'مشاوره بلیچینگ قبل از مراسم عروسی', createdAt: hoursAgo(5) }),
    A('p-niloufar', 'd-azadbakht', 'implant', at(-70, 11, 0), 'completed', { duration: 90, rating: { stars: 5, comment: 'خیلی آرام و بدون درد بود.', at: at(-69) } }),
    A('p-niloufar', 'd-rezvan', 'scaling', at(-70, 15, 0), 'completed', { rating: { stars: 4, at: at(-69) } }),
    A('p-niloufar', 'd-azadbakht', 'checkup', at(-14, 12, 0), 'completed', { id: 'ap-video-past', mode: 'video', notes: { fa: 'کنترل ایمپلنت؛ ترمیم بافت خوب است.', en: 'Implant check; healing well.' } }),
    // Arash & Sina
    A('p-arash', 'd-ghobadi', 'rootCanal', at(1, 17, 0), 'confirmed', { duration: 60 }),
    A('p-arash', 'd-shokravi', 'scaling', at(9, 9, 30), 'requested', { createdAt: hoursAgo(2) }),
    A('p-sina', 'd-rezaei', 'pediatric', at(3, 16, 30), 'confirmed'),
    A('p-arash', 'd-ghobadi', 'checkup', at(-30, 10, 0), 'completed'),
    A('p-sina', 'd-rezaei', 'pediatric', at(-40, 16, 0), 'completed', { rating: { stars: 5, comment: 'سینا اصلاً نترسید!', at: at(-39) } }),
    // Others
    A('p-mina', 'd-rezaei', 'checkup', at(0, 11, 0), 'confirmed'),
    A('p-reza', 'd-azadbakht', 'implant', at(0, 12, 30), 'confirmed', { duration: 60 }),
    A('p-sahar', 'd-mohammadi', 'laminate', at(0, 15, 0), 'confirmed', { duration: 60 }),
    A('p-kaveh', 'd-shokravi', 'emergency', at(1, 9, 0), 'requested', { reason: 'دندان‌درد شدید از دیشب', painLevel: 8, createdAt: hoursAgo(1) }),
    A('p-leila', 'd-rezvan', 'gum', at(2, 10, 0), 'confirmed', { duration: 60 }),
    A('p-omid', 'd-rezaei', 'checkup', at(4, 17, 30), 'confirmed', { mode: 'video' }),
    A('p-parisa', 'd-ghobadi', 'rootCanal', at(6, 11, 0), 'confirmed', { duration: 60 }),
    A('p-babak', 'd-mohammadi', 'prosthesis', at(7, 13, 0), 'requested', { createdAt: hoursAgo(20) }),
    A('p-shirin', 'd-shokravi', 'filling', at(8, 18, 0), 'confirmed'),
    A('p-mina', 'd-rezaei', 'filling', at(-100, 11, 0), 'completed', { rating: { stars: 4, at: at(-99) } }),
    A('p-reza', 'd-azadbakht', 'implant', at(-180, 11, 0), 'completed', { rating: { stars: 5, at: at(-179) } }),
    A('p-sahar', 'd-mohammadi', 'laminate', at(-60, 11, 0), 'completed', { rating: { stars: 5, comment: 'نتیجه فوق‌العاده زیبا بود', at: at(-59) } }),
    A('p-kaveh', 'd-ghobadi', 'rootCanal', at(-150, 11, 0), 'completed', { rating: { stars: 3, comment: 'زمان انتظار طولانی بود.', at: at(-149) } }),
    A('p-parisa', 'd-ghobadi', 'rootCanal', at(-30, 14, 0), 'completed'),
    A('p-leila', 'd-rezvan', 'gum', at(-21, 10, 0), 'noShow'),
    A('p-omid', 'd-rezaei', 'ortho', at(-28, 17, 0), 'completed', { rating: { stars: 4, at: at(-27) } }),
    A('p-shirin', 'd-shokravi', 'checkup', at(-7, 18, 0), 'completed'),
    A('p-babak', 'd-azadbakht', 'checkup', at(-3, 12, 0), 'cancelled'),
    // Online consultations at each step of the flow
    A('p-arash', 'd-azadbakht', 'checkup', at(3, 18, 30), 'awaitingPayment', {
      id: 'ap-pay', mode: 'video', bookedVia: 'portal', reason: 'جای خالی دندان ۳۶ — آیا ایمپلنت ممکن است؟', createdAt: hoursAgo(6),
      estimate: { price: 500_000, duration: 30, byUserId: 'd-azadbakht', at: hoursAgo(4) }, payment: { amount: 500_000, dueBy: new Date(Date.now() + 20 * 3600_000).toISOString() },
    }),
    A('p-leila', 'd-azadbakht', 'checkup', at(4, 18, 0), 'requested', {
      id: 'ap-vreq', mode: 'video', bookedVia: 'portal', reason: 'ارجاع دکتر رضوان برای ایمپلنت ۳۶', createdAt: hoursAgo(3), escalatedAt: hoursAgo(1),
    }),
    A('p-niloufar', 'd-rezaei', 'checkup', at(6, 17, 0), 'requested', {
      id: 'ap-vreq2', mode: 'video', bookedVia: 'portal', reason: 'سؤال درباره لمینت دندان‌های جلو', createdAt: hoursAgo(0.5),
    }),
    // An emergency request waiting for the dentist (flagged urgent; the admin was texted)
    A('p-sahar', 'd-shokravi', 'emergency', at(5, 18, 30), 'requested', {
      id: 'ap-emergency', mode: 'video', bookedVia: 'portal', reason: 'درد شدید و ضربان‌دار دندان پایین سمت راست از دیشب، لثه کمی متورم است', painLevel: 8, createdAt: hoursAgo(1),
    }),
    // A video consultation happening now: open it as Niloufar and as Dr. Rezaei
    A('p-niloufar', 'd-rezaei', 'checkup', minutesFromNow(-5), 'confirmed', {
      id: 'ap-now', mode: 'video', bookedVia: 'portal', reason: 'فاصله بین دندان‌های جلوی پایین — آیا ارتودنسی لازم است؟', createdAt: hoursAgo(30),
      estimate: { price: 500_000, duration: 30, byUserId: 'd-rezaei', at: hoursAgo(28) },
      payment: { amount: 500_000, dueBy: hoursAgo(4), paidAt: hoursAgo(27), ref: '4471902255', txId: 'tx-now' },
    }),
    // A video consultation that ended 3 hours ago: the follow-up chat is still open
    A('p-niloufar', 'd-ghobadi', 'checkup', hoursAgo(3.5), 'completed', {
      id: 'ap-followup', mode: 'video', bookedVia: 'portal', reason: 'درد تیز دندان بالا سمت چپ با شیرینی و سرما', createdAt: hoursAgo(50), endedAt: hoursAgo(3),
      estimate: { price: 500_000, duration: 30, byUserId: 'd-ghobadi', at: hoursAgo(48) },
      payment: { amount: 500_000, dueBy: hoursAgo(30), paidAt: hoursAgo(46), ref: '8830146671', txId: 'tx-followup' },
      notes: { fa: 'پوسیدگی عمیق ۲۶ روی رادیوگرافی؛ طرح درمان پیشنهاد شد.', en: 'Deep decay on 26 seen on the X-ray; treatment plan suggested.' },
    }),
  ];

  // ---------------- Documents ----------------
  const documents: DocItem[] = [
    { id: 'doc-pano-1', patientId: 'p-niloufar', kind: 'xray-pano', title: { fa: 'رادیوگرافی پانورامیک', en: 'Panoramic X-ray' }, date: at(-245), dentistId: 'd-azadbakht' },
    { id: 'doc-pano-2', patientId: 'p-niloufar', kind: 'xray-pano', title: { fa: 'رادیوگرافی پانورامیک پس از ایمپلنت', en: 'Panoramic X-ray after implant' }, date: at(-14), dentistId: 'd-azadbakht' },
    { id: 'doc-pa-36', patientId: 'p-niloufar', kind: 'xray-pa', title: { fa: 'رادیوگرافی پری‌اپیکال دندان ۳۶', en: 'Periapical X-ray, tooth 36' }, date: at(-540), teeth: [36], dentistId: 'd-ghobadi' },
    { id: 'doc-pa-46', patientId: 'p-niloufar', kind: 'xray-pa', title: { fa: 'رادیوگرافی پری‌اپیکال دندان ۴۶', en: 'Periapical X-ray, tooth 46' }, date: at(-70), teeth: [46], dentistId: 'd-azadbakht' },
    { id: 'doc-bw-1', patientId: 'p-niloufar', kind: 'xray-bw', title: { fa: 'بایت‌وینگ سمت چپ', en: 'Left bitewing' }, date: at(-70), teeth: [24, 25, 26, 27, 34, 35, 36, 37], dentistId: 'd-azadbakht' },
    { id: 'doc-rx-1', patientId: 'p-niloufar', kind: 'prescription', title: { fa: 'نسخه پس از جراحی ایمپلنت', en: 'Prescription after implant surgery' }, date: at(-70), dentistId: 'd-azadbakht',
      body: { fa: 'کلیندامایسین ۳۰۰ میلی‌گرم — هر ۸ ساعت یک عدد به مدت ۷ روز (به علت حساسیت به پنی‌سیلین)\nایبوپروفن ۴۰۰ میلی‌گرم — در صورت درد، حداکثر هر ۸ ساعت\nدهانشویه کلرهگزیدین ۰٫۲٪ — روزی دو بار از روز دوم به مدت ۱۰ روز', en: 'Clindamycin 300 mg — one every 8 hours for 7 days (penicillin allergy)\nIbuprofen 400 mg — as needed for pain, at most every 8 hours\nChlorhexidine 0.2% mouthwash — twice daily from day 2 for 10 days' } },
    { id: 'doc-consent-1', patientId: 'p-niloufar', kind: 'consent', title: { fa: 'رضایت‌نامه جراحی ایمپلنت', en: 'Implant surgery consent' }, date: at(-72), dentistId: 'd-azadbakht',
      body: { fa: 'اینجانب با آگاهی از روند درمان، خطرات احتمالی (تورم، درد، عفونت، عدم جوش خوردن ایمپلنت) و گزینه‌های جایگزین، رضایت خود را برای جراحی ایمپلنت دندان ۴۶ اعلام می‌کنم.', en: 'Having been informed of the procedure, possible risks (swelling, pain, infection, implant failure) and alternatives, I consent to implant surgery on tooth 46.' } },
    { id: 'doc-lab-1', patientId: 'p-niloufar', kind: 'lab', title: { fa: 'گزارش لابراتوار — روکش زیرکونیا ۳۶', en: 'Lab report — zirconia crown 36' }, date: at(-505), dentistId: 'd-mohammadi',
      body: { fa: 'متریال: زیرکونیا مونولیتیک\nرنگ: A2\nروش ساخت: CAD/CAM با اسکن داخل دهانی', en: 'Material: monolithic zirconia\nShade: A2\nMethod: CAD/CAM from intraoral scan' } },
    { id: 'doc-pano-arash', patientId: 'p-arash', kind: 'xray-pano', title: { fa: 'رادیوگرافی پانورامیک', en: 'Panoramic X-ray' }, date: at(-30), dentistId: 'd-ghobadi' },
    { id: 'doc-up-leila', patientId: 'p-leila', kind: 'xray-pa', title: { fa: 'رادیوگرافی از کلینیک دیگر (ارسالی بیمار)', en: 'X-ray from another clinic (sent by the patient)' }, date: hoursAgo(3), teeth: [36], uploadedBy: 'patient', appointmentId: 'ap-vreq' },
    { id: 'doc-up-nil', patientId: 'p-niloufar', kind: 'xray-bw', title: { fa: 'بایت‌وینگ ارسالی بیمار برای مشاوره', en: 'Bitewing sent by the patient for the consultation' }, date: hoursAgo(50), teeth: [24, 25, 26, 27, 34, 35, 36, 37], uploadedBy: 'patient', appointmentId: 'ap-followup' },
    // A link to an X-ray taken at another practice (example.com is a reserved demo address)
    { id: 'doc-link-leila', patientId: 'p-leila', kind: 'link', title: { fa: 'رادیوگرافی از مرکز رادیولوژی پارس', en: 'X-ray from Pars Radiology Centre' }, source: 'مرکز رادیولوژی پارس', url: 'https://example.com/viewer/pano-48213', date: at(-20), uploadedBy: 'patient', appointmentId: 'ap-vreq' },
    { id: 'doc-pa-sina', patientId: 'p-sina', kind: 'xray-bw', title: { fa: 'بایت‌وینگ', en: 'Bitewing' }, date: at(-90), teeth: [74, 75, 84, 85], dentistId: 'd-rezaei' },
  ];

  // ---------------- Plans & money ----------------
  const item = (id: string, procedure: Procedure, fa: string, en: string, cost: number, phase: number, done: boolean, tooth?: number): PlanItem =>
    ({ id, tooth, procedure, label: { fa, en }, cost, phase, done });
  let rvid = 0;
  const rev = (atIso: string, by: string, changes: [string, string][], plan: Pick<TreatmentPlan, 'title' | 'items' | 'insuranceCover' | 'status'>, note?: string): PlanRevision => ({
    id: `rv-${++rvid}`, at: atIso, byUserId: by, changes: changes.map(([fa, en]) => ({ fa, en })), note,
    snapshot: { title: plan.title, items: structuredClone(plan.items), insuranceCover: plan.insuranceCover, status: plan.status },
  });

  // Plan 1 history: created → accepted → work done → crown price updated
  const p1Title = { fa: 'جایگزینی دندان ۴۶ با ایمپلنت', en: 'Replace tooth 46 with an implant' };
  const p1v1 = [
    item('pi-1', 'extraction', 'کشیدن دندان ۴۶', 'Extract tooth 46', 2_200_000, 1, false, 46),
    item('pi-2', 'boneGraft', 'پیوند استخوان', 'Bone graft', 7_000_000, 1, false, 46),
    item('pi-3', 'implant', 'کاشت فیکسچر ایمپلنت', 'Place implant fixture', 28_000_000, 2, false, 46),
    item('pi-4', 'crown', 'روکش متال‌سرامیک روی ایمپلنت', 'Porcelain-fused-to-metal crown on implant', 12_000_000, 3, false, 46),
  ];
  const p1v2 = p1v1.map((i) => (i.phase === 1 ? { ...i, done: true } : i));
  const p1v3 = p1v2.map((i) => (i.id === 'pi-3' ? { ...i, done: true } : i));
  const p1v4 = p1v3.map((i) => (i.id === 'pi-4' ? { ...i, cost: 14_000_000, label: { fa: 'روکش زیرکونیا روی ایمپلنت', en: 'Zirconia crown on implant' } } : i));

  const pcTitle = { fa: 'درمان پوسیدگی دندان ۲۶', en: 'Treat the decay on tooth 26' };
  const pcItems = [
    item('pi-26a', 'filling', 'ترمیم عمیق کامپوزیت ۲۶', 'Deep composite filling, 26', 1_800_000, 1, false, 26),
    item('pi-26b', 'rootCanal', 'درمان ریشه ۲۶ (در صورت درگیری عصب)', 'Root canal 26 (if the nerve is involved)', 6_000_000, 2, false, 26),
  ];
  const plans: TreatmentPlan[] = [
    {
      id: 'plan-consult', patientId: 'p-niloufar', dentistId: 'd-ghobadi', createdAt: hoursAgo(3.1), status: 'proposed', title: pcTitle, items: pcItems, appointmentId: 'ap-followup',
      revisions: [rev(hoursAgo(3.1), 'd-ghobadi', [['طرح درمان در مشاوره آنلاین پیشنهاد شد (۲ مورد)', 'Plan suggested in the online consultation (2 items)']], { title: pcTitle, items: pcItems, status: 'proposed' })],
    },
    {
      id: 'plan-1', patientId: 'p-niloufar', dentistId: 'd-azadbakht', createdAt: at(-250), status: 'inProgress', acceptedAt: at(-248), insuranceCover: 8_000_000,
      title: p1Title, items: p1v4,
      revisions: [
        rev(at(-250), 'd-azadbakht', [['طرح درمان ایجاد شد (۴ مرحله)', 'Plan created (4 items)']], { title: p1Title, items: p1v1, insuranceCover: 8_000_000, status: 'proposed' }),
        rev(at(-248), 'p-niloufar', [['بیمار طرح را پذیرفت و امضا کرد', 'Patient accepted and signed the plan']], { title: p1Title, items: p1v1, insuranceCover: 8_000_000, status: 'accepted' }),
        rev(at(-238), 'd-azadbakht', [['انجام شد: کشیدن دندان ۴۶', 'Done: Extract tooth 46'], ['انجام شد: پیوند استخوان', 'Done: Bone graft']], { title: p1Title, items: p1v2, insuranceCover: 8_000_000, status: 'inProgress' }),
        rev(at(-70), 'd-azadbakht', [['انجام شد: کاشت فیکسچر ایمپلنت', 'Done: Place implant fixture']], { title: p1Title, items: p1v3, insuranceCover: 8_000_000, status: 'inProgress' }),
        rev(at(-20), 'd-azadbakht', [
          ['تغییر شرح: روکش متال‌سرامیک ← روکش زیرکونیا روی ایمپلنت', 'Changed: PFM crown → Zirconia crown on implant'],
          ['هزینه روکش: ۱۲٬۰۰۰٬۰۰۰ ← ۱۴٬۰۰۰٬۰۰۰ تومان', 'Crown cost: 12,000,000 → 14,000,000 Toman'],
        ], { title: p1Title, items: p1v4, insuranceCover: 8_000_000, status: 'inProgress' }, 'به درخواست بیمار، روکش زیرکونیا با زیبایی بیشتر جایگزین شد.'),
        rev(at(-19), 'p-niloufar', [['بیمار تغییرات را تأیید کرد', 'Patient approved the changes']], { title: p1Title, items: p1v4, insuranceCover: 8_000_000, status: 'inProgress' }),
      ],
    },
  ];
  const p2Title = { fa: 'بلیچینگ و ترمیم پیشگیرانه ۳۷', en: 'Whitening and preventive filling on 37' };
  const p2Items = [
    item('pi-5', 'whitening', 'بلیچینگ مطب (۲ جلسه)', 'In-office whitening (2 sessions)', 8_500_000, 1, false),
    item('pi-6', 'filling', 'ترمیم کامپوزیت سطح دیستال ۳۷', 'Composite filling, 37 distal', 1_900_000, 1, false, 37),
  ];
  plans.push({
    id: 'plan-2', patientId: 'p-niloufar', dentistId: 'd-rezaei', createdAt: hoursAgo(30), status: 'proposed', title: p2Title, items: p2Items,
    revisions: [rev(hoursAgo(30), 'd-rezaei', [['طرح درمان ایجاد شد (۲ مرحله)', 'Plan created (2 items)']], { title: p2Title, items: p2Items, status: 'proposed' })],
  });
  const p3Title = { fa: 'درمان ریشه و روکش ۲۵', en: 'Root canal and crown on 25' };
  const p3Items = [
    item('pi-7', 'rootCanal', 'درمان ریشه ۲۵', 'Root canal 25', 6_000_000, 1, false, 25),
    item('pi-8', 'crown', 'روکش زیرکونیا ۲۵', 'Zirconia crown 25', 9_500_000, 2, false, 25),
  ];
  plans.push({
    id: 'plan-3', patientId: 'p-arash', dentistId: 'd-ghobadi', createdAt: at(-30), status: 'accepted', acceptedAt: at(-29), title: p3Title, items: p3Items,
    revisions: [
      rev(at(-30), 'd-ghobadi', [['طرح درمان ایجاد شد (۲ مرحله)', 'Plan created (2 items)']], { title: p3Title, items: p3Items, status: 'proposed' }),
      rev(at(-29), 'p-arash', [['بیمار طرح را پذیرفت و امضا کرد', 'Patient accepted and signed the plan']], { title: p3Title, items: p3Items, status: 'accepted' }),
    ],
  });

  let tid = 0;
  const T = (patientId: string, daysAgo: number, fa: string, en: string, amount: number, method: Transaction['method'], extra: Partial<Transaction> = {}): Transaction => ({
    id: `tx-${++tid}`, patientId, date: at(-daysAgo, 13), description: { fa, en }, amount, method, status: 'paid', ...extra,
  });
  const transactions: Transaction[] = [
    T('p-niloufar', 820, 'ترمیم دندان‌های ۱۶ و ۲۶', 'Fillings on 16 and 26', 3_400_000, 'card'),
    T('p-niloufar', 540, 'درمان ریشه ۳۶', 'Root canal 36', 6_500_000, 'card'),
    T('p-niloufar', 500, 'روکش زیرکونیا ۳۶', 'Zirconia crown 36', 9_500_000, 'online'),
    T('p-niloufar', 380, 'لمینت ۱۱ و ۲۱', 'Laminates 11 and 21', 24_000_000, 'card'),
    T('p-niloufar', 240, 'کشیدن ۴۶ و پیوند استخوان', 'Extraction 46 and bone graft', 9_200_000, 'card', { planId: 'plan-1' }),
    T('p-niloufar', 160, 'سهم بیمه تکمیلی دی', 'Supplementary insurance (Dey) share', 8_000_000, 'insurance', { planId: 'plan-1' }),
    T('p-niloufar', 70, 'قسط اول ایمپلنت', 'Implant — 1st installment', 10_000_000, 'online', { planId: 'plan-1' }),
    T('p-niloufar', 70, 'جرمگیری', 'Scaling', 1_800_000, 'cash'),
    T('p-niloufar', 40, 'قسط دوم ایمپلنت', 'Implant — 2nd installment', 5_000_000, 'online', { planId: 'plan-1' }),
    T('p-arash', 30, 'معاینه و رادیوگرافی', 'Exam and X-ray', 900_000, 'card'),
    T('p-arash', 120, 'ترمیم ۴۷', 'Filling 47', 1_500_000, 'card'),
    T('p-sina', 90, 'پالپوتومی و روکش استیل ۷۴', 'Pulpotomy and steel crown 74', 4_500_000, 'online'),
    T('p-sahar', 60, 'لمینت ۱۲ و ۲۲', 'Laminates 12 and 22', 24_000_000, 'card'),
    T('p-reza', 180, 'ایمپلنت ۳۶', 'Implant 36', 30_000_000, 'card'),
    T('p-kaveh', 150, 'درمان ریشه ۴۷', 'Root canal 47', 6_000_000, 'cash'),
    T('p-parisa', 30, 'درمان ریشه ۲۷', 'Root canal 27', 6_500_000, 'online'),
    T('p-mina', 100, 'ترمیم ۲۶', 'Filling 26', 1_600_000, 'card'),
    T('p-omid', 28, 'ارتودنسی — قسط ماهانه', 'Orthodontics — monthly', 4_000_000, 'online'),
    T('p-leila', 500, 'روکش ۱۶', 'Crown 16', 8_000_000, 'card'),
  ];

  let iid = 0;
  const I = (patientId: string, days: number, fa: string, en: string, amount: number, status: Installment['status'], planId?: string): Installment => ({
    id: `in-${++iid}`, patientId, planId, dueDate: at(days, 12), title: { fa, en }, amount, status,
  });
  const installments: Installment[] = [
    I('p-niloufar', 10, 'قسط سوم ایمپلنت', 'Implant — 3rd installment', 5_000_000, 'due', 'plan-1'),
    I('p-niloufar', 40, 'روکش ایمپلنت ۴۶ — پیش‌پرداخت', 'Implant crown 46 — deposit', 7_000_000, 'due', 'plan-1'),
    I('p-niloufar', 70, 'روکش ایمپلنت ۴۶ — تسویه', 'Implant crown 46 — balance', 7_000_000, 'due', 'plan-1'),
    I('p-arash', -6, 'درمان ریشه ۲۵ — پیش‌پرداخت', 'Root canal 25 — deposit', 3_000_000, 'overdue', 'plan-3'),
    I('p-arash', 25, 'روکش ۲۵', 'Crown 25', 9_500_000, 'due', 'plan-3'),
    I('p-omid', 3, 'ارتودنسی — قسط ماهانه', 'Orthodontics — monthly', 4_000_000, 'due'),
  ];

  // ---------------- Chat ----------------
  const threads: ChatThread[] = [
    { id: 'th-1', patientId: 'p-niloufar', channel: 'reception', subject: 'بیمه تکمیلی', status: 'open', createdAt: hoursAgo(80), assigneeId: 'r-karimi' },
    { id: 'th-2', patientId: 'p-niloufar', channel: 'dentist', dentistId: 'd-mohammadi', subject: 'رنگ روکش ایمپلنت', status: 'open', createdAt: hoursAgo(4) },
    { id: 'th-3', patientId: 'p-arash', channel: 'reception', subject: 'نوبت سینا', status: 'open', createdAt: hoursAgo(26), assigneeId: 'r-nouri' },
    // Online consultation chats: one live now, one in its 24-hour follow-up
    { id: 'th-now', patientId: 'p-niloufar', channel: 'dentist', dentistId: 'd-rezaei', subject: 'مشاوره دندانپزشکی', status: 'open', createdAt: hoursAgo(27), appointmentId: 'ap-now', closesAt: new Date(Date.now() + 25 * 3600_000).toISOString() },
    { id: 'th-followup', patientId: 'p-niloufar', channel: 'dentist', dentistId: 'd-ghobadi', subject: 'مشاوره دندانپزشکی', status: 'open', createdAt: hoursAgo(46), appointmentId: 'ap-followup', closesAt: new Date(Date.now() + 21 * 3600_000).toISOString() },
  ];
  let mid = 0;
  const M = (threadId: string, from: string, text: string, at: string, readBy: string[] = []): ChatMessage => ({ id: `m-${++mid}`, threadId, from, text, at, readBy: [from, ...readBy] });
  const messages: ChatMessage[] = [
    M('th-1', 'p-niloufar', 'سلام، وقت بخیر. آیا هزینه روکش ایمپلنت را بیمه تکمیلی دی پوشش می‌دهد؟', hoursAgo(80), ['r-karimi']),
    M('th-1', 'r-karimi', 'سلام خانم صادقی، وقت شما هم بخیر 🌸 بله، طبق قرارداد فعلی بخشی از هزینه پروتز را پوشش می‌دهد. لطفاً فاکتور را بعد از نصب از بخش اسناد دانلود کنید و برای بیمه ارسال کنید.', hoursAgo(79), ['p-niloufar']),
    M('th-1', 'p-niloufar', 'ممنونم از راهنمایی‌تون 🙏', hoursAgo(78), ['r-karimi']),
    M('th-2', 'p-niloufar', 'سلام دکتر، برای روکش ایمپلنت می‌شود رنگ را کمی روشن‌تر از دندان‌های کناری انتخاب کنیم؟ قصد دارم بلیچینگ هم انجام دهم.', hoursAgo(3.2)),
    M('th-3', 'p-arash', 'سلام، می‌خواستم نوبت پسرم سینا را یک ساعت دیرتر کنم. امکانش هست؟', hoursAgo(26), ['r-nouri']),
    M('th-3', 'r-nouri', 'سلام آقای کاظمی، بله؛ نوبت ساعت ۱۶:۳۰ برایشان ثبت شد.', hoursAgo(25), ['p-arash']),
    M('th-now', 'p-niloufar', 'سلام خانم دکتر، وقت بخیر. بین دو دندان جلوی پایین فاصله افتاده و کمی جلو آمده‌اند. آیا ارتودنسی لازم است؟', new Date(Date.now() - 2 * 60_000).toISOString()),
    M('th-followup', 'd-ghobadi', 'سلام خانم صادقی. همان‌طور که در تماس دیدید، پوسیدگی ۲۶ عمیق است. طرح درمان را برایتان فرستادم.', hoursAgo(3), ['p-niloufar']),
    M('th-followup', 'p-niloufar', 'ممنون دکتر. تا روز نوبت اگر درد داشتم می‌توانم مسکن بخورم؟', hoursAgo(1.5), ['d-ghobadi']),
    M('th-followup', 'd-ghobadi', 'بله، ایبوپروفن ۴۰۰ حداکثر هر ۸ ساعت. اگر درد شبانه یا تورم داشتید همین‌جا پیام بدهید.', hoursAgo(1.2)),
  ];

  // ---------------- AI history ----------------
  const ai: AIExchange[] = [
    { id: 'ai-1', patientId: 'p-arash', question: 'آیا کلینیک اقساط بدون پیش‌پرداخت هم دارد؟', articleIds: [], at: hoursAgo(6), answered: false },
    { id: 'ai-2', patientId: 'p-niloufar', question: 'بعد از کشیدن دندان کی می‌توانم غذا بخورم؟', answer: 'kb-care-extraction', articleIds: ['kb-care-extraction'], at: at(-238), answered: true, feedback: 'up' },
  ];

  // ---------------- Forms ----------------
  const forms: FormSubmission[] = [
    { id: 'fm-1', patientId: 'p-niloufar', kind: 'medicalHistory', title: { fa: 'پرسشنامه سوابق پزشکی', en: 'Medical history questionnaire' }, at: at(-252),
      answers: { heart: false, diabetes: false, bloodThinners: false, thyroid: true, pregnant: false, smoker: false, allergies: 'Penicillin', meds: 'Levothyroxine 50 mcg' } },
  ];

  // ---------------- Notifications ----------------
  let nid = 0;
  const N = (to: string, kind: Notification['kind'], tfa: string, ten: string, bfa: string, ben: string, atIso: string, link?: string, read = false, refId?: string): Notification => ({
    id: `n-${++nid}`, to, kind, title: { fa: tfa, en: ten }, body: { fa: bfa, en: ben }, at: atIso, read, link, refId,
  });
  const notifications: Notification[] = [
    N('p-niloufar', 'reminder', 'یادآوری جلسه ویدیویی', 'Video visit reminder', 'جلسه ویدیویی شما با دکتر رضوان پس‌فردا ساعت ۱۸:۰۰ است.', 'Your video visit with Dr. Rezvan is in 2 days at 18:00.', hoursAgo(1), '/appointments'),
    N('p-niloufar', 'plan', 'طرح درمان جدید', 'New treatment plan', 'دکتر رضایی طرح «بلیچینگ و ترمیم پیشگیرانه ۳۷» را برای شما ارسال کرده است.', 'Dr. Rezaei sent you the plan “Whitening and preventive filling on 37”.', hoursAgo(30), '/plans'),
    N('p-niloufar', 'payment', 'قسط پیش رو', 'Upcoming installment', 'قسط سوم ایمپلنت (۵٬۰۰۰٬۰۰۰ تومان) ۱۰ روز دیگر سررسید می‌شود.', 'Implant installment 3 (5,000,000 Toman) is due in 10 days.', hoursAgo(20), '/payments'),
    N('p-niloufar', 'aftercare', 'مراقبت پس از ایمپلنت', 'Implant aftercare', 'نکات مراقبت از ایمپلنت را مرور کنید.', 'Review your implant care instructions.', at(-70, 14), '/care', true),
    N('p-niloufar', 'recall', 'وقت جرمگیری', 'Time for a cleaning', 'از آخرین جرمگیری شما بیش از ۲ ماه گذشته است.', 'Your next 6-monthly cleaning is coming up.', at(-1), '/book', true),
    N('staff', 'booking', 'درخواست نوبت فوری', 'Urgent booking request', 'کاوه شریفی — درد شدید (۸ از ۱۰) — دکتر شکروی', 'Kaveh Sharifi — severe pain (8/10) — Dr. Shokravi', hoursAgo(1), '/admin/requests'),
    N('staff', 'booking', 'درخواست نوبت جدید', 'New booking request', 'آرش کاظمی — جرمگیری — دکتر شکروی', 'Arash Kazemi — scaling — Dr. Shokravi', hoursAgo(2), '/admin/requests'),
    N('staff', 'booking', 'درخواست نوبت جدید', 'New booking request', 'نیلوفر صادقی — مشاوره بلیچینگ — دکتر رضایی', 'Niloufar Sadeghi — whitening consult — Dr. Rezaei', hoursAgo(5), '/admin/requests'),
    N('staff', 'aiUnanswered', 'سؤال بی‌پاسخ دستیار هوشمند', 'Unanswered AI question', 'آرش کاظمی: «آیا کلینیک اقساط بدون پیش‌پرداخت هم دارد؟»', 'Arash Kazemi: “Do you offer installments with no deposit?”', hoursAgo(6), '/admin/requests', false, 'ai-1'),
    N('staff', 'booking', 'درخواست نوبت جدید', 'New booking request', 'بابک نادری — پروتز — دکتر محمدی', 'Babak Naderi — prosthesis — Dr. Mohammadi', hoursAgo(20), '/admin/requests', true),
  ];

  const activity: ActivityEntry[] = [
    { id: 'ac-1', at: hoursAgo(25), actorId: 'r-nouri', action: { fa: 'نوبت سینا کاظمی را جابه‌جا کرد', en: 'Rescheduled Sina Kazemi’s appointment' } },
    { id: 'ac-2', at: hoursAgo(30), actorId: 'd-rezaei', action: { fa: 'طرح درمان برای نیلوفر صادقی ارسال کرد', en: 'Sent a treatment plan to Niloufar Sadeghi' } },
    { id: 'ac-3', at: hoursAgo(50), actorId: 'a-tavakoli', action: { fa: 'مقاله «ساعات کاری کلینیک» را ویرایش کرد', en: 'Edited KB article “Opening hours”' } },
    { id: 'ac-4', at: hoursAgo(79), actorId: 'r-karimi', action: { fa: 'به گفتگوی «بیمه تکمیلی» پاسخ داد', en: 'Replied to chat “Supplementary insurance”' } },
  ];

  const settings = seedSettings();

  // Care teams: every dentist who has treated or booked the patient
  for (const p of patients) {
    const ids = [p.primaryDentistId, ...toothRecords.filter((r) => r.patientId === p.id).map((r) => r.dentistId), ...appointments.filter((a) => a.patientId === p.id).map((a) => a.dentistId)];
    p.careTeam = Array.from(new Set(ids));
  }

  // Confirmed and past visits carry the clinic's estimate
  for (const a of appointments) {
    if (['confirmed', 'completed', 'noShow'].includes(a.status) && !a.estimate) {
      const svc = settings.services.find((x) => x.id === a.service)!;
      a.estimate = { price: svc.price, duration: a.duration, byUserId: 'r-karimi', at: a.createdAt };
    }
  }

  const referrals: Referral[] = [
    { id: 'rf-1', patientId: 'p-niloufar', fromId: 'd-mohammadi', toId: 'd-azadbakht', reason: 'شکستگی عمودی ریشه ۴۶؛ ارزیابی برای کشیدن و ایمپلنت.', teeth: [46], priority: 'urgent', status: 'accepted', createdAt: at(-262), respondedAt: at(-261), respondedBy: 'd-azadbakht', response: 'بیمار را می‌پذیرم؛ پانورامیک لازم است.' },
    { id: 'rf-2', patientId: 'p-parisa', fromId: 'd-ghobadi', toId: 'd-mohammadi', reason: 'درمان ریشه ۲۷ کامل شد؛ برای روکش ارجاع می‌شود.', teeth: [27], priority: 'routine', status: 'pending', createdAt: hoursAgo(26) },
    { id: 'rf-3', patientId: 'p-kaveh', fromId: 'd-shokravi', toId: 'd-rezvan', reason: 'تحلیل لثه و جیب پریودنتال عمیق در ناحیه ۴۶–۴۷.', teeth: [46, 47], priority: 'urgent', status: 'pending', createdAt: hoursAgo(8) },
    { id: 'rf-4', patientId: 'p-leila', fromId: 'd-rezvan', toId: 'd-azadbakht', reason: 'مشاوره ایمپلنت برای جایگزینی دندان از دست رفته ۳۶.', teeth: [36], priority: 'routine', status: 'pending', createdAt: hoursAgo(50) },
  ];
  const sms = (id: string, to: string, kind: Notification['kind'], t: [string, string], b: [string, string], h: number, link: string, refId: string): Notification =>
    ({ id, to, kind, title: { fa: t[0], en: t[1] }, body: { fa: b[0], en: b[1] }, at: hoursAgo(h), read: false, link, refId, sms: true });
  notifications.unshift(
    sms('n-vc-1', 'd-azadbakht', 'booking', ['درخواست مشاوره آنلاین — منتظر تأیید شما', 'Online consultation request — needs your confirmation'], ['لیلا امینی — مشاوره ایمپلنت (تماس ویدیویی)', 'Leila Amini — Implant consultation (video call)'], 3, '/admin/requests', 'ap-vreq'),
    { ...sms('n-vc-2', 'staff', 'booking', ['درخواست مشاوره آنلاین ثبت شد', 'Online consultation requested'], ['لیلا امینی — مشاوره ایمپلنت — در انتظار تأیید دکتر مجتبی آزادبخت', 'Leila Amini — Implant consultation — awaiting Dr. Mojtaba Azadbakht'], 3, '/admin/requests', 'ap-vreq'), sms: false },
    sms('n-vc-3', 'a-tavakoli', 'booking', ['درخواست مشاوره آنلاین بی‌پاسخ', 'Online consultation request unanswered'], ['دکتر مجتبی آزادبخت بیش از ۲ ساعت به درخواست لیلا امینی پاسخ نداده است.', 'Dr. Mojtaba Azadbakht has not answered Leila Amini’s request for 2+ hours.'], 1, '/admin/requests', 'ap-vreq'),
    sms('n-vc-4', 'p-arash', 'payment', ['مشاوره آنلاین تأیید شد — پرداخت کنید', 'Online consultation confirmed — please pay'], ['دکتر آزادبخت مشاوره آنلاین شما را تأیید کرد. برای قطعی شدن نوبت، ۵۰۰٬۰۰۰ تومان را تا ۲۰ ساعت دیگر پرداخت کنید.', 'Dr. Azadbakht confirmed your online consultation. Pay 500,000 Toman within 20 hours to secure it.'], 4, '/appointments', 'ap-pay'),
    sms('n-vc-5', 'd-rezaei', 'booking', ['درخواست مشاوره آنلاین — منتظر تأیید شما', 'Online consultation request — needs your confirmation'], ['نیلوفر صادقی — زیبایی و طراحی لبخند (تماس ویدیویی)', 'Niloufar Sadeghi — Cosmetic & smile design (video call)'], 0.5, '/admin/requests', 'ap-vreq2'),
    { id: 'n-rf-2', to: 'd-mohammadi', kind: 'referral', title: { fa: 'ارجاع جدید', en: 'New referral' }, body: { fa: 'دکتر قبادی، پریسا یزدانی را برای روکش ۲۷ به شما ارجاع داد.', en: 'Dr. Ghobadi referred Parisa Yazdani to you for a crown on 27.' }, at: hoursAgo(26), read: false, link: '/admin/requests', refId: 'rf-2' },
  );

  // Marks the implant surgeon drew on the panoramic X-ray during the last video visit
  const marks: DocMark[] = [
    { id: 'mk-1', docId: 'doc-pano-2', appointmentId: 'ap-video-past', byUserId: 'd-azadbakht', at: at(-14, 12, 10), kind: 'circle', color: '#f43f5e', points: [[300, 470], [470, 680]] },
    { id: 'mk-2', docId: 'doc-pano-2', appointmentId: 'ap-video-past', byUserId: 'd-azadbakht', at: at(-14, 12, 11), kind: 'arrow', color: '#facc15', points: [[640, 300], [480, 470]] },
    { id: 'mk-3', docId: 'doc-pano-2', appointmentId: 'ap-video-past', byUserId: 'd-azadbakht', at: at(-14, 12, 12), kind: 'text', color: '#facc15', points: [[660, 280]], text: 'ایمپلنت ۴۶ — جوش خوردن استخوان عالی است' },
  ];

  // Hours each dentist has opened for online consultations (Dr. Mohammadi has none yet).
  const videoHours: Record<string, Dentist['videoHours']> = {
    'd-azadbakht': [6, 1, 3].map((day) => ({ day, from: '17:00', to: '20:00' })),
    'd-ghobadi': [0, 2].map((day) => ({ day, from: '16:00', to: '18:00' })),
    'd-rezvan': [6, 0, 2, 3].map((day) => ({ day, from: '17:00', to: '20:00' })),
    'd-rezaei': [0, 1, 2, 3].map((day) => ({ day, from: '16:00', to: '19:00' })),
    'd-shokravi': [1, 3].map((day) => ({ day, from: '18:00', to: '20:00' })),
  };
  dentists.forEach((d) => { d.videoHours = videoHours[d.id] ?? []; });
  appointments.find((a) => a.id === 'ap-now')!.threadId = 'th-now';
  appointments.find((a) => a.id === 'ap-followup')!.threadId = 'th-followup';
  transactions.unshift(
    { id: 'tx-now', patientId: 'p-niloufar', date: hoursAgo(27), description: { fa: 'هزینه مشاوره آنلاین — مشاوره دندانپزشکی', en: 'Online consultation fee — Dental consultation' }, amount: 500_000, method: 'online', status: 'paid', appointmentId: 'ap-now' },
    { id: 'tx-followup', patientId: 'p-niloufar', date: hoursAgo(46), description: { fa: 'هزینه مشاوره آنلاین — مشاوره دندانپزشکی', en: 'Online consultation fee — Dental consultation' }, amount: 500_000, method: 'online', status: 'paid', appointmentId: 'ap-followup' },
  );

  // What dentists found on the charts: problems with their severity, and differences from the chart
  let fid = 0;
  const F = (patientId: string, tooth: number, kind: ToothFinding['kind'], dentistId: string, date: string, extra: Partial<ToothFinding> = {}): ToothFinding =>
    ({ id: `fd-${++fid}`, patientId, tooth, kind, dentistId, date, ...extra });
  const findings: ToothFinding[] = [
    F('p-niloufar', 26, 'cavity', 'd-ghobadi', hoursAgo(3.2), { surfaces: ['O', 'M'], severity: 'severe', note: 'نزدیک به عصب در بایت‌وینگ', appointmentId: 'ap-followup' }),
    F('p-niloufar', 25, 'cavity', 'd-ghobadi', hoursAgo(3.2), { surfaces: ['D'], severity: 'mild', note: 'پوسیدگی سطحی؛ کنترل در جلسه بعد', appointmentId: 'ap-followup' }),
    F('p-niloufar', 15, 'crack', 'd-azadbakht', at(-14, 12, 15), { severity: 'mild', note: 'ترک مویی مینا؛ فعلاً پیگیری', appointmentId: 'ap-video-past' }),
    F('p-niloufar', 41, 'recession', 'd-rezvan', at(-70, 15, 30), { severity: 'moderate' }),
    F('p-niloufar', 18, 'missing', 'd-azadbakht', at(-14, 12, 16), { note: 'در پرونده ثبت نشده بود؛ قبلاً در کلینیک دیگری کشیده شده', appointmentId: 'ap-video-past' }),
    F('p-niloufar', 12, 'rotated', 'd-azadbakht', at(-14, 12, 17), { appointmentId: 'ap-video-past' }),
    F('p-leila', 36, 'missing', 'd-rezvan', at(-21, 10, 0), { note: 'دندان در کلینیک دیگر کشیده شده است' }),
    F('p-kaveh', 46, 'gumDisease', 'd-shokravi', hoursAgo(9), { severity: 'severe', note: 'جیب ۶ میلی‌متری' }),
    F('p-kaveh', 47, 'gumDisease', 'd-shokravi', hoursAgo(9), { severity: 'moderate' }),
  ];
  notifications.unshift(
    sms('n-ph-1', 'd-shokravi', 'booking', ['درخواست مشاوره اورژانس — منتظر تأیید شما', 'Emergency consultation request — needs your confirmation'], ['سحر موسوی — اورژانس دندانپزشکی، درد ۸ از ۱۰', 'Sahar Mousavi — Dental emergency, pain 8/10'], 1, '/admin/requests', 'ap-emergency'),
    { id: 'n-fu-1', to: 'p-niloufar', kind: 'chat', title: { fa: 'گفتگوی پیگیری با پزشک باز است', en: 'Follow-up chat with your dentist is open' }, body: { fa: 'تا ۲۴ ساعت می‌توانید سؤالات خود را از دکتر گلاره قبادی بپرسید.', en: 'You can message Dr. Gelareh Ghobadi for 24 hours.' }, at: hoursAgo(3), read: false, link: '/chat?thread=th-followup', refId: 'th-followup' },
    { id: 'n-fu-2', to: 'p-niloufar', kind: 'plan', title: { fa: 'طرح درمان جدید', en: 'New treatment plan' }, body: { fa: 'دکتر گلاره قبادی طرح «درمان پوسیدگی دندان ۲۶» را برای شما ارسال کرد.', en: 'Dr. Gelareh Ghobadi sent you the plan “Treat the decay on tooth 26”.' }, at: hoursAgo(3.1), read: false, link: '/plans', refId: 'plan-consult' },
  );

  return {
    version: DB_VERSION, users, dentists, patients, appointments, toothRecords, documents, plans, transactions,
    installments, threads, messages, kb: seedKB, ai, notifications, forms, activity, referrals, marks, findings, settings,
  };
}

export function seedSettings(): Settings {
  const full = { open: '09:00', close: '20:00' };
  return {
    clinicName: { fa: 'کلینیک دندانپزشکی دریای نور', en: 'Daryaye Noor Dental Clinic' },
    address: { fa: 'تهران، خیابان بهشتی، خیابان سرافراز، بین هشتم و دهم، پلاک ۳۸، طبقه دوم', en: 'No. 38, 2nd floor, Sarafraz St. (between 8th & 10th), Beheshti St., Tehran' },
    phones: ['021-88178610', '021-88769378'],
    whatsapp: '09392798088',
    hours: [6, 0, 1, 2, 3].map((day) => ({ day, ...full })).concat([{ day: 4, open: '09:00', close: '15:00' }]),
    slotMinutes: 30,
    cancelWindowHours: 24,
    chatEscalationHours: 2,
    consultEscalationHours: 2,
    paymentWindowHours: 24,
    consultFeePct: { phone: 70, chat: 50 },
    followUpChatHours: 24,
    reminderHours: 24,
    recallMonths: 6,
    // Sample default estimates (Toman) — staff set the real estimate on each booking.
    services: [
      { id: 'checkup', name: { fa: 'مشاوره دندانپزشکی', en: 'Dental consultation' }, duration: 30, price: 500_000, video: true },
      { id: 'emergency', name: { fa: 'اورژانس دندانپزشکی', en: 'Dental emergency' }, duration: 30, price: 700_000, video: true },
      { id: 'implant', name: { fa: 'مشاوره ایمپلنت', en: 'Implant consultation' }, duration: 30, price: 600_000, video: true },
      { id: 'ortho', name: { fa: 'مشاوره ارتودنسی', en: 'Orthodontic consultation' }, duration: 30, price: 600_000, video: true },
      { id: 'cosmetic', name: { fa: 'زیبایی و طراحی لبخند', en: 'Cosmetic & smile design' }, duration: 30, price: 600_000, video: true },
      { id: 'laminate', name: { fa: 'لمینت', en: 'Laminates' }, duration: 60, price: 12_000_000, video: false },
      { id: 'bleaching', name: { fa: 'بلیچینگ (سفید کردن)', en: 'Whitening' }, duration: 30, price: 8_500_000, video: false },
      { id: 'rootCanal', name: { fa: 'درمان ریشه', en: 'Root canal' }, duration: 60, price: 6_000_000, video: false },
      { id: 'surgery', name: { fa: 'جراحی و دندان عقل', en: 'Surgery & wisdom teeth' }, duration: 30, price: 3_000_000, video: false },
      { id: 'gum', name: { fa: 'لثه و جراحی لثه', en: 'Gums & gum surgery' }, duration: 30, price: 4_000_000, video: false },
      { id: 'pediatric', name: { fa: 'دندانپزشکی کودکان', en: 'Children’s dentistry' }, duration: 30, price: 1_200_000, video: false },
      { id: 'filling', name: { fa: 'ترمیم (پرکردن)', en: 'Fillings' }, duration: 30, price: 1_800_000, video: false },
      { id: 'crown', name: { fa: 'روکش و بریج', en: 'Crowns & bridges' }, duration: 60, price: 9_500_000, video: false },
      { id: 'prosthesis', name: { fa: 'پروتز و دندان مصنوعی', en: 'Prostheses & dentures' }, duration: 30, price: 15_000_000, video: false },
      { id: 'scaling', name: { fa: 'جرمگیری و بروساژ', en: 'Scaling & polishing' }, duration: 30, price: 1_800_000, video: false },
    ],
  };
}

function hash(s: string) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return h; }
