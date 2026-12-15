import { requireUser, errorResponse } from "@/lib/auth";
import { confirmProposal, discardProposal } from "@/lib/ai/agent";
import { eventStream } from "@/lib/http/stream";

export const dynamic = "force-dynamic";

/** The Confirm / Cancel buttons on a proposal card. This is the only path that changes appointments. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser("PATIENT");
  } catch (err) {
    return errorResponse(err);
  }
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "Invalid request id." }, { status: 400 });
  const body = await req.json().catch(() => ({}));
  const action = body.action === "confirm" ? "confirm" : "discard";
  return eventStream((emit) => (action === "confirm" ? confirmProposal(user, id, emit) : discardProposal(user, id, emit)));
}
