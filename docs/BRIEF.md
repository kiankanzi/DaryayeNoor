# Daryaye Noor Clinic — Patient Portal (Demo) · Project Brief

**Status:** Draft v0.3 · 2026-12-06
**Owner:** Daryaye Noor Clinic
**Deliverable:** A clickable, bilingual patient portal demo for a **dental-only** clinic, with **Persian (فارسی) as the main language** and English as the second, hosted on GitHub Pages and running on sample data. It is built so the clinic's real API can replace the sample data later without a rewrite.

---

## 1. Goal

Give patients one place to book, talk to the clinic, see their dental history and appointments, and handle payments. Give clinic staff one panel for incoming requests. For now the demo is for showing stakeholders. It is not for real patient data.

**Success for the demo**
- Every feature below works end-to-end on sample data, in both languages, on phone and desktop.
- The live GitHub Pages URL loads with no backend.
- A one-click role switcher logs you in as a patient, dentist, receptionist or admin.
- All data goes through one data layer. Pointing that layer at a real API later replaces the mock data.

**Out of scope for the demo:** real authentication, real payments, real SMS or email, storing real patient data, and HIPAA or other medical-data compliance. Section 9 covers what changes for production.

---

## 2. Users and roles

| Role | What they can do |
|---|---|
| **Patient** | Book or cancel consultations, chat with the clinic, chat with the AI assistant, see their schedule and reminders, browse their tooth-chart history, see transactions and upcoming payments, edit their profile. |
| **Dentist** | See their own calendar and patients, add or edit treatments on a patient's tooth chart, reply in patient chats, confirm their own consultations. |
| **Receptionist** | Triage booking requests (approve, reschedule, decline), handle chats, record payments and create invoices, edit patient contact details. No clinical edits. |
| **Admin** | Everything above, plus user and role management ("define users"), clinic settings (hours, services, prices, dentists), knowledge-base management for the AI, and an activity log. |

"Define users" means the admin can create, invite, deactivate and assign roles to users, and link a patient to a dentist. A custom permissions matrix is a later option and is not in the demo.

---

## 3. Features

### 3.1 Patient side

**A. Dashboard (home)**
- Next appointment card, unread messages, the balance due, and a "how is my treatment going" progress bar for active treatment plans.

**B. Book a 1:1 consultation**
- Flow: pick a reason (e.g. check-up, pain, implant consult, ortho consult, cosmetic), then a dentist or "any", then a date and time from free slots, then a short questionnaire (symptoms, pain scale, an optional photo), then confirm.
- Type: **in person or video call**. A video consultation gets a "Join call" button on the appointment card, active 10 minutes before the start, for both the patient and the dentist.
- The status runs *Requested → Confirmed / Rescheduled / Declined*, and the request shows up in the staff panel.
- Patients can reschedule or cancel up to N hours before the visit (the admin sets N).

**C. Schedule and reminders**
- Upcoming and past appointments in list and calendar views (Jalali calendar in Persian, Gregorian in English).
- In-app reminders: 24 h before a visit, recall check-ups ("6-month cleaning due"), aftercare steps after a procedure, and payment due dates.
- Add to calendar (.ics download).

**D. Clinic chat**
- Threaded chat with the clinic: a shared reception inbox, or a direct line to the patient's dentist.
- Text, images and file attachments (sample), with read receipts and "typing…".
- In the demo, opening the portal as a patient in one tab and as staff in another shows messages arriving live, through a browser BroadcastChannel and localStorage.

**E. Dental history: interactive tooth chart**
- A modern 2D odontogram drawn in SVG. Each tooth type (incisor, canine, premolar, molar) has its own anatomical outline with crown and roots, and there are two views:
  - **Arch view:** both arches seen from above (occlusal), all 32 adult teeth, with a switch to the 20 primary teeth.
  - **Tooth detail view:** a large side (buccal) view and a top (occlusal) view of one tooth, with the 5 surfaces (M, O/I, D, B/F, L/P) shaded.
- **FDI numbering** by default (11–48), which is standard in Iran, with Universal (1–32) as an option.
- Color legend: healthy, filled, crown, root canal, implant, extracted or missing, bridge, planned treatment, watch.
- Tapping a tooth shows a timeline of every procedure on it: date, dentist, procedure, surfaces, notes, attached X-ray (sample image) and cost.
- Filters by date range, procedure type and dentist, plus a "time travel" slider that shows the mouth as it was on any date.
- Dentists use the same component in edit mode to add treatments.

**F. AI assistant (knowledge-base only)**
- The knowledge base is built from the clinic website, including its **aftercare and care-instruction pages**.
- A chat that answers **only** from the clinic's knowledge base: services, prices, aftercare, FAQ, hours, policies.
- Each answer cites the knowledge-base article it came from. When nothing in the knowledge base matches well, it says so and offers to "Ask the clinic", which opens a clinic chat. **Every unanswered question is also sent automatically to the admin panel as a notification** (question, patient, time and the tooth if one was picked), so staff can reply and add the answer to the knowledge base.
- Optional context: "I have a problem with tooth 36". Picking a tooth from the chart narrows the answers to that procedure's aftercare.
- A safety rule always applies: it never diagnoses, and it shows an emergency message for red-flag words such as swelling, fever or uncontrolled bleeding.
- **Demo engine:** retrieval inside the browser (bilingual keyword and fuzzy search over the knowledge-base articles) with templated answers. It is free, needs no API key and works on GitHub Pages.
- **Later:** the same interface pointed at an LLM (e.g. Claude) through a small server-side proxy that holds the API key and passes only the retrieved articles as context.

**G. Transactions and payments**
- Recent transactions: date, description, linked procedure, amount, method and status. Each one has a printable receipt.
- Upcoming payments: installment plans for long treatments (ortho, implants) with due dates, plus a "Pay now" button that runs a **simulated** checkout.
- The balance summary shows totals for paid, due and insurance-covered amounts.

**H. Account and profile**
- Personal details, contact details, emergency contact, national ID (masked), insurance (primary and supplementary), medical history and allergies, medications, notification preferences, language, and change password.
- Family members (optional, later): a parent can manage a child's profile.

**I. Language switch**
- **Persian is the default** on first visit. One click switches between فارسی and English. The whole layout mirrors (RTL/LTR), and Persian uses the Vazirmatn font.
- The Persian side also switches to Persian digits, the Jalali calendar and Toman amounts (e.g. ۱٬۲۵۰٬۰۰۰ تومان).
- The language you pick is remembered, and every sample record has content in both languages.

### 3.2 Staff and admin side

**J. Admin and request panel**
- Notification bell, with a counter, for unanswered AI questions, new bookings and unanswered chats.
- Requests inbox: new bookings, reschedule and cancel requests, chat threads waiting for a reply, and "Ask the clinic" escalations from the AI. Each can be filtered and assigned, with SLA badges.
- Clinic calendar: day, week and per-dentist views, drag to reschedule, and blocked times.
- Patient directory: search, open a patient's profile, tooth chart, history, payments and chats.
- Payments: create an invoice or installment plan, mark one as paid.
- **Users and roles:** create, edit, deactivate and assign roles. This is the "define users" feature.
- Settings: clinic hours, services and prices, dentists' working hours, reminder rules, cancellation window.
- Knowledge base: create and edit articles in both languages, which the AI assistant uses immediately.
- KPIs: bookings per week, no-shows, response time, revenue, and outstanding balances.

---

## 4. Extra features to consider

**All of these are in the demo.** Features that need a real server (e.g. SMS) are simulated as in-app notifications.

| # | Feature | Why | Suggested |
|---|---|---|---|
| 1 | **Treatment plans and estimates** (patients see and accept a plan with costs per phase) | The most common portal feature in dental software, and it drives acceptance | ✅ Demo |
| 2 | **X-rays and documents** section: X-rays (panoramic, periapical, bitewing) linked to teeth, plus prescriptions, invoices, consent forms and lab reports, with a viewer (zoom, brightness), download and upload | Patients regularly ask for their images | ✅ Demo |
| 3 | **Pre-visit forms and consent** (medical history, e-signature) | Saves time at the front desk | ✅ Demo |
| 4 | **Aftercare instructions** linked to each procedure | Fewer follow-up calls, and it feeds the AI | ✅ Demo |
| 5 | **Recall reminders** (6-month check-up) | Brings patients back | ✅ Demo |
| 6 | **Feedback and rating** after each visit | Quality signal | ✅ Demo |
| 7 | Waitlist for earlier slots | Fills cancellations | ✅ Demo |
| 8 | SMS, Telegram, WhatsApp or email notifications | Real reminders need a server | ✅ Demo |
| 9 | Family accounts | Parents managing children | ✅ Demo |
| 10 | Before and after gallery, smile simulation | Marketing | ✅ Demo |
| 11 | Activity and audit log | Required once data is real | ✅ Demo |
| 12 | Dark mode | Nice to have | ✅ Demo |

---

## 5. Data model (sample data → future API)

Entities: `User`, `Role`, `Patient`, `Dentist`, `Appointment`, `BookingRequest`, `ChatThread`, `Message`, `Tooth` (FDI id), `ToothRecord` (procedure, surfaces, date, dentist, notes, attachments, cost), `TreatmentPlan`, `Transaction`, `Invoice`/`Installment`, `Reminder`, `KBArticle` (fa, en, tags), `Settings`.

- The sample dataset will have about 1 clinic, 4 dentists, 2 receptionists, 1 admin, about 15 patients, 6 months of appointments, rich tooth histories for 3 showcase patients, transactions and installment plans, and about 40 knowledge-base articles in both languages.
- All reads and writes go through one `api` layer with a `mock` implementation (localStorage, with a "reset demo data" button) and a `rest` implementation (stub) that is switched on by setting `VITE_API_BASE_URL`, with the key kept server-side. **This is how the real API is connected later.**

---

## 6. Proposed tech stack

| Concern | Choice | Reason |
|---|---|---|
| Framework | React + TypeScript + Vite | Fast, static build, widely supported |
| Routing | React Router (hash routes) | Works on GitHub Pages without server rewrites |
| UI | Tailwind CSS + accessible headless components | Clean, modern, handles RTL well |
| i18n | i18next, Vazirmatn font, `dir` switching | Full Persian and English |
| Dates | Jalali support (`date-fns-jalali` or `dayjs` + `jalaliday`) | Shamsi calendar |
| Tooth chart | Custom SVG component | Full control over anatomy, surfaces and interaction |
| AI (demo) | Browser search (MiniSearch or Fuse.js) over the knowledge base | No key, no server |
| Data | Mock repository in localStorage behind an API interface | Can be swapped for the real API |
| Deploy | GitHub Actions → GitHub Pages | Free for a public repo |

---

## 7. Design direction

- **Modern, light and clinical:** a lot of white space, a calm sea and teal palette ("Darya" means sea, and "Noor" means light), rounded cards and subtle depth.
- The clinic's real logo and colors will be used once there is access to the site or brand files.
- Mobile first. Patients will mostly use phones, and the staff panel is optimized for desktop.
- Accessible: WCAG AA contrast, keyboard navigation, and labels on the tooth chart for screen readers.

---

## 8. Milestones

1. **Brief sign-off** (this document) and answers to the open questions.
2. **Foundation:** project scaffold, design system, i18n and RTL, role switcher, mock data layer, Pages deploy.
3. **Patient core:** dashboard, booking, schedule and reminders, profile, language switch.
4. **Tooth chart:** arch view and tooth detail view, history timeline, time-travel slider, dentist edit mode.
5. **Communication:** clinic chat, AI assistant with the knowledge base.
6. **Money:** transactions, installments, simulated checkout, receipts.
7. **Staff and admin:** requests inbox, calendar, patient directory, users and roles, settings, knowledge-base editor, KPIs.
8. **Polish:** extras from section 4, a demo walkthrough, and a README showing how to connect the real API.

---

## 9. Moving from demo to production (later)

- A real backend (or the clinic's existing system) with authentication (OTP by SMS is usual in Iran), role-based access enforced **on the server**, and an audit log.
- Encrypted storage for medical data, backups and a privacy policy, with patient consent recorded.
- A real payment gateway (e.g. an Iranian Shaparak PSP such as Zarinpal or IDPay).
- An SMS provider for reminders (e.g. Kavenegar), and optionally Telegram or WhatsApp bots.
- An LLM behind a server proxy for the AI assistant, keeping the "knowledge base only" rule and adding logging.
- Hosting inside Iran may be needed for speed and availability. GitHub Pages is not reliably reachable there.

---

## 10. Decisions so far

- Clinic: **dental only**. Main language: **Persian**, with English as the second language.
- Consultations: **in person and video call**. The demo's video call is a **simulated in-portal call room** (your own camera preview, mute, camera on/off, end call, side chat) and connects to no one. A real provider is plugged in later.
- Extras: **all of section 4**, including the **X-ray and documents** section.
- AI: answers from the website content, **care instructions included**.
- Admin notifications fire when (a) the AI can't answer or the patient taps "Ask the clinic", (b) the patient marks an AI answer as not helpful, (c) a clinic-chat message has no staff reply within a time the admin sets (default 2 h).
- Dentists, logo and colors: **taken from the website**. Sample patients stay fictional.
- Getting the website content: through **your computer, connected with Remote Control**.
- AI chat in the demo: **browser search over the knowledge base, no API key**.
- Roles: **Patient, Dentist, Receptionist, Admin**.
- Persian locale: **Jalali calendar + Toman + Persian digits + RTL**.
- Hosting: **GitHub Pages** from this public repository.

## 11. Open questions

1. **Clinic website content** (still blocked). daryayenoorclinic.com could not be loaded from the build environment (connection reset). Please send the site's text (services, dentists, hours, address, FAQ, prices, aftercare pages) or brand files (logo, colors). Until then the demo uses clearly marked sample content.
- Hosting later: the portal **will live inside the clinic website** (e.g. daryayenoorclinic.com/portal). It will be built as a static bundle that can be served from a sub-path, so it can sit on the existing site's server, inside Iran.
