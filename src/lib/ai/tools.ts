// Tools the AI can call. Each one runs in our backend, scoped to the logged-in patient from the session.
import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { SessionUser } from "../auth";
import { DOCTORS, doctorByKey, doctorHoursLabel, type Doctor } from "../doctors";
import { checkSlot, freeSlotsOn, nearestFreeSlots, nextWorkingDays, type FreeSlot } from "../schedule";
import { createProposal, getOwnAppointment, myAppointments, slotFrom, type ProposalCard } from "../appointments";
import { formatLongDate, formatLongSlot, formatShortDate, isValidDate, normalizeTime, parseDate, splitSlot } from "../clinic";

export type ChatEvent =
  | { type: "status"; text: string }
  | { type: "slots"; doctorKey: string; doctorName: string; options: FreeSlot[] }
  | { type: "proposal"; card: ProposalCard }
  | { type: "message"; text: string; meta?: Record<string, unknown> }
  | { type: "changed" }
  | { type: "error"; text: string }
  | { type: "done" };

const doctorKeys = DOCTORS.map((d) => d.key);

export const TOOLS: Anthropic.Beta.BetaTool[] = [
  {
    name: "get_my_appointments",
    description: "List the logged-in patient's upcoming BOOKED appointments (id, doctor, date, time). Use before rescheduling or cancelling.",
    input_schema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "list_doctors",
    description: "List the clinic's doctors with speciality, working days and hours.",
    input_schema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "check_availability",
    description:
      "Check a doctor's availability. With a time: says whether that exact slot is free, and if not, why, plus the nearest free alternatives. Without a time: lists all free slots that day. When checking a new time for an existing appointment, pass its appointment_id so its own current slot is not counted as taken.",
    input_schema: {
      type: "object",
      properties: {
        doctor: { type: "string", enum: doctorKeys, description: "Doctor key" },
        date: { type: "string", description: "YYYY-MM-DD from the calendar table" },
        time: { type: "string", description: "Optional HH:MM 24-hour" },
        appointment_id: { type: "integer", description: "Optional: the appointment being moved" },
      },
      required: ["doctor", "date"],
      additionalProperties: false,
    },
  },
  {
    name: "propose_booking",
    description: "Propose a NEW appointment for the patient. Validates the slot; on success the patient sees a confirmation card. Nothing is saved until they press Confirm.",
    input_schema: {
      type: "object",
      properties: {
        doctor: { type: "string", enum: doctorKeys },
        date: { type: "string", description: "YYYY-MM-DD" },
        time: { type: "string", description: "HH:MM 24-hour" },
        reason: { type: "string", description: "Optional short reason in the patient's words, e.g. 'for my child', 'tooth pain'" },
      },
      required: ["doctor", "date", "time"],
      additionalProperties: false,
    },
  },
  {
    name: "propose_reschedule",
    description: "Propose moving one of the patient's existing appointments to a new date/time with the same doctor. Validates; nothing is saved until the patient presses Confirm.",
    input_schema: {
      type: "object",
      properties: {
        appointment_id: { type: "integer" },
        new_date: { type: "string", description: "YYYY-MM-DD" },
        new_time: { type: "string", description: "HH:MM 24-hour" },
      },
      required: ["appointment_id", "new_date", "new_time"],
      additionalProperties: false,
    },
  },
  {
    name: "propose_cancel",
    description: "Propose cancelling one of the patient's appointments. Nothing is cancelled until the patient presses Confirm.",
    input_schema: {
      type: "object",
      properties: { appointment_id: { type: "integer" } },
      required: ["appointment_id"],
      additionalProperties: false,
    },
  },
];

const zCheck = z.object({ doctor: z.string(), date: z.string(), time: z.string().optional(), appointment_id: z.number().int().optional() });
const zBook = z.object({ doctor: z.string(), date: z.string(), time: z.string(), reason: z.string().optional() });
const zResched = z.object({ appointment_id: z.number().int(), new_date: z.string(), new_time: z.string() });
const zCancel = z.object({ appointment_id: z.number().int() });

function dayPhrase(date: string) {
  if (!isValidDate(date)) return date;
  return formatLongDate(date).split(" ").slice(0, 3).join(" "); // "Friday 18 December"
}

/** Human status line shown in the chat while a tool runs. */
export function statusFor(name: string, input: Record<string, unknown>): string {
  const doctor = typeof input.doctor === "string" ? doctorByKey(input.doctor) : undefined;
  switch (name) {
    case "get_my_appointments":
      return "Looking up your appointments…";
    case "list_doctors":
      return "Checking our doctors and their hours…";
    case "check_availability":
      return `Checking ${doctor?.shortName ?? "the doctor"}'s availability on ${dayPhrase(String(input.date))}${input.time ? ` at ${input.time}` : ""}…`;
    case "propose_booking":
      return `Double-checking ${doctor?.shortName ?? "the doctor"}'s slot on ${dayPhrase(String(input.date))} at ${input.time}…`;
    case "propose_reschedule":
      return `Checking the new slot on ${dayPhrase(String(input.new_date))} at ${input.new_time}…`;
    case "propose_cancel":
      return "Preparing your cancellation…";
    default:
      return "Working on it…";
  }
}

interface ToolCtx {
  user: SessionUser;
  emit: (e: ChatEvent) => void;
  /** Set when a proposal card was created during this turn. */
  proposalId?: string;
  slots?: { doctorKey: string; doctorName: string; options: FreeSlot[] };
}

async function alternativesFor(ctx: ToolCtx, doctor: Doctor, date: string, time: string | undefined, excludeId?: number) {
  ctx.emit({ type: "status", text: `Finding the nearest free slots with ${doctor.shortName}…` });
  const options = await nearestFreeSlots(doctor, date, time, 4, excludeId);
  if (options.length) {
    ctx.slots = { doctorKey: doctor.key, doctorName: doctor.name, options };
    ctx.emit({ type: "slots", ...ctx.slots });
  }
  return options.map((o) => `${formatLongDate(o.date)} at ${o.time}`);
}

function doctorOrError(key: string) {
  const d = doctorByKey(key);
  if (!d) throw new Error(`Unknown doctor "${key}". Valid keys: ${doctorKeys.join(", ")}`);
  return d;
}

export async function runTool(name: string, rawInput: unknown, ctx: ToolCtx): Promise<unknown> {
  const { user } = ctx;
  switch (name) {
    case "get_my_appointments": {
      const appts = await myAppointments(user.id, true);
      return {
        appointments: appts.map((a) => ({ appointment_id: a.id, doctor: a.doctorName, doctor_key: DOCTORS.find((d) => d.id === a.doctorId)?.key, speciality: a.speciality, date: a.date, time: a.time, when: a.label, note: a.reason })),
        count: appts.length,
      };
    }
    case "list_doctors":
      return DOCTORS.map((d) => ({ key: d.key, name: d.name, speciality: d.speciality, hours: doctorHoursLabel(d) }));

    case "check_availability": {
      const input = zCheck.parse(rawInput);
      const doctor = doctorOrError(input.doctor);
      if (input.appointment_id && !(await getOwnAppointment(user.id, input.appointment_id))) return { error: "That appointment does not belong to you." };
      if (input.time) {
        const check = await checkSlot(doctor, input.date, input.time, { patientId: user.id, excludeAppointmentId: input.appointment_id });
        if (check.ok) return { available: true, message: check.message };
        const alternatives = await alternativesFor(ctx, doctor, input.date, input.time, input.appointment_id);
        return { available: false, problem: check.problem, reason: check.message, nearest_free_slots: alternatives };
      }
      // Whole day
      const probe = await checkSlot(doctor, input.date, doctor.start);
      if (probe.problem && ["invalid_date", "clinic_closed", "doctor_not_working"].includes(probe.problem)) {
        const alternatives = await alternativesFor(ctx, doctor, input.date, undefined);
        return { available: false, problem: probe.problem, reason: probe.message, next_working_days: nextWorkingDays(doctor, input.date).map(formatLongDate), nearest_free_slots: alternatives };
      }
      const free = await freeSlotsOn(doctor, input.date, input.appointment_id);
      if (free.length) {
        ctx.slots = { doctorKey: doctor.key, doctorName: doctor.name, options: free.map((t) => ({ date: input.date, time: t, label: `${formatShortDate(input.date)} ${t}` })) };
        ctx.emit({ type: "slots", ...ctx.slots });
        return { date: formatLongDate(input.date), free_times: free };
      }
      const alternatives = await alternativesFor(ctx, doctor, input.date, undefined, input.appointment_id);
      return { date: formatLongDate(input.date), free_times: [], reason: "Fully booked that day.", nearest_free_slots: alternatives };
    }

    case "propose_booking": {
      const input = zBook.parse(rawInput);
      const doctor = doctorOrError(input.doctor);
      const check = await checkSlot(doctor, input.date, input.time, { patientId: user.id });
      if (!check.ok) {
        const alternatives = await alternativesFor(ctx, doctor, input.date, input.time);
        return { proposed: false, problem: check.problem, reason: check.message, nearest_free_slots: alternatives };
      }
      const slot = slotFrom(input.date, input.time)!;
      const card = await createProposal(user.id, "BOOK", { doctorId: doctor.id, newSlot: slot, reason: input.reason ?? null });
      ctx.proposalId = card.id;
      ctx.emit({ type: "proposal", card });
      return { proposed: true, summary: `New appointment with ${doctor.name} on ${formatLongSlot(slot)}. Waiting for the patient to press Confirm.` };
    }

    case "propose_reschedule": {
      const input = zResched.parse(rawInput);
      const appt = await getOwnAppointment(user.id, input.appointment_id);
      if (!appt || appt.status !== "BOOKED") return { proposed: false, reason: "No active appointment with that id belongs to this patient." };
      const doctor = DOCTORS.find((d) => d.id === appt.doctorId)!;
      const newTime = normalizeTime(input.new_time);
      if (newTime && appt.slot === `${input.new_date}T${newTime}`) return { proposed: false, reason: "That is the appointment's current time; nothing to change." };
      const check = await checkSlot(doctor, input.new_date, input.new_time, { patientId: user.id, excludeAppointmentId: appt.id });
      if (!check.ok) {
        const alternatives = await alternativesFor(ctx, doctor, input.new_date, input.new_time, appt.id);
        return { proposed: false, problem: check.problem, reason: check.message, nearest_free_slots: alternatives };
      }
      const newSlot = slotFrom(input.new_date, input.new_time)!;
      const card = await createProposal(user.id, "RESCHEDULE", { doctorId: doctor.id, appointmentId: appt.id, oldSlot: appt.slot, newSlot });
      ctx.proposalId = card.id;
      ctx.emit({ type: "proposal", card });
      return { proposed: true, summary: `Move ${doctor.name} appointment from ${formatLongSlot(appt.slot)} to ${formatLongSlot(newSlot)}. Waiting for Confirm.` };
    }

    case "propose_cancel": {
      const input = zCancel.parse(rawInput);
      const appt = await getOwnAppointment(user.id, input.appointment_id);
      if (!appt || appt.status !== "BOOKED") return { proposed: false, reason: "No active appointment with that id belongs to this patient." };
      const card = await createProposal(user.id, "CANCEL", { doctorId: appt.doctorId, appointmentId: appt.id, oldSlot: appt.slot });
      ctx.proposalId = card.id;
      ctx.emit({ type: "proposal", card });
      return { proposed: true, summary: `Cancel ${appt.doctorName} on ${formatLongSlot(appt.slot)}. Waiting for Confirm.` };
    }
    default:
      return { error: `Unknown tool ${name}` };
  }
}

export { splitSlot };
