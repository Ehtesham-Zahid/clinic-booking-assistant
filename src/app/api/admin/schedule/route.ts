import { requireUser, errorResponse } from "@/lib/auth";
import { daySchedule } from "@/lib/schedule";
import { CLINIC_TODAY, isValidDate } from "@/lib/clinic";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireUser("RECEPTION");
    const d = new URL(req.url).searchParams.get("date") || CLINIC_TODAY;
    const date = isValidDate(d) ? d : CLINIC_TODAY;
    return Response.json({ date, doctors: await daySchedule(date) });
  } catch (err) {
    return errorResponse(err);
  }
}
