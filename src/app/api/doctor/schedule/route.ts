import { requireUser, errorResponse } from "@/lib/auth";
import { allAppointments } from "@/lib/appointments";
import { doctorById } from "@/lib/doctors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser("DOCTOR");
    const doctor = doctorById(user.doctorId ?? 0);
    if (!doctor) return Response.json({ error: "No doctor profile." }, { status: 404 });
    const appointments = await allAppointments({ doctorId: doctor.id, status: "BOOKED" });
    return Response.json({ doctor, appointments });
  } catch (err) {
    return errorResponse(err);
  }
}
