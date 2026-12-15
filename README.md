# Raabta (رابطہ) by ShifaCare

**Book your doctor the way you talk.** Raabta is the appointment assistant for ShifaCare Family Clinic. Patients type what they need in English, Roman Urdu, or both ("Thursday wala appointment Friday same time kar do"). Raabta reads the request, checks the real schedule, and proposes a change. **Nothing is saved until the patient presses Confirm.**

Built for **Infinity Hack '26** (AI Clinic Booking Assistant challenge).

| | |
|---|---|
| **Live app** | https://shifacare-assistant.onrender.com |
| **Demo video** | _link to be added_ |
| **Team** | Ehtesham Zahid ([@Ehtesham-Zahid](https://github.com/Ehtesham-Zahid)) |

> The app runs on Render's free plan. If it has been idle, the first load can take up to a minute while it wakes up.

---

## Demo logins

Every account uses the password **`Demo123!`**. The login page has one-tap buttons for each account.

| Role | Email |
|---|---|
| Patient | `bilal@shifacare.example` |
| Patient | `usama@shifacare.example` |
| Patient | `rabia@shifacare.example` |
| Patient | `hira@shifacare.example` |
| Reception | `reception@shifacare.example` |
| Doctor (GP) | `nadia@shifacare.example` |
| Doctor (Dentist) | `kashif@shifacare.example` |
| Doctor (Paediatrician) | `amna@shifacare.example` |

The clinic clock is fixed at **Tue 15 Dec 2026, 09:00 (Asia/Karachi)**, so "tomorrow", "Friday" and "day after tomorrow" always mean the same dates. The seed data has three bookings: Bilal on Thu 17 at 11:00 with Dr. Nadia, Usama on Wed 16 at 16:00 with Dr. Kashif, and Rabia on Thu 17 at 11:00 with Dr. Amna. **Reset demo data** on the reception screen restores them.

### Clinic hours

| Doctor | Speciality | Days | Hours |
|---|---|---|---|
| Dr. Nadia Rehman | General Physician | Mon–Fri | 10:00–13:00 |
| Dr. Kashif Mir | Dentist | Mon, Wed, Fri | 15:00–18:00 |
| Dr. Amna Farooq | Paediatrician | Tue, Thu | 11:00–14:00 |

Appointments are 30 minutes and start on the hour or the half hour. The clinic is closed on weekends.

---

## What it does

**Patients**
- Chat to book, reschedule or cancel in English, Roman Urdu or a mix. Raabta replies in the patient's language.
- Live progress lines while it works ("Checking Dr. Nadia's availability on Friday 18 December…"), never a blank wait.
- Every change appears as a card (old → new) with **Confirm** and **Not now**. A proposed move also shows on the patient's week as a dashed "ghost" block.
- If a slot is taken, Raabta says so and offers the nearest free times as one-tap chips.
- A week wall shows each doctor's working hours, plus the patient's own visits and the free slots.

**Reception**
- A live table of every appointment, with filters by doctor, date and status.
- A per-doctor day schedule showing free and booked slots.
- A **change log** recording every booking, move and cancel, with who made it.
- **Reset demo data** to restore the seed state.

**Doctors**
- Each doctor sees their own schedule for the day.

**Guardrails**
- **Double booking is impossible.** A partial unique index in Postgres allows one `BOOKED` appointment per doctor per slot. Even if two patients press Confirm at the same moment, only one booking succeeds.
- **The AI proposes, the code decides.** The model can only call tools. Every rule is checked in TypeScript before a proposal is shown, and again when the patient confirms: past dates, closed days, doctor's hours, slot boundaries, the slot already taken, and the patient already booked elsewhere at that time.
- **Privacy.** A patient only ever sees their own appointments. Other patients are never named, and the assistant refuses requests like "show me all patients".
- **Emergencies.** Signs like chest pain or difficulty breathing get "call 1122 or go to the nearest emergency department now", and nothing is booked.

---

## How it works

```
Patient message
   │
   ▼
/api/chat (NDJSON stream) ──► Claude (tool use)
                                 │  get_my_appointments · list_doctors · check_availability
                                 │  propose_booking · propose_reschedule · propose_cancel
                                 ▼
                     rules in src/lib/schedule.ts  ──►  pending action saved (not applied)
                                 │
   card with Confirm / Not now ◄─┘
   │
   ▼  Confirm
/api/actions/[id] ──► re-validate ──► one transaction ──► change_log ──► reception sees it
```

- **Natural language → structured action:** Claude reads the message using a calendar table of the coming days. It decides which tool to call and writes the reply in the patient's language.
- **Proposals are stored, not applied.** A `propose_*` tool validates the request and saves a pending action. The database changes only when the patient's Confirm runs `executePending`, inside a transaction that checks everything again.
- **Streaming:** the chat endpoint streams NDJSON events (status lines, text, proposal cards), so the UI updates as the work happens.

### Stack

| Layer | Choice |
|---|---|
| App | Next.js 15 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4, Funnel Display / Funnel Sans, Noto Nastaliq Urdu |
| Database | PostgreSQL via `postgres` (porsager) |
| Auth | Email + password (bcrypt), signed HTTP-only session cookie (`jose`) |
| AI | Anthropic SDK, `claude-opus-5-5` with tool use |
| Validation | Zod |
| Hosting | Render (web service + managed Postgres, `render.yaml` blueprint) |

### Project layout

```
src/app/            pages (/, /login, /patient, /reception, /doctor) and API routes
src/app/api/chat    the assistant: streams status, text and proposal cards
src/app/api/actions confirm / discard a pending proposal
src/lib/ai/         system prompt, tool definitions, agent loop
src/lib/schedule.ts clinic rules and free-slot calculation
src/lib/appointments.ts  proposals, transactional execute, change log
src/lib/clinic.ts   fixed clinic clock and date helpers
db/schema.sql       tables + the double-booking unique index
scripts/setup-db.ts creates tables and seeds demo accounts and appointments
demo/               scripts used to record and edit the demo video
```

---

## Run it locally

Requirements: Node 20+, a Postgres database, and an Anthropic API key.

```bash
git clone https://github.com/Ehtesham-Zahid/clinic-booking-assistant.git
cd clinic-booking-assistant
npm install
cp .env.example .env.local   # then fill in the values
```

```bash
set -a && . ./.env.local && set +a && npm run db:setup
```

```bash
npm run dev
```

Open http://localhost:3000 and sign in with any demo account.

### Environment variables

| Name | Required | What it is |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string |
| `SESSION_SECRET` | yes | Any long random string; signs the login cookie |
| `ANTHROPIC_API_KEY` | yes | API key for Claude |
| `AI_MODEL` | no | Defaults to `claude-opus-5-5` |
| `CLINIC_TODAY` | no | Fixed clinic date, default `2026-12-15` |
| `CLINIC_NOW` | no | Fixed clinic time, default `09:00` |

`npm run db:setup` is safe to run repeatedly. It creates the tables, upserts the demo accounts and restores the seed appointments. With `--keep-data` (as on Render), it only seeds when the database is empty.

### Deploy to Render

The repo includes a `render.yaml` blueprint: one free Postgres database and one web service. Create a Blueprint from the repo, then paste `ANTHROPIC_API_KEY` into the service's environment. Every other variable is set by the blueprint.

---

## Limitations

- **Fixed clock.** The clinic date is pinned to 15 Dec 2026 for the demo. A real deployment would use the actual time.
- **No sign-up, no reminders.** Accounts are seeded, and there are no SMS or WhatsApp notifications yet.
- **Simple schedule model.** Each doctor has one weekly pattern, with no holidays, leave or breaks, and all appointments are 30 minutes.
- **The landing page's "Today at ShifaCare" feed is illustrative**, built from the demo patients' names, not live data.
- **The AI can misread** an unusual message. It can never change data without the patient's Confirm, and every rule is enforced in code, so the worst case is a wrong proposal the patient can decline.
- **Free hosting** sleeps when idle, so the first request can be slow.
