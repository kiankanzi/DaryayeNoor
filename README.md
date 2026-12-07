# پرتال بیماران دریای نور — Daryaye Noor Patient Portal (demo)

A demo patient portal for [Daryaye Noor Dental Clinic](https://daryayenoorclinic.com). Persian (RTL, Jalali calendar, Toman) is the main language, with an English switch. All data is sample data, stored only in the visitor's browser.

The full brief is in [`docs/BRIEF.md`](docs/BRIEF.md); the online consultation brief, with the steps to run it for real, is in [`docs/ONLINE-CONSULTATION.md`](docs/ONLINE-CONSULTATION.md). Clinic content used for the assistant and care pages, with its sources, is in [`docs/site-content.md`](docs/site-content.md).

## Try it

Patients and staff sign in on separate pages:

- **Patients:** the portal's home address (`#/`). Enter a mobile number and the one-time code. The demo shows the code on screen; the live portal sends it by SMS.
- **Staff:** `#/staff`. Username (mobile number, email or English surname) and password. Every demo staff account uses the password `demo1234`.

Both pages also list the demo accounts for one-click sign-in:

| Persona | Role | What to look at |
|---|---|---|
| نیلوفر صادقی | Patient | Dental chart with time travel, X-rays, treatment plan, video visit, AI assistant |
| آرش کاظمی | Patient (guardian) | Family account (son Sina, baby teeth), overdue payment |
| مریم توکلی | Admin | Everything staff can do, plus **Act as**: open the portal as any patient or staff member and change data on their behalf (changes are logged under the admin) |
| سارا کریمی | Receptionist | Booking approvals, chats, billing |
| دکتر محمد محمدی | Dentist | Own schedule and care-team patients, dental chart, editing own treatment plans, referrals (one waiting for him) |

Open the portal in two browser tabs, as a patient in one and as staff in the other: bookings, messages and notifications sync between tabs live. Use **Reset demo data** in the user menu to start over.

## What's in it

**For patients**
- Booking: choose a service, a dentist (the patient's care team comes first) and a free slot. Only consultations can be held by video; treatments are in person. Staff set the estimated price and duration of each visit when they approve it.
- Appointments and reminders: calendar view, calendar download (.ics), reschedule or cancel, ratings.
- Clinic chat: attachments and read receipts.
- AI assistant: answers only from the clinic's website content. If it can't answer, the question goes to staff.
- Interactive dental chart: anatomical 2D teeth, front and arch views, FDI or Universal numbering, adult and baby teeth, surfaces, and a time-travel slider.
- X-rays and documents viewer.
- Treatment plans with cost estimates and an e-signature. Every change to a plan is kept in its history, and earlier versions can be opened. If the dentist changes the work or the cost after the patient accepted, the patient approves the change with a new signature.
- Care team: a patient can see several dentists. The profile lists them, with referrals between them.
- Video visits: the patient's X-rays and documents can be put on screen during the call by either side, and new photos uploaded. The dentist marks them up (pen, arrow, circle, text) and the patient sees every mark live; the marks stay on the document in Records afterwards.
- Payments: transactions, installments, simulated checkout and receipts.
- Medical history and consent forms.
- Aftercare instructions from the website.
- Profile, family accounts, notifications and dark mode.

**For the clinic**
- Dashboard.
- Requests inbox: booking approvals with a price and time estimate, referrals to accept or decline, unanswered or "not helpful" AI questions, and chats with no reply after 2 hours.
- Calendar: day, week and month views; staff can book a visit for a patient with its estimate.
- Patient records, with charting for dentists. Treatment plans: the plan's dentist (or an admin) creates, edits and marks it complete. Care team and referrals to another dentist. Profile editing for reception and admin.
- Team inbox.
- Billing: payments, invoices and CSV export.
- Users and roles.
- Assistant knowledge-base editor with a test box.
- Clinic settings: hours, rules, services and prices.
- Activity log.

## Run locally

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`. It uses relative paths and hash routing, so it works from any sub-folder, for example `daryayenoorclinic.com/portal/`.

## Publish on GitHub Pages

1. In the repository on GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Push to `main`, or run the **Deploy demo to GitHub Pages** workflow by hand. The site appears at `https://<user>.github.io/<repo>/`.

## Before going live

- **Logo:** the clinic's mark is in `public/brand/`: `logo-mark.svg` (light backgrounds), `logo-mark-dark.svg` (dark backgrounds) and `logo.svg` (square icon). They are vector traces of the supplied logo (`logo-original.png`); swap in the designer's original vector files if the clinic has them. The colour palette follows the logo: plum `#7A238C` (`brand-700`) with gold `#E0C189` (`gold-300`) as an accent, set in `tailwind.config.js`.
- **Prices:** the service prices in `src/data/seed.ts` (`seedSettings`) are samples.
- **Real data:** every write goes through `src/data/api.ts`, and the shapes are in `src/data/types.ts`. To connect the clinic's backend:
  1. Set `VITE_API_BASE_URL`.
  2. Re-implement the functions in `api.ts` with `fetch` calls, keeping the same signatures.
  3. Load data from the API instead of `buildSeed()` in `src/data/store.ts`.
- **Server-side work:** login, permissions, reminders by SMS, and the unanswered-chat timer need a server. In the demo they run in the browser.
