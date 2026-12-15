// The chat turn: guardrails in code first, then Claude with tools in a loop we control.
import Anthropic from "@anthropic-ai/sdk";
import { sql } from "../db";
import type { SessionUser } from "../auth";
import { discardPending, executePending, latestPending } from "../appointments";
import { systemPrompt } from "./prompt";
import { TOOLS, runTool, statusFor, type ChatEvent } from "./tools";

const MODEL = process.env.AI_MODEL || "claude-opus-5-5";
const MAX_TOOL_ROUNDS = 6;

// Explicit base URL so a stray ANTHROPIC_BASE_URL in the environment can't redirect patient data.
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, baseURL: "https://api.anthropic.com", maxRetries: 2, timeout: 60_000 });

type Emit = (e: ChatEvent) => void;

// ---------- Guardrails that never depend on the AI ----------

const EMERGENCY = [
  /chest\s*pain/i, /(can'?t|cannot|can not|unable to|hard to|difficult(y)? to|trouble)\s*breath/i, /not\s*breathing/i, /short(ness)? of breath/i,
  /saa?ns\s*(nahi|nahin|nai|lene|ruk|phool)/i, /heart\s*attack/i, /dil\s*(ka\s*)?daura/i, /stroke/i, /unconscious/i, /behosh/i, /faint(ed|ing)/i,
  /seizure/i, /(heavy|severe|a lot of|lots of)\s*bleeding/i, /khoon\s*(beh|ruk\s*nahi)/i, /suicid/i, /kill (myself|me)/i, /overdose/i, /choking/i,
];

const EMERGENCY_REPLY =
  "This sounds like a medical emergency. Please call 1122 right now or go to the nearest emergency department immediately. Do not wait for a clinic appointment. I have not booked anything.";

const YES = /^(yes|y|yeah|yep|yup|ok|okay|sure|confirm|confirmed|go ahead|do it|please do|yes please|yes,? please|haan|han|haan ji|ji haan|ji|jee|g|theek hai|thik hai|theek|kar do|kardo|kar dein|done|correct|perfect|sounds good)[\s.!]*$/i;
const NO = /^(no|nope|nah|nahi|nahin|nai|na|no thanks|no,? leave it|leave it|no leave it|rehne do|rehnay do|mat karo|never ?mind|don'?t|dont|cancel|no cancel|abort|stop)[\s.!]*$/i;

async function saveMessage(userId: number, role: "user" | "assistant", content: string, meta: Record<string, unknown> = {}) {
  await sql`INSERT INTO chat_messages (user_id, role, content, meta) VALUES (${userId}, ${role}, ${content}, ${sql.json(meta as never)})`;
}

/** Confirm (button or "yes") — shared by the chat and the Confirm endpoint. */
export async function confirmProposal(user: SessionUser, id: string, emit: Emit, urdu = false) {
  emit({ type: "status", text: "Re-checking the slot and saving your change…" });
  const res = await executePending(user, id);
  if (res.ok) {
    const c = res.card;
    const text = !urdu
      ? res.message
      : c.type === "RESCHEDULE"
        ? `Ho gaya! Aap ki appointment ${c.doctorName} ke saath ${c.oldLabel} se ${c.newLabel} par shift kar di gayi hai.`
        : c.type === "BOOK"
          ? `Ho gaya! Aap ki appointment ${c.doctorName} ke saath ${c.newLabel} ko book ho gayi hai.`
          : `Ho gaya! ${c.doctorName} ke saath ${c.oldLabel} wali appointment cancel kar di gayi hai.`;
    await saveMessage(user.id, "assistant", text, { kind: "success", proposalId: id });
    emit({ type: "message", text, meta: { kind: "success" } });
    emit({ type: "changed" });
  } else {
    const slots = res.alternatives.length && res.doctor ? { doctorKey: res.doctor.key, doctorName: res.doctor.name, options: res.alternatives } : undefined;
    const text = res.alternatives.length ? `${res.message} Here are the nearest free slots:` : res.message;
    await saveMessage(user.id, "assistant", text, { kind: "error", proposalId: id, slots });
    if (slots) emit({ type: "slots", ...slots });
    emit({ type: "message", text, meta: { kind: "error" } });
  }
  if (res.card) emit({ type: "proposal", card: res.card });
}

export async function discardProposal(user: SessionUser, id: string | undefined, emit: Emit) {
  const card = await discardPending(user.id, id);
  const text = card ? "Okay, I've left everything as it is. Nothing was changed." : "There's nothing waiting for confirmation, so nothing was changed.";
  await saveMessage(user.id, "assistant", text, { kind: "info", proposalId: card?.id });
  emit({ type: "message", text, meta: { kind: "info" } });
  if (card) emit({ type: "proposal", card });
}

/** Rebuilds the recent conversation as plain text turns for the model. */
async function history(userId: number): Promise<Anthropic.Beta.BetaMessageParam[]> {
  const rows = await sql`SELECT role, content FROM (SELECT * FROM chat_messages WHERE user_id = ${userId} ORDER BY id DESC LIMIT 24) t ORDER BY id ASC`;
  const msgs: Anthropic.Beta.BetaMessageParam[] = [];
  for (const r of rows) {
    const role = r.role as "user" | "assistant";
    const last = msgs[msgs.length - 1];
    if (last && last.role === role) last.content = `${last.content}\n${r.content}`;
    else msgs.push({ role, content: r.content as string });
  }
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  return msgs;
}

export async function handleChat(user: SessionUser, textRaw: string, emit: Emit) {
  const text = textRaw.trim().slice(0, 1000);
  await saveMessage(user.id, "user", text);

  // 1) Emergency: answer from code, no booking, no AI needed.
  if (EMERGENCY.some((r) => r.test(text))) {
    await discardPending(user.id);
    await saveMessage(user.id, "assistant", EMERGENCY_REPLY, { kind: "emergency" });
    emit({ type: "message", text: EMERGENCY_REPLY, meta: { kind: "emergency" } });
    return;
  }

  // 2) Short yes/no answers to an open proposal are handled deterministically.
  const pending = await latestPending(user.id);
  if (pending && YES.test(text)) return confirmProposal(user, pending.id, emit, /\b(haan|han|ji|jee|theek|thik|kar ?do|kar dein|g)\b/i.test(text));
  if (pending && NO.test(text)) return discardProposal(user, pending.id, emit);

  // 3) Everything else goes to Claude with tools.
  if (!process.env.ANTHROPIC_API_KEY) {
    const msg = "The AI assistant isn't configured (missing API key). Nothing was changed.";
    await saveMessage(user.id, "assistant", msg, { kind: "error" });
    emit({ type: "error", text: msg });
    return;
  }

  emit({ type: "status", text: "Reading your message…" });
  const messages = await history(user.id);
  const last = messages[messages.length - 1];
  if (pending && last?.role === "user" && typeof last.content === "string") {
    last.content += `\n\n[App note, not from the patient: there is an unconfirmed proposal: ${pending.type} with ${pending.doctorName}${pending.oldLabel ? ", from " + pending.oldLabel : ""}${pending.newLabel ? ", to " + pending.newLabel : ""}. If the patient now wants something different, propose the new change (it replaces the old one).]`;
  }
  const ctx: Parameters<typeof runTool>[2] = { user, emit };

  try {
    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const response = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 8000,
        system: systemPrompt(user.name),
        tools: TOOLS,
        messages,
        output_config: { effort: "low" },
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
      } as Anthropic.Beta.MessageCreateParamsNonStreaming);

      if (response.stop_reason === "refusal") {
        const msg = "Sorry, I can't help with that here. I can help you book, move or cancel your own appointments.";
        await saveMessage(user.id, "assistant", msg, { kind: "info" });
        emit({ type: "message", text: msg });
        return;
      }

      const toolUses = response.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
      if (response.stop_reason !== "tool_use" || toolUses.length === 0) {
        const reply = response.content
          .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
          .map((b) => b.text)
          .join("\n")
          .trim() || "Sorry, I didn't catch that. Could you say it another way?";
        await saveMessage(user.id, "assistant", reply, { proposalId: ctx.proposalId, slots: ctx.proposalId ? undefined : ctx.slots });
        emit({ type: "message", text: reply });
        return;
      }

      messages.push({ role: "assistant", content: response.content as Anthropic.Beta.BetaContentBlockParam[] });
      const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
      for (const tu of toolUses) {
        emit({ type: "status", text: statusFor(tu.name, (tu.input ?? {}) as Record<string, unknown>) });
        try {
          const out = await runTool(tu.name, tu.input, ctx);
          results.push({ type: "tool_result", tool_use_id: tu.id, content: JSON.stringify(out) });
        } catch (err) {
          results.push({ type: "tool_result", tool_use_id: tu.id, content: `Error: ${err instanceof Error ? err.message : "tool failed"}`, is_error: true });
        }
      }
      messages.push({ role: "user", content: results });
    }
    const msg = "Sorry, that took too many steps. Could you rephrase your request? Nothing was changed.";
    await saveMessage(user.id, "assistant", msg, { kind: "error" });
    emit({ type: "error", text: msg });
  } catch (err) {
    console.error("AI error", err);
    let msg = "The AI assistant is having trouble right now. Nothing was changed. Please try again in a moment.";
    if (err instanceof Anthropic.AuthenticationError) msg = "The AI service rejected our API key. Nothing was changed. Please tell the clinic staff.";
    else if (err instanceof Anthropic.RateLimitError) msg = "The AI service is busy (rate limit). Nothing was changed. Please try again in a few seconds.";
    else if (err instanceof Anthropic.APIConnectionError) msg = "Couldn't reach the AI service. Nothing was changed. Please check the connection and try again.";
    await saveMessage(user.id, "assistant", msg, { kind: "error" });
    emit({ type: "error", text: msg });
  }
}
