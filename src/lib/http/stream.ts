import type { ChatEvent } from "../ai/tools";

/** Streams ChatEvents to the browser as newline-delimited JSON so the UI can show live progress. */
export function eventStream(run: (emit: (e: ChatEvent) => void) => Promise<void>): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (e: ChatEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      try {
        await run(emit);
      } catch (err) {
        console.error(err);
        emit({ type: "error", text: "Something went wrong on our side. Nothing was changed. Please try again." });
      }
      emit({ type: "done" });
      controller.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
