// The scheduling engine. Every rule about what can be booked lives here, in code, not in the AI.
import { sql } from "./db";
import { type Doctor, doctorWorkDayNames } from "./doctors";
import {
  CLINIC_TODAY,
  SLOT_MINUTES,
  addDays,
  formatLongDate,
  formatShortDate,
  isPast,
  isValidDate,
  isWeekend,
  makeSlot,
  minToTime,
  normalizeTime,
  timeToMin,
  weekday,
  weekdayName,
} from "./clinic";

export type SlotProblem =
  | "invalid_date"
  | "invalid_time"
  | "in_past"
  | "clinic_closed"
  | "doctor_not_working"
  | "outside_hours"
  | "not_on_slot_boundary"
  | "already_booked"
  | "patient_busy";

export interface SlotCheck {
  ok: boolean;
  problem?: SlotProblem;
  message: string;
}

export interface FreeSlot {
  date: string;
  time: string;
  label: string; // "Fri 18 Dec 11:30"
}

/** Every bookable start time for a doctor on a working day: start ... end-30 */
export function doctorSlotTimes(doctor: Doctor): string[] {
  const out: string[] = [];
  for (let m = timeToMin(doctor.start); m + SLOT_MINUTES <= timeToMin(doctor.end); m += SLOT_MINUTES) out.push(minToTime(m));
  return out;
}

export function doctorWorksOn(doctor: Doctor, date: string): boolean {
  return !isWeekend(date) && doctor.days.includes(weekday(date));
}

/** Rules that do not need the database. */
export function checkRules(doctor: Doctor, date: string, timeRaw: string): SlotCheck {
  if (!isValidDate(date)) return { ok: false, problem: "invalid_date", message: `"${date}" is not a valid date.` };
  const time = normalizeTime(timeRaw);
  if (!time) return { ok: false, problem: "invalid_time", message: `"${timeRaw}" is not a valid time.` };
  if (date < CLINIC_TODAY || isPast(makeSlot(date, time)))
    return { ok: false, problem: "in_past", message: `${formatLongDate(date)} at ${time} is in the past.` };
  if (isWeekend(date))
    return { ok: false, problem: "clinic_closed", message: `The clinic is closed on ${weekdayName(date)}s (${formatLongDate(date)}). We are open Monday to Friday.` };
  if (!doctor.days.includes(weekday(date)))
    return {
      ok: false,
      problem: "doctor_not_working",
      message: `${doctor.name} does not work on ${weekdayName(date)}s. ${doctor.shortName} works ${doctorWorkDayNames(doctor)}, ${doctor.start} - ${doctor.end}.`,
    };
  const m = timeToMin(time);
  if (m < timeToMin(doctor.start) || m + SLOT_MINUTES > timeToMin(doctor.end))
    return {
      ok: false,
      problem: "outside_hours",
      message: `${time} is outside ${doctor.name}'s hours (${doctor.start} - ${doctor.end}; the last appointment starts at ${minToTime(timeToMin(doctor.end) - SLOT_MINUTES)}).`,
    };
  if (m % SLOT_MINUTES !== 0)
    return { ok: false, problem: "not_on_slot_boundary", message: `Appointments are 30 minutes and start on the hour or half hour (e.g. 10:00, 10:30). ${time} is not a slot start.` };
  return { ok: true, message: "ok" };
}

/** Slots already BOOKED for a doctor on a date (optionally ignoring one appointment, e.g. the one being moved). */
export async function bookedTimes(doctorId: number, date: string, excludeAppointmentId?: number): Promise<Set<string>> {
  const rows = await sql`
    SELECT slot FROM appointments
    WHERE doctor_id = ${doctorId} AND status = 'BOOKED' AND slot LIKE ${date + "T%"}
      AND (${excludeAppointmentId ?? null}::int IS NULL OR id <> ${excludeAppointmentId ?? null}::int)`;
  return new Set(rows.map((r) => (r.slot as string).slice(11, 16)));
}

/** Full check including the database: rules + slot free + the patient isn't already booked elsewhere at that time. */
export async function checkSlot(
  doctor: Doctor,
  date: string,
  timeRaw: string,
  opts: { patientId?: number; excludeAppointmentId?: number } = {},
): Promise<SlotCheck> {
  const rules = checkRules(doctor, date, timeRaw);
  if (!rules.ok) return rules;
  const time = normalizeTime(timeRaw)!;
  const booked = await bookedTimes(doctor.id, date, opts.excludeAppointmentId);
  if (booked.has(time))
    return { ok: false, problem: "already_booked", message: `Sorry, ${doctor.name} is already booked on ${formatLongDate(date)} at ${time}.` };
  if (opts.patientId) {
    const clash = await sql`
      SELECT 1 FROM appointments
      WHERE patient_id = ${opts.patientId} AND status = 'BOOKED' AND slot = ${makeSlot(date, time)}
        AND (${opts.excludeAppointmentId ?? null}::int IS NULL OR id <> ${opts.excludeAppointmentId ?? null}::int)`;
    if (clash.length)
      return { ok: false, problem: "patient_busy", message: `You already have another appointment on ${formatLongDate(date)} at ${time}.` };
  }
  return { ok: true, message: `${time} on ${formatLongDate(date)} is free with ${doctor.name}.` };
}

/** Free slots for one doctor on one date (empty if not a working day). */
export async function freeSlotsOn(doctor: Doctor, date: string, excludeAppointmentId?: number): Promise<string[]> {
  if (!isValidDate(date) || !doctorWorksOn(doctor, date) || date < CLINIC_TODAY) return [];
  const booked = await bookedTimes(doctor.id, date, excludeAppointmentId);
  return doctorSlotTimes(doctor).filter((t) => !booked.has(t) && !isPast(makeSlot(date, t)));
}

/**
 * Nearest free slots to a requested date/time.
 * Order: same day closest to the requested time first, then following working days (closest time), then earlier days.
 */
export async function nearestFreeSlots(
  doctor: Doctor,
  date: string,
  time: string | undefined,
  limit = 4,
  excludeAppointmentId?: number,
): Promise<FreeSlot[]> {
  const target = time && normalizeTime(time) ? timeToMin(normalizeTime(time)!) : timeToMin(doctor.start);
  const start = isValidDate(date) && date >= CLINIC_TODAY ? date : CLINIC_TODAY;
  const out: FreeSlot[] = [];
  const byCloseness = (a: string, b: string) => Math.abs(timeToMin(a) - target) - Math.abs(timeToMin(b) - target) || timeToMin(a) - timeToMin(b);

  // Same day first (up to 2), then next working days (up to 2 per day) until we have enough.
  for (let i = 0; i < 21 && out.length < limit; i++) {
    const d = addDays(start, i);
    const free = (await freeSlotsOn(doctor, d, excludeAppointmentId)).sort(byCloseness);
    for (const t of free.slice(0, i === 0 ? 3 : 2)) {
      if (out.length >= limit) break;
      out.push({ date: d, time: t, label: `${formatShortDate(d)} ${t}` });
    }
  }
  return out;
}

/** Next working days of a doctor from a date (for "doctor doesn't work that day" answers). */
export function nextWorkingDays(doctor: Doctor, fromDate: string, count = 3): string[] {
  const out: string[] = [];
  const start = isValidDate(fromDate) && fromDate >= CLINIC_TODAY ? fromDate : CLINIC_TODAY;
  for (let i = 0; i < 21 && out.length < count; i++) {
    const d = addDays(start, i);
    if (doctorWorksOn(doctor, d)) out.push(d);
  }
  return out;
}

/** Day grid for the reception screen. */
export async function daySchedule(date: string) {
  const { DOCTORS } = await import("./doctors");
  const rows = await sql`
    SELECT a.id, a.doctor_id, a.slot, u.name AS patient_name
    FROM appointments a JOIN users u ON u.id = a.patient_id
    WHERE a.status = 'BOOKED' AND a.slot LIKE ${date + "T%"}`;
  return DOCTORS.map((d) => {
    const works = doctorWorksOn(d, date);
    return {
      doctorId: d.id,
      doctorName: d.name,
      speciality: d.speciality,
      works,
      slots: works
        ? doctorSlotTimes(d).map((t) => {
            const appt = rows.find((r) => r.doctor_id === d.id && (r.slot as string).slice(11, 16) === t);
            return { time: t, appointmentId: appt?.id ?? null, patientName: appt?.patient_name ?? null, past: isPast(makeSlot(date, t)) };
          })
        : [],
    };
  });
}
