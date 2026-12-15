import { requireUser, errorResponse } from "@/lib/auth";
import { sql } from "@/lib/db";
import { resetDemoData, seedUsers } from "@/lib/seed";

export async function POST() {
  try {
    await requireUser("RECEPTION");
    await seedUsers(sql);
    await resetDemoData(sql);
    return Response.json({ ok: true, message: "Demo data reset: 3 seed appointments restored, all chats and history cleared." });
  } catch (err) {
    return errorResponse(err);
  }
}
