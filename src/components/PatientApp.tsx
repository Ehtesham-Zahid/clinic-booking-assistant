"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Header from "./Header";
import { streamEvents, shortSlot, type Appointment, type ChatEvent, type FreeSlot, type ProposalCard } from "@/lib/client";

interface ChatItem {
  key: string;
  role: "user" | "assistant";
  content: string;
  kind?: string; // success | error | info | emergency
  card?: ProposalCard | null;
  slots?: { doctorName: string; options: FreeSlot[] } | null;
}

interface Doctor {
  name: string;
  speciality: string;
  hours: string;
}

const SUGGESTIONS = [
  "Show my appointments",
  "I'm busy the day after tomorrow, move my appointment to Friday, same time",
  "Book me with the dentist on Wednesday at 4",
  "parson busy hoon, Friday kar do",
];

let keySeq = 0;
const nextKey = () => `k${++keySeq}`;

export default function PatientApp({ userName, clinicDate, doctors }: { userName: string; clinicDate: string; doctors: Doctor[] }) {
  const [items, setItems] = useState<ChatItem[]>([]);
  const [statuses, setStatuses] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [appts, setAppts] = useState<Appointment[] | null>(null);
  const [apptError, setApptError] = useState("");
  const [flash, setFlash] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const cardIds = useRef<Set<string>>(new Set());
  useEffect(() => {
    for (const it of items) if (it.card) cardIds.current.add(it.card.id);
  }, [items]);

  const loadAppointments = useCallback(async (highlight = false) => {
    try {
      const res = await fetch("/api/appointments", { cache: "no-store" });
      if (res.status === 401) return void (window.location.href = "/login");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAppts(data.appointments);
      setApptError("");
      if (highlight && data.appointments.length) {
        const newest = [...data.appointments].sort((a: Appointment, b: Appointment) => b.updatedAt.localeCompare(a.updatedAt))[0];
        setFlash(newest.id);
        setTimeout(() => setFlash(null), 2500);
      }
    } catch {
      setApptError("Couldn't load your appointments. Please refresh.");
    }
  }, []);

  useEffect(() => {
    loadAppointments();
    fetch("/api/chat", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!data.messages) return;
        setItems(
          data.messages.map((m: { id: number; role: "user" | "assistant"; content: string; meta: Record<string, unknown>; card: ProposalCard | null }) => ({
            key: `m${m.id}`,
            role: m.role,
            content: m.content,
            kind: m.meta?.kind as string | undefined,
            card: m.card,
            slots: (m.meta?.slots as ChatItem["slots"]) ?? null,
          })),
        );
      })
      .catch(() => {});
  }, [loadAppointments]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [items, statuses]);

  /** Applies streamed events to the chat. Cards update in place wherever they appear. */
  const run = useCallback(
    async (url: string, body: unknown) => {
      setBusy(true);
      setStatuses([]);
      let pendingCard: ProposalCard | null = null;
      let pendingSlots: ChatItem["slots"] = null;
      const onEvent = (e: ChatEvent) => {
        if (e.type === "status") setStatuses((s) => [...s, e.text]);
        else if (e.type === "slots") pendingSlots = { doctorName: e.doctorName, options: e.options };
        else if (e.type === "proposal") {
          const card = e.card;
          if (cardIds.current.has(card.id)) {
            // Existing card (e.g. after Confirm): update its status in place.
            setItems((prev) => prev.map((it) => (it.card?.id === card.id ? { ...it, card } : it)));
          } else {
            // New card: attach it to the assistant message that follows.
            pendingCard = card;
          }
        } else if (e.type === "message" || e.type === "error") {
          const text = e.text;
          const kind = e.type === "error" ? "error" : (e.meta?.kind as string | undefined);
          const card: ProposalCard | null = pendingCard;
          const slots = card ? null : pendingSlots;
          if (card) cardIds.current.add((card as ProposalCard).id);
          setItems((prev) => [...prev, { key: nextKey(), role: "assistant", content: text, kind, card, slots }]);
          pendingCard = null;
          pendingSlots = null;
        } else if (e.type === "changed") loadAppointments(true);
        else if (e.type === "done") setStatuses([]);
      };
      await streamEvents(url, body, onEvent);
      setBusy(false);
      loadAppointments();
    },
    [loadAppointments],
  );

  const send = (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    setItems((prev) => [...prev, { key: nextKey(), role: "user", content: t }]);
    setInput("");
    run("/api/chat", { message: t });
  };

  const act = (card: ProposalCard, action: "confirm" | "discard") => {
    if (busy) return;
    setItems((prev) => [...prev, { key: nextKey(), role: "user", content: action === "confirm" ? "Confirm" : "Cancel" }]);
    run(`/api/actions/${card.id}`, { action });
  };

  const upcoming = (appts ?? []).filter((a) => a.status === "BOOKED");
  const past = (appts ?? []).filter((a) => a.status !== "BOOKED");

  return (
    <div className="flex min-h-screen flex-col">
      <Header clinicDate={clinicDate} userName={userName} roleLabel="Patient" />
      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-4 p-4 lg:grid-cols-[1fr_360px]">
        {/* Chat */}
        <section className="flex h-[calc(100vh-110px)] min-h-[480px] flex-col rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-4 py-3">
            <h2 className="font-semibold">Appointment assistant</h2>
            <p className="text-xs text-slate-500">Book, move or cancel in plain English or Roman Urdu. Nothing changes until you press Confirm.</p>
          </div>
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {items.length === 0 && (
              <div className="rounded-xl bg-teal-50 p-4 text-sm text-teal-900">
                Assalam o Alaikum, {userName.split(" ")[0]}! I can book, reschedule or cancel your appointments. Try one of these:
                <div className="mt-3 flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} onClick={() => send(s)} className="rounded-full border border-teal-200 bg-white px-3 py-1 text-xs hover:border-teal-500">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {items.map((it) => (
              <Message key={it.key} item={it} busy={busy} onAct={act} onPick={(s) => send(`${s.label} works for me`)} />
            ))}
            {busy && (
              <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-slate-100 px-4 py-3 text-sm">
                {(statuses.length ? statuses : ["Thinking…"]).map((s, i, arr) => (
                  <div key={i} className={`flex items-center gap-2 ${i === arr.length - 1 ? "text-slate-800" : "text-slate-400"}`}>
                    {i === arr.length - 1 ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" /> : <span>✓</span>}
                    {s}
                  </div>
                ))}
              </div>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex gap-2 border-t border-slate-100 p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='e.g. "Move my appointment to Friday, same time"'
              className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              disabled={busy}
            />
            <button disabled={busy || !input.trim()} className="rounded-xl bg-teal-600 px-5 font-medium text-white hover:bg-teal-700 disabled:opacity-50">
              Send
            </button>
          </form>
        </section>

        {/* Sidebar */}
        <aside className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">My appointments</h2>
              <button onClick={() => loadAppointments()} className="text-xs text-teal-700 hover:underline">
                Refresh
              </button>
            </div>
            {apptError && <p className="text-sm text-red-600">{apptError}</p>}
            {appts === null && !apptError && <p className="text-sm text-slate-500">Loading…</p>}
            {appts && upcoming.length === 0 && <p className="text-sm text-slate-500">You have no upcoming appointments.</p>}
            <ul className="space-y-2">
              {upcoming.map((a) => (
                <li key={a.id} className={`rounded-xl border p-3 transition-colors ${flash === a.id ? "border-teal-500 bg-teal-50" : "border-slate-200"}`}>
                  <div className="text-sm font-semibold">{a.label}</div>
                  <div className="text-sm text-slate-600">
                    {a.doctorName} · {a.speciality}
                  </div>
                  {a.reason && <div className="text-xs text-slate-500">{a.reason}</div>}
                  <span className="mt-1 inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">Booked</span>
                </li>
              ))}
            </ul>
            {past.length > 0 && (
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer text-slate-500">Cancelled ({past.length})</summary>
                <ul className="mt-2 space-y-1">
                  {past.map((a) => (
                    <li key={a.id} className="text-slate-500 line-through">
                      {shortSlot(a.slot)} · {a.doctorName}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="mb-2 font-semibold">Doctors</h2>
            <ul className="space-y-2 text-sm">
              {doctors.map((d) => (
                <li key={d.name}>
                  <div className="font-medium">{d.name}</div>
                  <div className="text-slate-500">
                    {d.speciality} · {d.hours}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-500">30-minute slots. Closed Saturday and Sunday. Emergency? Call 1122.</p>
          </section>
        </aside>
      </main>
    </div>
  );
}

function Message({ item, busy, onAct, onPick }: { item: ChatItem; busy: boolean; onAct: (c: ProposalCard, a: "confirm" | "discard") => void; onPick: (s: FreeSlot) => void }) {
  if (item.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-teal-600 px-4 py-2.5 text-sm text-white">{item.content}</div>
      </div>
    );
  }
  const tone =
    item.kind === "emergency"
      ? "bg-red-600 text-white"
      : item.kind === "error"
        ? "bg-red-50 text-red-800 border border-red-200"
        : item.kind === "success"
          ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
          : "bg-slate-100 text-slate-800";
  return (
    <div className="max-w-[85%] space-y-2">
      <div className={`whitespace-pre-wrap rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm ${tone}`}>
        {item.kind === "emergency" && <div className="mb-1 font-bold">⚠ Emergency: call 1122</div>}
        {item.kind === "success" && <span className="mr-1">✓</span>}
        {item.content}
      </div>
      {item.card && <Card card={item.card} busy={busy} onAct={onAct} />}
      {item.slots && item.slots.options.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {item.slots.options.map((s) => (
            <button key={s.date + s.time} disabled={busy} onClick={() => onPick(s)} className="rounded-full border border-teal-300 bg-white px-3 py-1 text-xs font-medium text-teal-800 hover:bg-teal-50 disabled:opacity-50">
              {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Card({ card, busy, onAct }: { card: ProposalCard; busy: boolean; onAct: (c: ProposalCard, a: "confirm" | "discard") => void }) {
  const title = card.type === "BOOK" ? "New appointment" : card.type === "RESCHEDULE" ? "Reschedule appointment" : "Cancel appointment";
  const badge =
    card.status === "PENDING"
      ? { t: "Waiting for your confirmation", c: "bg-amber-100 text-amber-800" }
      : card.status === "CONFIRMED"
        ? { t: "Confirmed", c: "bg-emerald-100 text-emerald-800" }
        : card.status === "FAILED"
          ? { t: "Not possible", c: "bg-red-100 text-red-800" }
          : { t: "Not changed", c: "bg-slate-200 text-slate-700" };
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="text-sm font-semibold">{title}</div>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge.c}`}>{badge.t}</span>
      </div>
      <div className="text-sm text-slate-600">
        {card.doctorName} · {card.speciality}
      </div>
      <div className="mt-2 space-y-1 text-sm">
        {card.oldLabel && (
          <div>
            <span className="text-slate-500">{card.type === "CANCEL" ? "Appointment: " : "From: "}</span>
            <span className={card.type === "RESCHEDULE" ? "text-slate-500 line-through" : "font-medium"}>{card.oldLabel}</span>
          </div>
        )}
        {card.newLabel && (
          <div>
            <span className="text-slate-500">{card.type === "BOOK" ? "When: " : "To: "}</span>
            <span className="font-semibold text-teal-700">{card.newLabel}</span>
          </div>
        )}
        {card.reason && <div className="text-slate-500">Note: {card.reason}</div>}
      </div>
      {card.status === "PENDING" && (
        <div className="mt-3 flex gap-2">
          <button disabled={busy} onClick={() => onAct(card, "confirm")} className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50">
            Confirm
          </button>
          <button disabled={busy} onClick={() => onAct(card, "discard")} className="rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100 disabled:opacity-50">
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
