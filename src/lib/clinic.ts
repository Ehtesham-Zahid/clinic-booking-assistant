// Single source of truth for the clinic's "today" and calendar helpers.
// All dates are clinic-local (Asia/Karachi) and handled as plain strings:
//   date  = "YYYY-MM-DD"
//   time  = "HH:MM"
//   slot  = "YYYY-MM-DDTHH:MM"   (what we store in the DB)

export const CLINIC_NAME = "ShifaCare Family Clinic";
export const CLINIC_TZ = "Asia/Karachi";
export const CLINIC_TODAY = process.env.CLINIC_TODAY || "2026-12-15";
export const CLINIC_NOW = process.env.CLINIC_NOW || "09:00";
export const SLOT_MINUTES = 30;

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function parseDate(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toDateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  return toDateStr(parseDate(date)) === date;
}

export function addDays(date: string, n: number): string {
  const d = parseDate(date);
  d.setUTCDate(d.getUTCDate() + n);
  return toDateStr(d);
}

/** 0 = Sunday ... 6 = Saturday */
export function weekday(date: string): number {
  return parseDate(date).getUTCDay();
}

export function weekdayName(date: string): string {
  return WEEKDAYS[weekday(date)];
}

export function isWeekend(date: string): boolean {
  const w = weekday(date);
  return w === 0 || w === 6;
}

export function timeToMin(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function minToTime(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

export function normalizeTime(time: string): string | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return minToTime(h * 60 + min);
}

export const makeSlot = (date: string, time: string) => `${date}T${time}`;
export const splitSlot = (slot: string) => ({ date: slot.slice(0, 10), time: slot.slice(11, 16) });

/** "Friday 18 December 2026" */
export function formatLongDate(date: string): string {
  const d = parseDate(date);
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** "Fri 18 Dec" */
export function formatShortDate(date: string): string {
  const d = parseDate(date);
  return `${WEEKDAYS[d.getUTCDay()].slice(0, 3)} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`;
}

/** "Friday 18 December 2026 at 11:00" */
export const formatLongSlot = (slot: string) => {
  const { date, time } = splitSlot(slot);
  return `${formatLongDate(date)} at ${time}`;
};

/** "Fri 18 Dec 11:00" */
export const formatShortSlot = (slot: string) => {
  const { date, time } = splitSlot(slot);
  return `${formatShortDate(date)} ${time}`;
};

/** "Tue 15 Dec 2026" */
export function clinicDateLabel(): string {
  return `${formatShortDate(CLINIC_TODAY)} ${parseDate(CLINIC_TODAY).getUTCFullYear()}`;
}

export function clinicNowSlot(): string {
  return makeSlot(CLINIC_TODAY, CLINIC_NOW);
}

/** Slot is strictly before the clinic's "now". */
export function isPast(slot: string): boolean {
  return slot < clinicNowSlot();
}

/**
 * A calendar table we give the AI so it never has to compute weekdays itself.
 * Each row has the plain-language and Roman Urdu labels that point to it.
 */
export function calendarTable(days = 21): string {
  const rows: string[] = [];
  const todayW = weekday(CLINIC_TODAY);
  for (let i = 0; i < days; i++) {
    const date = addDays(CLINIC_TODAY, i);
    const w = weekday(date);
    const labels: string[] = [];
    if (i === 0) labels.push("today / aaj");
    if (i === 1) labels.push("tomorrow / kal");
    if (i === 2) labels.push("day after tomorrow / parson");
    // "this <weekday>" = later in the current Mon-Sun week; "next <weekday>" = in the following week.
    const daysToMonday = (8 - todayW) % 7 || 7;
    if (i >= 1 && i < daysToMonday) labels.push(`this ${WEEKDAYS[w]} / ${WEEKDAYS[w]}`);
    if (i >= daysToMonday && i < daysToMonday + 7) labels.push(`next ${WEEKDAYS[w]} / agle ${WEEKDAYS[w]}`);
    const closed = isWeekend(date) ? " (CLINIC CLOSED)" : "";
    rows.push(`${date} | ${formatLongDate(date)}${closed}${labels.length ? " | " + labels.join(", ") : ""}`);
  }
  return rows.join("\n");
}
