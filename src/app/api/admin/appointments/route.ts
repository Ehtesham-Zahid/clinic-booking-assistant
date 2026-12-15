import { requireUser, errorResponse } from "@/lib/auth";
import { allAppointments } from "@/lib/appointments";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireUser("RECEPTION");
    const u = new URL(req.url);
    const doctorId = Number(u.searchParams.get("doctor")) || undefined;
    const date = u.searchParams.get("date") || undefined;
    const status = u.searchParams.get("status") || undefined;
    const q = u.searchParams.get("q") || undefined;
    return Response.json({ appointments: await allAppointments({ doctorId, date, status, q }) });
  } catch (err) {
    return errorResponse(err);
  }
}
