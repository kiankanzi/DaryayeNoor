# Online consultation: brief

Scope of this brief: video consultations only, for Daryaye Noor Dental Clinic's patient portal.

**Unchanged:** in-person consultations and treatment bookings, and the patient's dental history (dental chart, X-rays and documents, treatment plans, medical history). An online consultation only *reads* the dental history. A dentist's marks on an X-ray during a call are saved alongside it and never alter the original.

**The rule this brief adds:** an online consultation is never confirmed, and the patient never gets a call link, until the consulting dentist, the front desk and the admin have been notified by SMS and in the app, and a staff member has confirmed it with a price and duration.

---

## 1. Who takes part

| Who | Signs in with | Role in an online consultation |
|---|---|---|
| Patient | Mobile number + one-time SMS code | Requests the consultation, joins the call, shares photos |
| Consulting dentist | Username + password; SMS alerts go to their mobile number | Confirms or declines, runs the call, marks up documents |
| Front desk (receptionists) | Username + password; SMS alerts to their mobile number | Confirms or declines on the dentist's behalf, sets the price and time estimate |
| Admin | Username + password; SMS alerts to their mobile number | Sees everything, steps in when nobody answers, can act for anyone |
| Other dentists on the patient's care team | Username + password | Told about the consultation if the clinic wants that (see decisions) |

Staff accounts, with their mobile numbers, are created by the admin under **Users and roles**. SMS alerts go to the number on each account.

## 2. The patient's path

1. **Sign in** on the patient page with their mobile number and the code sent by SMS.
2. **Book consultation.** Choose a consultation type. Only these can be held by video: check-up and consultation, implant consultation, orthodontic consultation, and cosmetic and smile design. All treatments stay in person.
3. **Choose a dentist.** The patient's own care team is listed first.
4. **Choose "Video call"**, then a day and a free time. Times come from the dentist's working days and the clinic's hours, in 30-minute steps, at least 1 hour ahead. Add a reason or pain level if wanted.
5. **Send the request.** The patient sees "Waiting for the clinic's estimate". The time is held so nobody else can take it.
6. **Confirmation.** The patient gets an SMS and an in-app notice with the date, time, estimated price and duration, plus a calendar file. If the clinic declines, the notice gives the reason and the patient can choose another time.
7. **Reminders.** An SMS 24 hours before, and another 10 minutes before ("you can join now").
8. **Join the call.** The **Join** button works from 10 minutes before the start until the end of the visit. The page asks for camera and microphone access; a text chat is available in the call.
9. **During the call**:
   - Either side can put one of the patient's X-rays or documents on screen.
   - The patient can upload a new photo, for example of a sore tooth.
   - The dentist marks the document (pen, arrow, circle, text). The patient sees each mark as it is drawn.
10. **After the call.** The dentist's marks stay on that document under **X-rays and documents**. The patient can rate the visit. Any treatment is then booked in person through the normal, unchanged flow.

The patient can cancel or change the time up to 24 hours before (the clinic setting). A new time goes back through confirmation and notifications.

## 3. The clinic's path

1. **The request arrives.** The consulting dentist, the front desk and the admin are notified (section 4). It appears under **Requests → Bookings**, marked as video.
2. **Confirm with an estimate.** The dentist or front desk sets the price, the duration and an optional note, then confirms. Or they decline with a reason, or suggest another time.
3. **On the day.** The visit shows in the clinic calendar with a video badge. The dentist joins from the calendar or the visit card.
4. **In the call.** The dentist opens the patient's documents panel, shows an X-ray, and marks it up.
5. **Afterwards.** The dentist marks the visit completed or a no-show and adds notes. A treatment plan or referral, if needed, goes through the existing flows.

## 4. Notifications: who is told what, and when

Every notice goes to the person's portal inbox and, where marked SMS, to the mobile number on their account.

| Event | Patient | Consulting dentist | Front desk | Admin | Other care-team dentists |
|---|---|---|---|---|---|
| Patient requests a video consultation | In-app ("request received") | **SMS + in-app**, must act | **SMS + in-app**, must act | In-app (SMS if urgent) | — |
| No answer within the set time (proposed 2 hours) | — | SMS reminder | SMS reminder | **SMS: escalation** | — |
| Confirmed with an estimate | **SMS + in-app** + calendar file | In-app | In-app | — | In-app, if enabled |
| Declined, or another time suggested | **SMS + in-app** with the reason | — | — | — | — |
| Patient asks for another time | In-app | **SMS + in-app** | **SMS + in-app** | — | — |
| 24 hours before | **SMS** | In-app (day's list) | — | — | — |
| 10 minutes before | **SMS**: "join now" | **SMS**: "join now" | — | — | — |
| Patient is in the waiting room and the dentist is not | — | **SMS** | In-app | — | — |
| Cancelled by either side | **SMS** | **SMS + in-app** | In-app | — | — |
| Marked no-show or completed | In-app (+ rating request) | — | — | Shown in the activity log | — |

Urgent requests (pain level 7 or more) also go to the admin by SMS straight away.

### What the demo does today, and the gap

- **A new request** notifies only the shared front-desk inbox, in the app. **The chosen dentist is not notified individually, and nobody gets an SMS.** This must change before going live.
- **Confirmation** notifies the patient in the app only.
- **Reminders and the escalation timer** are simulated in the browser.
- **The video call** is simulated: it shows your own camera, and the other side is a placeholder. Document sharing and live marks work between two browser tabs on one computer, not between two people.
- **All data** is stored in the visitor's own browser.

## 5. What "functional in the cloud" needs

The screens stay as they are. The parts below move from the browser to a server:

1. **Server and database.** These hold accounts, appointments, notifications, documents and marks. The server offers the same actions the demo already uses (in `src/data/api.ts`), so the screens change little.
2. **Sign-in.**
   - Patients: real SMS one-time codes.
   - Staff: password plus an SMS code (two-step).
   - The server checks every role on every action. The admin's "act as" is logged under the admin.
3. **SMS gateway.** An Iranian SMS provider with the clinic's sender number. It needs an account and an API key.
4. **Video.** A real WebRTC service (for example self-hosted LiveKit or Jitsi) plus a relay (TURN) server, so calls connect on mobile networks. It must be reachable for patients in Iran. Calls are not recorded unless the clinic decides otherwise.
5. **Live document sharing.** The shared document and the marks travel over the same live connection as the call, so the patient sees marks instantly on their own device.
6. **File storage.** Private storage for X-rays, photos and documents, reachable only through short-lived links.
7. **Scheduled jobs.** The 24-hour and 10-minute reminders, the "no answer" escalation, and no-show marking.
8. **Hosting.** Hosting inside Iran keeps the service reachable for patients and keeps medical data in the country. Many foreign cloud, SMS and video services cannot serve Iran because of sanctions, so the providers must be chosen with that in mind.
9. **Basics.** HTTPS, daily backups, an audit log, and patient consent to video consultations (added to the existing consent forms).
10. **Address.** For example `portal.daryayenoorclinic.com`, linked from the clinic website.

## 6. Decisions needed before building

1. **"Notified before a booking is available":** which of these does the clinic mean?
   - **(a)** Every request must be confirmed by staff before it is booked. This is what this brief proposes.
   - **(b)** Each dentist also switches on the hours they accept video consultations, and patients see only those hours.
   - Both are possible.
2. **Who may confirm:** the dentist only, the front desk only, or either one?
3. **Escalation:** after how long without an answer, and to whom? Proposed: 2 hours, then the admin.
4. **Other care-team dentists:** should they be told when a consultation is confirmed?
5. **Payment:** is the consultation fee paid before the call (online payment), at the clinic later, or is the consultation free?
6. **Providers:** hosting, SMS gateway and video service. Domain name.
7. **Reminder times:** 24 hours and 10 minutes before, or different?
8. **Recording:** proposed off.
9. **More than one dentist on a call** (for example during a referral)?
