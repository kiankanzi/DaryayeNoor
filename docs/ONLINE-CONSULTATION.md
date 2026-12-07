# Online consultation: brief

Scope of this brief: video consultations only, for Daryaye Noor Dental Clinic's patient portal.

**Unchanged:** in-person consultations and treatment bookings, and the patient's dental history (dental chart, X-rays and documents, treatment plans, medical history). An online consultation only *reads* the dental history. A dentist's marks on an X-ray during a call are saved alongside it and never alter the original.

**The rules, as decided by the clinic:**

1. Each dentist opens the hours in which they take online consultations. Patients can only pick times inside those hours.
2. Every request must still be confirmed by **the consulting dentist**. The front desk sees new requests but cannot confirm them. The admin can confirm on the dentist's behalf.
3. A request booked by the patient in the portal becomes final only **after the fee is paid online**. The patient pays after the dentist confirms.
4. A patient may instead call the clinic. The front desk books it for them, the dentist confirms it, and **no online payment** is needed.

---

## 1. Who takes part

| Who | Signs in with | Role in an online consultation |
|---|---|---|
| Patient | Mobile number + one-time SMS code | Requests the consultation, pays, joins the call, shares photos |
| Consulting dentist | Username + password; SMS alerts to their mobile number | Sets online hours, confirms or declines, sets the price, runs the call, marks up documents |
| Front desk (receptionists) | Username + password | Sees requests; books by phone for patients who call; cannot confirm |
| Admin | Username + password; SMS alerts to their mobile number | Sees everything; is texted when a dentist does not answer; can confirm or change hours for any dentist |

Staff accounts, with their mobile numbers, are created by the admin under **Users and roles**. SMS alerts go to the number on each account.

## 2. Status of a booking

| Status | Meaning |
|---|---|
| Waiting for confirmation | Sent by the patient or the front desk; the time is held |
| Awaiting payment | The dentist confirmed; the patient must pay by the due time |
| Confirmed | Paid, or booked by phone and confirmed. The call link works |
| Declined | The dentist declined, with a reason |
| Expired | Not paid in time; the time is freed |
| Cancelled, completed, no-show | As for other visits |

**Payment due time:** 24 hours after the dentist confirms (a clinic setting), but never later than 2 hours before the visit, and never sooner than 1 hour after confirmation.

## 3. The patient's path (booking in the portal)

1. **Sign in** with their mobile number and the code sent by SMS.
2. **Book consultation.** Choose a consultation type. Only these can be held by video: check-up and consultation, implant consultation, orthodontic consultation, and cosmetic and smile design. All treatments stay in person.
3. **Choose "Video call" or "In person".** The page explains that a video consultation is paid online after the dentist confirms, or can be booked by phone without online payment.
4. **Choose a dentist.** Only dentists with online hours can be picked; the patient's own care team is listed first.
5. **Choose a day and time** inside that dentist's online hours, at least 1 hour ahead. Add a reason or pain level if wanted.
6. **Send the request.** The patient sees "Waiting for Dr X to confirm". The time is held.
7. **The dentist confirms.** The patient gets an SMS: the price, and a link to pay by the due time.
8. **Pay.** The patient goes to the bank's payment page from **Appointments** or **Home**. Card details are entered only on the bank's page, never in the portal. After payment the patient gets an SMS with the payment reference, and the booking is confirmed.
9. **Not paid in time.** The booking expires, the time is freed, and the patient gets an SMS.
10. **Reminders.** An SMS 24 hours before, and another 10 minutes before ("you can join now").
11. **Join the call.** The **Join** button works from 10 minutes before the start until the end of the visit.
12. **During the call:**
    - Either side can put one of the patient's X-rays or documents on screen.
    - The patient can upload a new photo, for example of a sore tooth.
    - The dentist marks the document (pen, arrow, circle, text). The patient sees each mark as it is drawn.
13. **After the call.** The dentist's marks stay on that document under **X-rays and documents**. The patient can rate the visit. Any treatment is booked in person through the normal, unchanged flow.

**Changes and cancelling:** the patient can cancel up to 24 hours before (a clinic setting). The time cannot be changed while payment is due; the patient cancels and books again instead.

## 4. Booking by phone

1. The patient calls the clinic.
2. The front desk opens **New appointment** in the calendar and chooses "Video call". Times outside the dentist's online hours are refused.
3. The booking is marked "Booked by phone" and goes to the dentist to confirm, like any other request.
4. When the dentist confirms, the booking is confirmed straight away. There is no online payment; the fee is settled as the clinic usually does.

## 5. The clinic's path

1. **Online hours.** Each dentist opens **Clinic calendar → Online consultation hours** and ticks the days and times they take video calls. The admin can do this for any dentist. The front desk and admin are told of every change; a dentist is texted if someone else changed their hours.
2. **A request arrives.** The dentist gets an SMS and an in-app notice. The front desk sees it under **Requests → Bookings** with "Waiting for Dr X". Urgent requests (pain 7 or more) are also texted to the admin.
3. **The dentist confirms** with a price, duration and optional note, or declines with a reason.
4. **No answer in time.** If the dentist has not answered within 2 hours (a clinic setting), the admin gets an SMS and the dentist gets a reminder SMS. The admin can confirm for them.
5. **Payment.** The dentist and front desk are told when the patient pays, or when an unpaid booking expires.
6. **On the day.** The visit shows in the calendar with a video badge. The dentist joins from the calendar or the visit card.
7. **Afterwards.** The dentist marks it completed or a no-show and adds notes. A treatment plan or referral goes through the existing flows.

## 6. Notifications: who is told what

Each notice goes to the person's portal inbox. **SMS** means a text to the mobile number on their account as well.

| Event | Patient | Consulting dentist | Front desk | Admin |
|---|---|---|---|---|
| Request made in the portal | In-app | **SMS**: needs your confirmation | In-app: waiting for Dr X | **SMS** if urgent |
| Request made by phone | In-app | **SMS**: needs your confirmation | In-app | **SMS** if urgent |
| No answer within 2 hours | — | **SMS** reminder | — | **SMS**: escalation |
| Confirmed, portal booking | **SMS**: pay by the due time | — | In-app: awaiting payment | — |
| Confirmed, phone booking | **SMS**: confirmed | — | In-app | — |
| Paid | **SMS** with the payment reference | **SMS** | In-app | — |
| Not paid in time | **SMS**: expired | In-app | — | — |
| Declined | **SMS** with the reason | — | — | — |
| 24 hours before | **SMS** | In-app (day's list) | — | — |
| 10 minutes before | **SMS**: join now | **SMS**: join now | — | — |
| Cancelled | **SMS** | **SMS** | In-app | — |
| Online hours changed | — | **SMS** if changed by someone else | In-app | In-app |

**Refunds (proposed, as the demo does it):** a paid fee is refunded if the clinic cancels, or if the patient cancels before the 24-hour limit. Later cancellations are not refunded.

### What the demo does today

The rules above all work in the demo at https://kiankanzi.github.io/DaryayeNoor/ with these limits:

- **SMS** is not sent. Each notice that would be texted is marked "SMS sent" in the inbox.
- **Payment** is simulated: the "Go to payment page" button marks it paid. No card details are asked for.
- **Timers** (escalation, expiry) run in the open browser, every minute.
- **The video call** shows your own camera; the other side is a placeholder. Document sharing and live marks work between two browser tabs on one computer.
- **All data** is stored in the visitor's own browser.

## 7. Providers (recommended)

All of these work inside Iran, take Iranian payment cards, and have Persian support. Prices change often: check them with each provider before signing up.

### SMS: SMS.ir, with Kavenegar as a backup

- **SMS.ir** for every text. Its "verify" service sends a pre-approved template (for example "Your code is {code}" or "Dr {name} confirmed your consultation; pay by {time}: {link}"). Template texts are approved once; after that they are delivered fast and are not blocked as advertising. Each value in a template is limited to 25 characters, so links must be short.
- **Kavenegar** as a backup. If SMS.ir fails, the server sends the same text through Kavenegar. Kavenegar also offers voice calls that read out a code, useful for patients whose phones block texts.
- Both need: a company or personal account with identity checks, a dedicated sender number, and an API key kept on the server.

### Payment: Zarinpal, with Zibal as a backup

- **Zarinpal:** fee 0.5% per payment, at most 16,000 Toman, plus 500 Toman, plus VAT on the fee. The lowest fee of the well-known gateways.
- **Zibal:** fee 1%, at most 20,000 Toman, plus VAT. A good alternative with a simple API.
- Either one needs an **eNamad** trust badge for the domain. Zarinpal offers a free first month of fees when eNamad is obtained through it. The eNamad must be renewed on time, or the gateway can be restricted.

### Hosting: ArvanCloud

- **ArvanCloud** for everything: a virtual server for the portal, database and video server; object storage for X-rays and documents; and its CDN, DNS and firewall in front of the site. It ranks first among Iranian clouds, and its network is the strongest, which matters most for video.
- **Liara** is a simpler and cheaper choice for the portal and database alone (it runs apps without managing a server). Video still needs a virtual server, because the video server needs its own UDP ports. If you prefer Liara for the app, put the video server on an ArvanCloud server.
- Keeping all data in Iran avoids sanctions problems and keeps medical records in the country.

### Video: LiveKit, on the clinic's own server

- **LiveKit** is free, open-source video software. It runs on the clinic's ArvanCloud server, so no foreign service is involved and no call leaves the clinic's servers.
- It includes a relay (TURN) on port 443, so calls connect on mobile data and behind office firewalls.
- Shared documents and marks travel over the same connection as the call.
- A starting server: 4 CPU cores and 8 GB of memory is enough for several calls at once.

## 8. What "functional in the cloud" needs

The screens stay as they are. The parts below move from the browser to a server:

1. **Server and database.** They hold accounts, appointments, notifications, documents and marks. The server offers the same actions the demo already uses (in `src/data/api.ts`), so the screens change little.
2. **Sign-in.** Real SMS codes for patients; password plus SMS code for staff. The server checks the role on every action. The admin's "act as" is logged under the admin.
3. **SMS** through SMS.ir, with Kavenegar as a backup.
4. **Payment** through Zarinpal: the server creates the payment, the bank returns the patient to the portal, and the server checks the payment with Zarinpal before confirming.
5. **Video** through LiveKit on the clinic's server.
6. **File storage.** Private storage for X-rays, photos and documents, opened only through short-lived links.
7. **Scheduled jobs** on the server: reminders, escalation, payment expiry, no-shows.
8. **Basics.** HTTPS, daily backups, an audit log, and patient consent to video consultations (added to the existing consent forms).
9. **Address,** for example `portal.daryayenoorclinic.com`, linked from the clinic website.

## 9. Still to decide

1. **Refunds:** is the proposed rule above right?
2. **Escalation:** 2 hours, then the admin?
3. **Payment window:** 24 hours, and never later than 2 hours before?
4. **Reminder times:** 24 hours and 10 minutes before?
5. **Other care-team dentists:** should they be told when a consultation is confirmed?
6. **Recording:** proposed off.
7. **More than one dentist on a call,** for example during a referral?
8. **Domain name** for the portal.
9. **Who signs up** with the SMS, payment and hosting providers: they need the clinic's legal details.
