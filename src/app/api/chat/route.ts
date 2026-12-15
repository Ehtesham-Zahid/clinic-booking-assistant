import { requireUser, errorResponse } from "@/lib/auth";
import { sql } from "@/lib/db";
import { getCards } from "@/lib/appointments";
import { handleChat } from "@/lib/ai/agent";
import { eventStream } from "@/lib/http/stream";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Chat history with the current state of any confirmation cards. */
export async function GET() {
  try {
    const user = await requireUser("PATIENT");
    const rows = await sql`SELECT id, role, content, meta, created_at FROM chat_messages WHERE user_id = ${user.id} ORDER BY id ASC LIMIT 200`;
    const ids = rows.map((r) => (r.meta as { proposalId?: string }).proposalId).filter((x): x is string => !!x);
    const cards = await getCards([...new Set(ids)]);
    const shown = new Set<string>();
    return Response.json({
      messages: rows.map((r) => {
        // Show each card once, on the message that first proposed it.
        const pid = (r.meta as { proposalId?: string }).proposalId;
        const card = pid && !shown.has(pid) ? (cards[pid] ?? null) : null;
        if (pid) shown.add(pid);
        return { id: r.id, role: r.role, content: r.content, meta: r.meta, card };
      }),
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  let user;
  try {
    user = await requireUser("PATIENT");
  } catch (err) {
    return errorResponse(err);
  }
  const body = await req.json().catch(() => ({}));
  const message = String(body.message ?? "").trim();
  if (!message) return Response.json({ error: "Please type a message." }, { status: 400 });
  return eventStream((emit) => handleChat(user, message, emit));
}
