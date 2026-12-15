"use client";
// Browser-side helpers and shared types.

export interface FreeSlot {
  date: string;
  time: string;
  label: string;
}

export interface ProposalCard {
  id: string;
  type: "BOOK" | "RESCHEDULE" | "CANCEL";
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

export type ChatEvent =
  | { type: "status"; text: string }
  | { type: "slots"; doctorKey: string; doctorName: string; options: FreeSlot[] }
  | { type: "proposal"; card: ProposalCard }
  | { type: "message"; text: string; meta?: Record<string, unknown> }
  | { type: "changed" }
  | { type: "error"; text: string }
  | { type: "done" };

export interface Appointment {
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
  history?: { action: string; oldSlot: string | null; newSlot: string | null; byRole: string; byName: string | null; at: string }[];
}

/** POSTs and reads the newline-delimited JSON event stream. */
export async function streamEvents(url: string, body: unknown, onEvent: (e: ChatEvent) => void): Promise<void> {
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    onEvent({ type: "error", text: "Network error: couldn't reach the server. Nothing was changed." });
    onEvent({ type: "done" });
    return;
  }
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) window.location.href = "/login";
    onEvent({ type: "error", text: data.error || `Request failed (${res.status}). Nothing was changed.` });
    onEvent({ type: "done" });
    return;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (line) {
        try {
          onEvent(JSON.parse(line));
        } catch {
          /* ignore partial line */
        }
      }
    }
  }
}

const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function shortDate(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${WD[dt.getUTCDay()]} ${d} ${MO[m - 1]}`;
}

export function shortSlot(slot: string | null | undefined) {
  if (!slot) return "";
  return `${shortDate(slot.slice(0, 10))} ${slot.slice(11, 16)}`;
}

export async function logout() {
  await fetch("/api/auth/logout", { method: "POST" });
  window.location.href = "/login";
}
