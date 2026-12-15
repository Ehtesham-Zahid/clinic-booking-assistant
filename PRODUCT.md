# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Patients** of ShifaCare Family Clinic (Lahore) who want to book, move or cancel a doctor visit by typing the way they talk, in English or Roman Urdu, often on a phone between other things.
- **Reception desk** staff who need to see every booking, every change and who made it, live.
- **Doctors** who check their own day.
- Judges at Infinity Hack '26 evaluate the demo on a laptop; the patient chat is the hero screen of the demo video.

## Product Purpose
Raabta is the AI booking assistant for ShifaCare Family Clinic. A patient says what they need; Raabta checks real availability, explains why a slot is not possible, offers the nearest free ones, and prepares a booking card. Nothing changes until the patient confirms. Success: every judge test passes, with no double booking, no silent change, and a clear trail at reception.

## Positioning
The AI only proposes. A database-backed rules engine decides availability, and a single Confirm commits the change in a transaction. Every change is logged with who made it. Raabta understands Roman Urdu and relative dates (kal, parson, next Friday) against a fixed clinic calendar.

## Operating Context
- Clinic date is fixed at Tue 15 Dec 2026, 09:00, for the demo.
- Doctors: Dr. Nadia Rehman (GP, Mon–Fri 10:00–13:00), Dr. Kashif Mir (Dentist, Mon/Wed/Fri 15:00–18:00), Dr. Amna Farooq (Paediatrician, Tue/Thu 11:00–14:00). Slots are 30 minutes.
- Roles: patient, reception and doctor, each with demo logins (password `Demo123!`).
- AI replies take about 10 seconds, so live progress lines ("Checking Dr. Nadia's availability…") matter.
- Deployed on the Render free plan at shifacare-assistant.onrender.com.

## Capabilities and Constraints
- Next.js 15, React 19, Tailwind v4, Postgres, Claude Opus 5.5 (tool use).
- Chat with streaming status, proposal cards (Confirm / Cancel), slot chips, My appointments, doctors list; reception table with history, day grid, activity feed and Reset demo data; doctor day view.
- Emergency messages get a fixed 1122 reply. The assistant gives no diagnosis or medicine advice.
- Must stay usable at mobile width.

## Brand Commitments
- Name: **Raabta** (رابطہ, "connection"), shown as "Raabta by ShifaCare". The clinic stays ShifaCare Family Clinic.
- English UI with small Urdu touches (wordmark, greeting). Roman Urdu appears in chat when the patient uses it.

## Evidence on Hand
Demo data only: 4 demo patients, 3 doctors, 3 seed appointments. No real testimonials, stats or partner logos; do not invent any.

## Product Principles
1. Nothing changes without the patient's confirm.
2. Always say why a slot is not possible, and offer the nearest ones that are.
3. Every change is visible to reception, with who did it and when.
4. Speak the patient's language.
5. Calm and clear over clever: this is healthcare.

## Accessibility & Inclusion
WCAG AA contrast, keyboard focus, and reduced-motion support for all animation.
