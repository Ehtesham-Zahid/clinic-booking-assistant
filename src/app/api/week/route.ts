// The patient's week wall: per day, which doctors work, how many slots are still free,
// and the patient's own appointments. Other patients are only ever counted, never named.
import { requireUser, errorResponse } from "@/lib/auth";
import { sql } from "@/lib/db";
import { DOCTORS } from "@/lib/doctors";
import { doctorSlotTimes, doctorWorksOn } from "@/lib/schedule";
import { CLINIC_TODAY, addDays, isPast, isValidDate, isWeekend, makeSlot, weekday } from "@/lib/clinic";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await requireUser("PATIENT");
    const s = new URL(req.url).searchParams.get("start") || CLINIC_TODAY;
    const base = isValidDate(s) ? s : CLINIC_TODAY;
    const monday = addDays(base, -((weekday(base) + 6) % 7));
    const sunday = addDays(monday, 6);

    const rows = await sql`
      SELECT id, doctor_id, patient_id, slot FROM appointments
      WHERE status = 'BOOKED' AND slot >= ${monday + "T00:00"} AND slot <= ${sunday + "T23:59"}`;

    const days = Array.from({ length: 7 }, (_, i) => {
      const date = addDays(monday, i);
      const dayRows = rows.filter((r) => (r.slot as string).startsWith(date));
      return {
        date,
        closed: isWeekend(date),
        past: date < CLINIC_TODAY,
        today: date === CLINIC_TODAY,
        doctors: DOCTORS.filter((d) => doctorWorksOn(d, date)).map((d) => {
          const taken = new Set(dayRows.filter((r) => r.doctor_id === d.id).map((r) => (r.slot as string).slice(11, 16)));
          const times = doctorSlotTimes(d);
          return {
            key: d.key,
            name: d.name,
            shortName: d.shortName,
            speciality: d.speciality,
            start: d.start,
            end: d.end,
            free: times.filter((t) => !taken.has(t) && !isPast(makeSlot(date, t))).length,
            total: times.length,
          };
        }),
        mine: dayRows
          .filter((r) => r.patient_id === user.id)
          .map((r) => {
            const d = DOCTORS.find((x) => x.id === r.doctor_id)!;
            return { id: r.id as number, slot: r.slot as string, time: (r.slot as string).slice(11, 16), doctorName: d.name, shortName: d.shortName };
          })
          .sort((a, b) => a.time.localeCompare(b.time)),
      };
    });

    return Response.json({ start: monday, today: CLINIC_TODAY, days });
  } catch (err) {
    return errorResponse(err);
  }
}
