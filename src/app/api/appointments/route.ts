import { requireUser, errorResponse } from "@/lib/auth";
import { myAppointments } from "@/lib/appointments";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser("PATIENT");
    return Response.json({ appointments: await myAppointments(user.id) });
  } catch (err) {
    return errorResponse(err);
  }
}
