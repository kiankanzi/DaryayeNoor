# Online consultation: brief

Scope of this brief: online consultations (video call, phone call or chat) for Daryaye Noor Dental Clinic's patient portal.

## What the portal offers now

The first release is limited to these features:

1. **Online consultation request**, with two options: **Dental consultation** and **Dental emergency**. Both are held by video. An emergency request is flagged urgent: the admin is texted, and the patient is told to go to a hospital emergency department if breathing or swallowing is hard or swelling spreads.
2. **The video consultation**, with shared X-rays and photos the dentist draws on.
3. **Dental chart**, including problems and differences the dentist records.
4. **Treatment plans**, set by the dentist.
5. **Chat with the dentist and the front desk**, only from 10 minutes before a consultation until 24 hours after it. Patients cannot start other conversations, and the front desk answers in the same chat.
6. **X-rays and documents**, the patient's files. A patient who had an X-ray taken at another practice or radiology centre can add **a link to it** instead of a file, on this page or in the Details step of a consultation request, with where it was taken (and, on the page, when). Only http and https links are accepted. The dentist opens the link from the request and from the documents panel during the consultation. A link opens the other centre's viewer, so the dentist cannot draw on it; the patient is told to also upload a photo or screenshot if they want it marked up.

Everything else in this brief and in the demo is built but switched off: phone and chat consultations, booking in-person visits, the AI assistant, care instructions, payments page and installments, forms, and referrals. The consultation fee is still paid online. Each part can be switched back on in `src/lib/features.ts`.

**Unchanged:** in-person consultations and treatment bookings, and medical history. During an online consultation the dentist can update the patient's dental chart (problems and differences, see section 4), suggest a treatment plan, and draw on the patient's X-rays and photos. Marks on an X-ray are saved alongside it and never alter the original.

**The rules, as decided by the clinic:**

0. There are three kinds of online consultation, with different fees (clinic settings):

   | Kind | How it works | Fee |
   |---|---|---|
   | Video call | Patient and dentist see each other; documents are shown and marked on screen | The consultation's full price |
   | Phone call | The dentist calls the patient at the booked time; documents are shown and marked in the portal | 70% of the video fee |
   | Chat | Text messages and photos, in real time at the booked time | 50% of the video fee |

   After every online consultation the patient can **chat with the dentist for 24 hours** (a clinic setting) for follow-up questions. Outside a consultation and its follow-up window, patients cannot start a chat with a dentist; they message the front desk.

1. Each dentist opens the hours in which they take online consultations. Patients can only pick times inside those hours.
2. Every request must still be confirmed by **the consulting dentist**. The front desk sees new requests but cannot confirm them. The admin can confirm on the dentist's behalf.
3. A request booked by the patient in the portal becomes final only **after the fee is paid online**. The patient pays after the dentist confirms.
4. A patient may instead call the clinic. The front desk books it for them, the dentist confirms it, and **no online payment** is needed.

---

## 1. Who takes part

| Who | Signs in with | Role in an online consultation |
|---|---|---|
| Patient | Mobile number + one-time SMS code. A new number must sign up with first and last name | Requests the consultation, sends X-rays, pays, joins, shares photos, asks follow-up questions |
| Consulting dentist | Username + password; SMS alerts to their mobile number | Sets online hours, confirms or declines, sets the price, runs the consultation, marks up documents, updates the dental chart, suggests a treatment plan |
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

1. **Sign in** with their mobile number and the code sent by SMS. **A number that is not registered** must sign up first: the patient enters their first and last name (both required), then the SMS code. The account is created with the clinic's default dentist, the front desk is told, and the rest of the profile (birth date, insurance, medical history) is filled in later under **My account** or at the first visit.
2. **Book consultation.** Choose a consultation type. Only these can be held online: check-up and consultation, implant consultation, orthodontic consultation, and cosmetic and smile design. All treatments stay in person.
3. **Choose how:** "In person", "Video call", "Phone call" or "Chat". Each online option shows its fee. The page explains that an online consultation is paid after the dentist confirms, or can be booked by phone without online payment.
4. **X-ray notice.** As soon as an online option is chosen, a notice says that **uploading an X-ray is recommended** (panoramic, periapical or bitewing) or photos of the teeth, because the dentist sees them before the consultation and draws on them during it.
5. **Choose a dentist.** Only dentists with online hours can be picked; the patient's own care team is listed first.
6. **Choose a day and time** inside that dentist's online hours, at least 1 hour ahead.
7. **Details.** Add a reason or pain level, and upload X-rays and photos (marked "Recommended"), or add a link to an X-ray taken elsewhere. The files and links are saved to the patient's **X-rays and documents**, linked to this request. If no X-ray is attached, the summary reminds the patient once more; sending without one is still allowed.
8. **Send the request.** The patient sees "Waiting for Dr X to confirm". The time is held. The dentist's notice says how many files were attached, and the files open from the request.
9. **The dentist confirms.** The patient gets an SMS: the price, and a link to pay by the due time.
10. **Pay.** The patient goes to the bank's payment page from **Appointments** or **Home**. Card details are entered only on the bank's page, never in the portal. After payment the patient gets an SMS with the payment reference, and the booking is confirmed.
11. **Not paid in time.** The booking expires, the time is freed, and the patient gets an SMS.
12. **Reminders.** An SMS 24 hours before, and another 10 minutes before ("you can join now").
13. **Join.** The button ("Join call", "Open consultation" or "Open chat") works from 10 minutes before the start until the end of the visit. All three kinds open the same consultation page:
    - **Video:** both cameras, with the chat beside the call.
    - **Phone:** the dentist sees the patient's number and calls from the clinic phone or their mobile; the patient sees "The dentist will call you on 09xx…". The page is used to show documents and draw on them during the call.
    - **Chat:** the conversation fills the page. Photos sent in the chat are saved as documents, so the dentist can put one on screen and draw on it.
14. **During the consultation:**
    - Either side can put one of the patient's X-rays or documents on screen. Files sent with the request are listed first.
    - The patient can upload a new photo, for example of a sore tooth.
    - The dentist marks the document (pen, arrow, circle, text). The patient sees each mark as it is drawn.
    - The dentist can open the patient's **dental chart** and record problems and differences (section 4), and **suggest a treatment plan** (section 4).
15. **The dentist ends the consultation.** It is marked completed. The patient is told that the **follow-up chat** is open for 24 hours, with the closing time. Either side can write; photos can be sent. When the window closes, the chat becomes read-only and the patient is offered a new consultation.
16. **After the consultation.** The dentist's marks stay on that document under **X-rays and documents**, the chart shows the new problems, and a suggested plan appears under **Treatment plans** marked "Suggested in the online consultation on {date}". The patient can rate the visit. Any treatment is booked in person through the normal, unchanged flow.

**Changes and cancelling:** the patient can cancel up to 24 hours before (a clinic setting). The time cannot be changed while payment is due; the patient cancels and books again instead.

## 4. Dental chart and treatment plans from a consultation

**Problems.** The dentist picks a tooth on the chart and records a problem: cavity, crack, fracture, abscess or infection, gum disease, gum recession, wear, sensitivity, loose tooth, staining, impacted tooth, or other. Each problem has a **severity** (mild, moderate or severe), and cavities, cracks, fractures, wear and stains also record the affected surfaces. A note is optional.

**Differences.** Where the patient's mouth differs from what the chart shows, the dentist records a difference: missing tooth, extra tooth, rotated, out of line, work not on the chart (a filling or crown done elsewhere), or a retained baby tooth. Differences have no severity. A "missing" difference also shows the tooth as missing on the chart.

**On the chart:** cavities are drawn in brown on the affected surfaces; each tooth with a problem has a dot in the colour of its worst severity (yellow mild, orange moderate, red severe); a blue diamond marks a difference. A list beside the chart shows problems by severity, then differences. A problem is marked **resolved** once treated (it moves to a "Resolved" list and leaves the chart), or deleted if recorded by mistake. The patient sees the chart and the list under **Dental chart**, and is told once per consultation that their chart was updated. Dentists can also record problems from the patient's record outside a consultation.

**Treatment plans.** Only the dentist sets a treatment plan; the patient accepts or declines it, as before. During a consultation, **Suggest a treatment plan** opens the plan editor for this patient. **Add from recorded problems** adds an item for each open problem that the plan does not cover yet (for example a filling for a cavity, a root canal for an abscess, a crown for a crack, an implant for a missing tooth), with the clinic price; severe problems go into the first phase. The plan is linked to the consultation.

## 5. Booking by phone

1. The patient calls the clinic.
2. The front desk opens **New appointment** in the calendar and chooses "Video call", "Phone call" or "Chat". The price is filled in from the fee for that kind. Times outside the dentist's online hours are refused.
3. The booking is marked "Booked by phone" and goes to the dentist to confirm, like any other request.
4. When the dentist confirms, the booking is confirmed straight away. There is no online payment; the fee is settled as the clinic usually does.

## 6. The clinic's path

1. **Online hours.** Each dentist opens **Clinic calendar → Online consultation hours** and ticks the days and times they take online consultations (all three kinds). The admin can do this for any dentist. The front desk and admin are told of every change; a dentist is texted if someone else changed their hours.
2. **A request arrives.** The dentist gets an SMS and an in-app notice saying the kind of consultation and how many files were attached. The front desk sees it under **Requests → Bookings** with "Waiting for Dr X". The attached files open from the request. Urgent requests (pain 7 or more) are also texted to the admin.
3. **The dentist confirms** with a price, duration and optional note, or declines with a reason.
4. **No answer in time.** If the dentist has not answered within 2 hours (a clinic setting), the admin gets an SMS and the dentist gets a reminder SMS. The admin can confirm for them.
5. **Payment.** The dentist and front desk are told when the patient pays, or when an unpaid booking expires.
6. **On the day.** The visit shows in the calendar with a video, phone or chat badge. The dentist joins from the calendar or the visit card.
7. **During and after.** The dentist updates the chart and suggests a plan from the consultation page, then presses **End consultation**, which marks it completed and opens the 24-hour follow-up chat. Patient messages in the follow-up chat reach the dentist's inbox with an in-app notice. A no-show is marked from the calendar as before.

## 7. Notifications: who is told what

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
| Consultation ended | In-app: follow-up chat open until {time} | — | — | — |
| Chat message during a consultation or follow-up | — | In-app | — | — |
| Chart updated (once per consultation) | In-app | — | — | — |
| Treatment plan suggested | In-app | — | — | — |
| New patient signed up | In-app: welcome | — | In-app | — |
| Online hours changed | — | **SMS** if changed by someone else | In-app | In-app |

**Refunds (proposed, as the demo does it):** a paid fee is refunded if the clinic cancels, or if the patient cancels before the 24-hour limit. Later cancellations are not refunded.

### What the demo does today

The rules above all work in the demo at https://kiankanzi.github.io/DaryayeNoor/ with these limits:

- **SMS** is not sent. Each notice that would be texted is marked "SMS sent" in the inbox.
- **Payment** is simulated: the "Go to payment page" button marks it paid. No card details are asked for.
- **Timers** (escalation, expiry) run in the open browser, every minute.
- **The video call** shows your own camera; the other side is a placeholder. **The phone call** is not placed; the dentist's page shows the number to call. Chat, document sharing and live marks work between two browser tabs on one computer.
- **Sign-up** shows the SMS code on screen.
- **All data** is stored in the visitor's own browser.

## 8. Providers (recommended)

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

## 9. What "functional in the cloud" needs

The screens stay as they are. The parts below move from the browser to a server:

1. **Server and database.** They hold accounts, appointments, notifications, documents and marks. The server offers the same actions the demo already uses (in `src/data/api.ts`), so the screens change little.
2. **Sign-in and sign-up.** Real SMS codes for patients, with sign-up for new numbers (first and last name); password plus SMS code for staff. The server checks the role on every action. The admin's "act as" is logged under the admin.
3. **SMS** through SMS.ir, with Kavenegar as a backup.
4. **Payment** through Zarinpal: the server creates the payment, the bank returns the patient to the portal, and the server checks the payment with Zarinpal before confirming.
5. **Video and chat** through LiveKit on the clinic's server (chat messages are also stored by the server, for the follow-up window). Phone consultations need no provider: the dentist calls from the clinic's phone. If the clinic prefers not to show patients' numbers to dentists, a masked-calling service can be added later.
6. **File storage.** Private storage for X-rays, photos and documents, opened only through short-lived links.
7. **Scheduled jobs** on the server: reminders, escalation, payment expiry, no-shows.
8. **Basics.** HTTPS, daily backups, an audit log, and patient consent to video consultations (added to the existing consent forms).
9. **Address,** for example `portal.daryayenoorclinic.com`, linked from the clinic website.

## 10. Still to decide

1. **Refunds:** is the proposed rule above right?
2. **Escalation:** 2 hours, then the admin?
3. **Payment window:** 24 hours, and never later than 2 hours before?
4. **Reminder times:** 24 hours and 10 minutes before?
5. **Other care-team dentists:** should they be told when a consultation is confirmed?
6. **Recording:** proposed off.
7. **More than one dentist on a call,** for example during a referral?
8. **Domain name** for the portal.
9. **Who signs up** with the SMS, payment and hosting providers: they need the clinic's legal details.
10. **Fees for phone and chat:** 70% and 50% of the video fee, proposed.
11. **Follow-up chat:** 24 hours after every online consultation, proposed. Should it also follow in-person visits?
12. **New patients' dentist:** sign-ups are assigned the clinic's default dentist until the front desk changes it.
