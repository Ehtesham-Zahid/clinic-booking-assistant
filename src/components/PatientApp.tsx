"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Header from "./Header";
import { BlurWords, Coast, DoctorDot, doctorColor } from "./ui";
import { streamEvents, shortSlot, type Appointment, type ChatEvent, type FreeSlot, type ProposalCard } from "@/lib/client";

interface ChatItem {
  key: string;
  role: "user" | "assistant";
  content: string;
  kind?: string; // success | error | info | emergency
  card?: ProposalCard | null;
  slots?: { doctorName: string; options: FreeSlot[] } | null;
  fresh?: boolean;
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
          setItems((prev) => [...prev, { key: nextKey(), role: "assistant", content: text, kind, card, slots, fresh: true }]);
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
  const first = userName.split(" ")[0];

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden">
      <Coast className="absolute -left-16 top-16 h-[calc(100%-2rem)] w-[78%] max-lg:w-[130%]" />
      <Header clinicDate={clinicDate} userName={userName} roleLabel="Patient" />
      <main className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 pb-6 sm:px-6 lg:grid-cols-[1fr_380px]">
        {/* Chat */}
        <section className="flex h-[calc(100dvh-112px)] min-h-[520px] flex-col max-lg:h-[78dvh]">
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-1 pb-4 pt-2 sm:px-3">
            {items.length === 0 && (
              <div className="pop-in max-w-xl rounded-[28px] bg-white p-6">
                <p className="text-2xl font-extrabold leading-tight tracking-[-0.04em]">Assalam o Alaikum, {first}!</p>
                <p className="mt-2 text-ink-soft">
                  I can book, move or cancel your appointments, in English or Roman Urdu. Nothing changes until you press Confirm.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s, i) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      style={{ animationDelay: `${150 + i * 60}ms` }}
                      className="capsule pop-in bg-water px-4 py-2 text-left text-sm hover:-translate-y-0.5 hover:bg-sun"
                    >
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
              <div className="pop-in flex flex-wrap gap-2" aria-live="polite">
                {(statuses.length ? statuses : ["Thinking…"]).map((s, i, arr) => {
                  const live = i === arr.length - 1;
                  return (
                    <span key={i} className={`capsule pop-in px-4 py-2 text-sm ${live ? "breathe bg-sun" : "bg-white/80 font-medium text-ink-soft"}`}>
                      {live ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-ink border-t-transparent" /> : <Tick />}
                      {s}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex gap-2 pt-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Try "Friday same time kar do"'
              aria-label="Message"
              className="field flex-1 shadow-[0_8px_24px_-12px_#2c2e2a55]"
              disabled={busy}
            />
            <button disabled={busy || !input.trim()} className="go">
              Send
            </button>
          </form>
        </section>

        {/* Sidebar */}
        <aside className="space-y-5 lg:pt-2">
          <section className="rounded-[28px] bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-extrabold tracking-[-0.04em]">My appointments</h2>
              <button onClick={() => loadAppointments()} className="capsule bg-water px-3 py-1 text-xs hover:bg-sun">
                Refresh
              </button>
            </div>
            {apptError && <p className="text-sm font-medium text-danger">{apptError}</p>}
            {appts === null && !apptError && <p className="text-sm text-ink-soft">Loading…</p>}
            {appts && upcoming.length === 0 && <p className="rounded-3xl bg-water p-4 text-sm text-ink-soft">No upcoming appointments. Ask Raabta to book one.</p>}
            <ul className="space-y-2">
              {upcoming.map((a) => {
                const c = doctorColor(a.doctorName);
                return (
                  <li key={`${a.id}-${a.slot}`} className={`pop-in rounded-3xl border-2 bg-white p-4 ${flash === a.id ? "flash" : ""}`} style={{ borderColor: c.bg }}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold">{a.label}</div>
                        <div className="mt-0.5 flex items-center gap-2 text-sm text-ink-soft">
                          <DoctorDot name={a.doctorName} size={10} />
                          {a.doctorName} · {a.speciality}
                        </div>
                        {a.reason && <div className="mt-1 text-xs text-ink-soft">{a.reason}</div>}
                      </div>
                      <span className="capsule shrink-0 bg-land px-3 py-1 text-xs">Booked</span>
                    </div>
                  </li>
                );
              })}
            </ul>
            {past.length > 0 && (
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer text-ink-soft">Cancelled ({past.length})</summary>
                <ul className="mt-2 space-y-1">
                  {past.map((a) => (
                    <li key={a.id} className="text-ink-soft line-through">
                      {shortSlot(a.slot)} · {a.doctorName}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
          <section className="rounded-[28px] bg-white p-5">
            <h2 className="mb-2 text-xl font-extrabold tracking-[-0.04em]">Doctors</h2>
            <ul className="space-y-1">
              {doctors.map((d) => (
                <li key={d.name} className="flex items-center gap-3 rounded-3xl p-2 transition-colors hover:bg-water">
                  <span className="float-y grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold" style={{ background: doctorColor(d.name).bg, color: doctorColor(d.name).fg, animationDelay: `${(d.name.length % 5) * 0.6}s` }}>
                    {d.name.replace(/^Dr\.\s*/, "")[0]}
                  </span>
                  <div className="text-sm">
                    <div className="font-bold">{d.name}</div>
                    <div className="text-ink-soft">
                      {d.speciality} · {d.hours}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 rounded-3xl bg-water px-4 py-3 text-xs text-ink-soft">30-minute slots. Closed Saturday and Sunday. Emergency? Call 1122.</p>
          </section>
        </aside>
      </main>
    </div>
  );
}

function Tick() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5">
      <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Message({ item, busy, onAct, onPick }: { item: ChatItem; busy: boolean; onAct: (c: ProposalCard, a: "confirm" | "discard") => void; onPick: (s: FreeSlot) => void }) {
  if (item.role === "user") {
    return (
      <div className="pop-in flex justify-end">
        <div className="max-w-[80%] whitespace-pre-wrap rounded-[24px] rounded-br-md bg-ink px-5 py-3 text-white">{item.content}</div>
      </div>
    );
  }
  const tone =
    item.kind === "emergency"
      ? "bg-danger text-white"
      : item.kind === "error"
        ? "bg-white border-2 border-coral"
        : item.kind === "success"
          ? "bg-white border-2 border-land-deep"
          : "bg-white";
  return (
    <div className="pop-in max-w-[85%] space-y-3">
      <div className={`whitespace-pre-wrap rounded-[24px] rounded-bl-md px-5 py-3 leading-relaxed ${tone}`}>
        {item.kind === "emergency" && <div className="mb-1 text-lg font-extrabold">Emergency: call 1122</div>}
        {item.kind === "success" && (
          <span className="mr-2 inline-grid h-6 w-6 place-items-center rounded-full bg-land align-middle">
            <Tick />
          </span>
        )}
        <BlurWords text={item.content} animate={!!item.fresh} />
      </div>
      {item.card && <Card card={item.card} busy={busy} onAct={onAct} />}
      {item.slots && item.slots.options.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {item.slots.options.map((s, i) => (
            <button
              key={s.date + s.time}
              disabled={busy}
              onClick={() => onPick(s)}
              style={{ animationDelay: `${300 + i * 70}ms` }}
              className="capsule pop-in bg-sky px-4 py-2 text-sm text-white hover:-translate-y-0.5 hover:bg-ink"
            >
              {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Card({ card, busy, onAct }: { card: ProposalCard; busy: boolean; onAct: (c: ProposalCard, a: "confirm" | "discard") => void }) {
  const title = card.type === "BOOK" ? "New appointment" : card.type === "RESCHEDULE" ? "Move appointment" : "Cancel appointment";
  const badge =
    card.status === "PENDING"
      ? { t: "Waiting for your confirm", c: "bg-sun breathe" }
      : card.status === "CONFIRMED"
        ? { t: "Confirmed", c: "bg-land" }
        : card.status === "FAILED"
          ? { t: "Not possible", c: "bg-coral" }
          : { t: "Not changed", c: "bg-water-deep" };
  const doc = doctorColor(card.doctorName);
  return (
    <div className="pop-in relative overflow-hidden rounded-[28px] bg-white p-5 shadow-[0_16px_40px_-20px_#2c2e2a66]" style={{ animationDelay: "120ms" }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold text-ink-soft">{title}</div>
        <span key={card.status} className={`capsule pop-in px-3 py-1 text-xs ${badge.c}`}>
          {badge.t}
        </span>
      </div>
      <div className="mt-1 flex items-center gap-2 text-2xl font-extrabold tracking-[-0.04em]">
        <DoctorDot name={card.doctorName} size={14} />
        {card.doctorName}
        <span className="text-base font-semibold text-ink-soft">· {card.speciality}</span>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {card.oldLabel && (
          <span className={`capsule px-4 py-2 ${card.type === "CANCEL" ? "bg-coral/25" : "bg-water-deep text-ink-soft line-through"}`}>{card.oldLabel}</span>
        )}
        {card.oldLabel && card.newLabel && (
          <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5">
            <path d="M4 12h15m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        {card.newLabel && (
          <span className="capsule px-4 py-2" style={{ background: doc.bg, color: doc.fg }}>
            {card.newLabel}
          </span>
        )}
      </div>
      {card.reason && <div className="mt-3 text-sm text-ink-soft">Note: {card.reason}</div>}
      {card.status === "PENDING" && (
        <div className="mt-5 flex flex-wrap gap-2">
          <button disabled={busy} onClick={() => onAct(card, "confirm")} className={`go ${card.type === "CANCEL" ? "coral" : ""}`}>
            {card.type === "CANCEL" ? "Yes, cancel it" : "Confirm"}
          </button>
          <button disabled={busy} onClick={() => onAct(card, "discard")} className="ghost">
            {card.type === "CANCEL" ? "Keep it" : "Not now"}
          </button>
        </div>
      )}
      {card.status === "CONFIRMED" && (
        <div aria-hidden className="mt-3 flex justify-end">
          <span className="stamp-in rounded-full border-[3px] border-land-deep px-4 py-1 text-sm font-extrabold uppercase tracking-widest text-land-deep">Done</span>
        </div>
      )}
    </div>
  );
}
