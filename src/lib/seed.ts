import bcrypt from "bcryptjs";
import type { Sql } from "postgres";
import { DOCTORS } from "./doctors";

export const DEMO_PASSWORD = "Demo123!";

export const DEMO_USERS: { email: string; name: string; role: "PATIENT" | "RECEPTION" | "DOCTOR"; doctorId?: number }[] = [
  { email: "reception@shifacare.example", name: "Reception Desk", role: "RECEPTION" },
  { email: "bilal@shifacare.example", name: "Bilal Hassan", role: "PATIENT" },
  { email: "usama@shifacare.example", name: "Usama Tariq", role: "PATIENT" },
  { email: "rabia@shifacare.example", name: "Rabia Anwar", role: "PATIENT" },
  { email: "hira@shifacare.example", name: "Hira Siddiqui", role: "PATIENT" },
  ...DOCTORS.map((d) => ({ email: d.email, name: d.name, role: "DOCTOR" as const, doctorId: d.id })),
];

export const SEED_APPOINTMENTS = [
  { patientEmail: "bilal@shifacare.example", doctorId: 1, slot: "2026-12-17T11:00", reason: null },
  { patientEmail: "usama@shifacare.example", doctorId: 2, slot: "2026-12-16T16:00", reason: null },
  { patientEmail: "rabia@shifacare.example", doctorId: 3, slot: "2026-12-17T11:00", reason: "For her child" },
];

/** Doctors + demo accounts. Resets every demo password to exactly Demo123!. */
export async function seedUsers(sql: Sql) {
  for (const d of DOCTORS) {
    await sql`
      INSERT INTO doctors (id, key, name, speciality, work_days, start_time, end_time)
      VALUES (${d.id}, ${d.key}, ${d.name}, ${d.speciality}, ${d.days}, ${d.start}, ${d.end})
      ON CONFLICT (id) DO UPDATE SET key = EXCLUDED.key, name = EXCLUDED.name, speciality = EXCLUDED.speciality,
        work_days = EXCLUDED.work_days, start_time = EXCLUDED.start_time, end_time = EXCLUDED.end_time`;
  }
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  for (const u of DEMO_USERS) {
    await sql`
      INSERT INTO users (email, password_hash, name, role, doctor_id)
      VALUES (${u.email}, ${hash}, ${u.name}, ${u.role}, ${u.doctorId ?? null})
      ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name,
        role = EXCLUDED.role, doctor_id = EXCLUDED.doctor_id`;
  }
}

/** Wipes appointments, history, chats and pending actions, then restores exactly the seed bookings. */
export async function resetDemoData(sql: Sql) {
  await sql.begin(async (tx) => {
    await tx`DELETE FROM pending_actions`;
    await tx`DELETE FROM chat_messages`;
    await tx`DELETE FROM change_log`;
    await tx`DELETE FROM appointments`;
    await tx`SELECT setval(pg_get_serial_sequence('appointments', 'id'), 1, false)`;
    for (const a of SEED_APPOINTMENTS) {
      const [p] = await tx`SELECT id FROM users WHERE email = ${a.patientEmail}`;
      if (!p) throw new Error(`Seed user missing: ${a.patientEmail}`);
      const [appt] = await tx`
        INSERT INTO appointments (doctor_id, patient_id, slot, status, reason)
        VALUES (${a.doctorId}, ${p.id}, ${a.slot}, 'BOOKED', ${a.reason})
        RETURNING id`;
      await tx`
        INSERT INTO change_log (appointment_id, action, old_slot, new_slot, by_user_id, by_role)
        VALUES (${appt.id}, 'CREATED', NULL, ${a.slot}, NULL, 'SEED')`;
    }
  });
}
