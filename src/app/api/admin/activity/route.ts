import { requireUser, errorResponse } from "@/lib/auth";
import { recentActivity } from "@/lib/appointments";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireUser("RECEPTION");
    return Response.json({ activity: await recentActivity(40) });
  } catch (err) {
    return errorResponse(err);
  }
}
