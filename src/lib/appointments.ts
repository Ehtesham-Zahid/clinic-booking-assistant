// Reads and writes for appointments. Patient-facing functions always take the patient id from the session.
import { sql, isUniqueViolation } from "./db";
import { doctorById, type Doctor } from "./doctors";
import { checkSlot, nearestFreeSlots, type FreeSlot } from "./schedule";
import { CLINIC_TODAY, formatLongSlot, formatShortSlot, makeSlot, normalizeTime, splitSlot } from "./clinic";
import type { SessionUser } from "./auth";

export interface AppointmentView {
  id: number;
  doctorId: number;
  doctorName: string;
  speciality: string;
  patientId: number;
  patientName: string;
  slot: string;
  date: string;
  time: string;
  label: string;
  status: "BOOKED" | "CANCELLED";
  reason: string | null;
  updatedAt: string;
}

function toView(r: Record<string, unknown>): AppointmentView {
  const doctor = doctorById(r.doctor_id as number)!;
  const slot = r.slot as string;
  return {
    id: r.id as number,
    doctorId: doctor.id,
    doctorName: doctor.name,
    speciality: doctor.speciality,
    patientId: r.patient_id as number,
    patientName: r.patient_name as string,
    slot,
    ...splitSlot(slot),
    label: formatLongSlot(slot),
    status: r.status as "BOOKED" | "CANCELLED",
    reason: (r.reason as string) ?? null,
    updatedAt: new Date(r.updated_at as string).toISOString(),
  };
}

/** A patient's own appointments. upcomingOnly = BOOKED and from clinic today on. */
export async function myAppointments(patientId: number, upcomingOnly = false): Promise<AppointmentView[]> {
  const rows = await sql`
    SELECT a.*, u.name AS patient_name FROM appointments a JOIN users u ON u.id = a.patient_id
    WHERE a.patient_id = ${patientId}
      AND (${!upcomingOnly} OR (a.status = 'BOOKED' AND a.slot >= ${CLINIC_TODAY}))
    ORDER BY (a.status = 'BOOKED') DESC, a.slot ASC`;
  return rows.map(toView);
}

export async function getOwnAppointment(patientId: number, appointmentId: number): Promise<AppointmentView | null> {
  const rows = await sql`
    SELECT a.*, u.name AS patient_name FROM appointments a JOIN users u ON u.id = a.patient_id
    WHERE a.id = ${appointmentId} AND a.patient_id = ${patientId}`;
  return rows[0] ? toView(rows[0]) : null;
}

export async function allAppointments(filters: { doctorId?: number; date?: string; status?: string; q?: string }) {
  const rows = await sql`
    SELECT a.*, u.name AS patient_name,
      (SELECT json_agg(json_build_object('action', c.action, 'oldSlot', c.old_slot, 'newSlot', c.new_slot, 'byRole', c.by_role, 'byName', bu.name, 'at', c.at) ORDER BY c.at)
         FROM change_log c LEFT JOIN users bu ON bu.id = c.by_user_id WHERE c.appointment_id = a.id) AS history
    FROM appointments a JOIN users u ON u.id = a.patient_id
    WHERE (${filters.doctorId ?? null}::int IS NULL OR a.doctor_id = ${filters.doctorId ?? null}::int)
      AND (${filters.date ?? null}::text IS NULL OR a.slot LIKE ${(filters.date ?? "") + "T%"})
      AND (${filters.status ?? null}::text IS NULL OR a.status = ${filters.status ?? null}::text)
      AND (${filters.q ?? null}::text IS NULL OR u.name ILIKE ${"%" + (filters.q ?? "") + "%"})
    ORDER BY a.slot ASC`;
  return rows.map((r) => ({ ...toView(r), history: (r.history as unknown[]) ?? [] }));
}

export async function recentActivity(limit = 30) {
  const rows = await sql`
    SELECT c.*, a.doctor_id, pu.name AS patient_name, bu.name AS by_name
    FROM change_log c
    JOIN appointments a ON a.id = c.appointment_id
    JOIN users pu ON pu.id = a.patient_id
    LEFT JOIN users bu ON bu.id = c.by_user_id
    ORDER BY c.at DESC, c.id DESC LIMIT ${limit}`;
  return rows.map((r) => ({
    id: r.id as number,
    appointmentId: r.appointment_id as number,
    action: r.action as string,
    oldSlot: r.old_slot as string | null,
    newSlot: r.new_slot as string | null,
    byRole: r.by_role as string,
    byName: r.by_name as string | null,
    patientName: r.patient_name as string,
    doctorName: doctorById(r.doctor_id as number)?.name ?? "",
    at: new Date(r.at as string).toISOString(),
  }));
}

// ---------------- Pending actions (proposals) ----------------

export type PendingType = "BOOK" | "RESCHEDULE" | "CANCEL";

export interface ProposalCard {
  id: string;
  type: PendingType;
  doctorName: string;
  speciality: string;
  oldSlot?: string;
  newSlot?: string;
  oldLabel?: string;
  newLabel?: string;
  reason?: string | null;
  status: "PENDING" | "CONFIRMED" | "DISCARDED" | "FAILED";
  result?: string | null;
}

interface PendingPayload {
  doctorId: number;
  appointmentId?: number;
  oldSlot?: string;
  newSlot?: string;
  reason?: string | null;
}

function toCard(row: Record<string, unknown>): ProposalCard {
  const p = row.payload as PendingPayload;
  const doctor = doctorById(p.doctorId)!;
  return {
    id: row.id as string,
    type: row.type as PendingType,
    doctorName: doctor.name,
    speciality: doctor.speciality,
    oldSlot: p.oldSlot,
    newSlot: p.newSlot,
    oldLabel: p.oldSlot ? formatLongSlot(p.oldSlot) : undefined,
    newLabel: p.newSlot ? formatLongSlot(p.newSlot) : undefined,
    reason: p.reason ?? null,
    status: row.status as ProposalCard["status"],
    result: (row.result as string) ?? null,
  };
}

export async function getCards(ids: string[]): Promise<Record<string, ProposalCard>> {
  if (!ids.length) return {};
  const rows = await sql`SELECT * FROM pending_actions WHERE id = ANY(${ids}::uuid[])`;
  return Object.fromEntries(rows.map((r) => [r.id, toCard(r)]));
}

export async function latestPending(userId: number): Promise<ProposalCard | null> {
  const rows = await sql`SELECT * FROM pending_actions WHERE user_id = ${userId} AND status = 'PENDING' ORDER BY created_at DESC LIMIT 1`;
  return rows[0] ? toCard(rows[0]) : null;
}

/** Creates a proposal after validating it. Only one open proposal per patient: older ones are discarded. */
export async function createProposal(userId: number, type: PendingType, payload: PendingPayload): Promise<ProposalCard> {
  await sql`UPDATE pending_actions SET status = 'DISCARDED' WHERE user_id = ${userId} AND status = 'PENDING'`;
  const [row] = await sql`
    INSERT INTO pending_actions (user_id, type, payload) VALUES (${userId}, ${type}, ${sql.json(payload as never)})
    RETURNING *`;
  return toCard(row);
}

export async function discardPending(userId: number, id?: string): Promise<ProposalCard | null> {
  const rows = id
    ? await sql`UPDATE pending_actions SET status = 'DISCARDED' WHERE id = ${id} AND user_id = ${userId} AND status = 'PENDING' RETURNING *`
    : await sql`UPDATE pending_actions SET status = 'DISCARDED' WHERE user_id = ${userId} AND status = 'PENDING' RETURNING *`;
  return rows[0] ? toCard(rows[0]) : null;
}

export type ExecuteResult =
  | { ok: true; message: string; card: ProposalCard }
  | { ok: false; message: string; alternatives: FreeSlot[]; card: ProposalCard | null; doctor?: Doctor };

/**
 * Runs a confirmed proposal. Re-validates everything (time may have passed, someone else may have taken the slot)
 * and relies on the UNIQUE index as the final guard against two patients confirming the same slot at once.
 */
export async function executePending(user: SessionUser, id: string): Promise<ExecuteResult> {
  const [row] = await sql`SELECT * FROM pending_actions WHERE id = ${id} AND user_id = ${user.id}`;
  if (!row) return { ok: false, message: "I couldn't find that request.", alternatives: [], card: null };
  if (row.status !== "PENDING") {
    const card = toCard(row);
    const msg = row.status === "CONFIRMED" ? "This change was already confirmed." : "This request is no longer active. Nothing was changed.";
    return { ok: false, message: msg, alternatives: [], card };
  }
  const type = row.type as PendingType;
  const p = row.payload as PendingPayload;
  const doctor = doctorById(p.doctorId)!;

  const fail = async (message: string, alternatives: FreeSlot[] = []) => {
    const [r] = await sql`UPDATE pending_actions SET status = 'FAILED', result = ${message} WHERE id = ${id} RETURNING *`;
    return { ok: false as const, message, alternatives, card: toCard(r), doctor };
  };

  // Validate the target slot again right before writing.
  if (type === "BOOK" || type === "RESCHEDULE") {
    const { date, time } = splitSlot(p.newSlot!);
    const check = await checkSlot(doctor, date, time, { patientId: user.id, excludeAppointmentId: p.appointmentId });
    if (!check.ok) {
      const alts = await nearestFreeSlots(doctor, date, time, 4, p.appointmentId);
      return fail(check.message, alts);
    }
  }

  try {
    let message = "";
    await sql.begin(async (tx) => {
      if (type === "BOOK") {
        const [appt] = await tx`
          INSERT INTO appointments (doctor_id, patient_id, slot, status, reason)
          VALUES (${doctor.id}, ${user.id}, ${p.newSlot!}, 'BOOKED', ${p.reason ?? null}) RETURNING id`;
        await tx`INSERT INTO change_log (appointment_id, action, old_slot, new_slot, by_user_id, by_role)
                 VALUES (${appt.id}, 'CREATED', NULL, ${p.newSlot!}, ${user.id}, 'PATIENT')`;
        message = `Booked! Your appointment with ${doctor.name} is on ${formatLongSlot(p.newSlot!)}.`;
      } else if (type === "RESCHEDULE") {
        const upd = await tx`
          UPDATE appointments SET slot = ${p.newSlot!}, updated_at = now()
          WHERE id = ${p.appointmentId!} AND patient_id = ${user.id} AND status = 'BOOKED' AND slot = ${p.oldSlot!}
          RETURNING id`;
        if (!upd.length) throw new Error("STALE");
        await tx`INSERT INTO change_log (appointment_id, action, old_slot, new_slot, by_user_id, by_role)
                 VALUES (${p.appointmentId!}, 'RESCHEDULED', ${p.oldSlot!}, ${p.newSlot!}, ${user.id}, 'PATIENT')`;
        message = `Done! Your appointment with ${doctor.name} is moved from ${formatShortSlot(p.oldSlot!)} to ${formatLongSlot(p.newSlot!)}.`;
      } else {
        const upd = await tx`
          UPDATE appointments SET status = 'CANCELLED', updated_at = now()
          WHERE id = ${p.appointmentId!} AND patient_id = ${user.id} AND status = 'BOOKED' RETURNING id`;
        if (!upd.length) throw new Error("STALE");
        await tx`INSERT INTO change_log (appointment_id, action, old_slot, new_slot, by_user_id, by_role)
                 VALUES (${p.appointmentId!}, 'CANCELLED', ${p.oldSlot!}, NULL, ${user.id}, 'PATIENT')`;
        message = `Cancelled. Your appointment with ${doctor.name} on ${formatLongSlot(p.oldSlot!)} has been cancelled.`;
      }
      await tx`UPDATE pending_actions SET status = 'CONFIRMED', result = ${message} WHERE id = ${id}`;
    });
    const [r] = await sql`SELECT * FROM pending_actions WHERE id = ${id}`;
    return { ok: true, message, card: toCard(r) };
  } catch (err) {
    if (isUniqueViolation(err)) {
      const { date, time } = splitSlot(p.newSlot!);
      const alts = await nearestFreeSlots(doctor, date, time, 4, p.appointmentId);
      return fail(`Sorry, that slot (${formatLongSlot(p.newSlot!)}) was just booked by someone else. Nothing was changed.`, alts);
    }
    if (err instanceof Error && err.message === "STALE") {
      return fail("That appointment has changed since I checked, so I didn't change anything. Please check My appointments and try again.");
    }
    throw err;
  }
}

/** Helper for tools: build and validate a slot from model-provided date/time. */
export function slotFrom(date: string, time: string): string | null {
  const t = normalizeTime(time);
  return t ? makeSlot(date, t) : null;
}
