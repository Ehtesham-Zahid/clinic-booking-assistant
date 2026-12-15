"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Arrow, BlurWords, DoctorDot, Tick, Wordmark, doctorColor, initials } from "./ui";
import { logout, shortDate, shortSlot, streamEvents, type Appointment, type ChatEvent, type FreeSlot, type ProposalCard } from "@/lib/client";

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

interface WeekDoctor {
  key: string;
  name: string;
  shortName: string;
  speciality: string;
  start: string;
  end: string;
  free: number;
  total: number;
}
interface WeekDay {
  date: string;
  closed: boolean;
  past: boolean;
  today: boolean;
  doctors: WeekDoctor[];
  mine: { id: number; slot: string; time: string; doctorName: string; shortName: string }[];
}

const SUGGESTIONS = [
  "Show my appointments",
  "I'm busy the day after tomorrow, move my appointment to Friday, same time",
  "Book me with the dentist on Wednesday at 4",
  "parson busy hoon, Friday kar do",
];

const WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function parts(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return { wd: WD[dt.getUTCDay()], day: d, month: MO[m - 1] };
}
function addDays(date: string, n: number) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
/** Text colour for a dashed ghost block, dark enough to read on white. */
const GHOST_INK: Record<string, string> = { "#2f6be8": "#2f6be8", "#ff8a5b": "#b9431a", "#b8e07a": "#3f6212" };

let keySeq = 0;
const nextKey = () => `k${++keySeq}`;

type Tab = "week" | "visits" | "doctors";

export default function PatientApp({ userName, clinicDate, doctors }: { userName: string; clinicDate: string; doctors: Doctor[] }) {
  const [items, setItems] = useState<ChatItem[]>([]);
  const [statuses, setStatuses] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [appts, setAppts] = useState<Appointment[] | null>(null);
  const [apptError, setApptError] = useState("");
  const [flash, setFlash] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>("week");
  const [weekStart, setWeekStart] = useState<string | null>(null);
  const [week, setWeek] = useState<{ start: string; today: string; days: WeekDay[] } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const weekStartRef = useRef<string | null>(null);
  weekStartRef.current = weekStart;
  const cardIds = useRef<Set<string>>(new Set());
  useEffect(() => {
    for (const it of items) if (it.card) cardIds.current.add(it.card.id);
  }, [items]);

  const loadWeek = useCallback(async (start: string | null) => {
    try {
      const res = await fetch(`/api/week${start ? `?start=${start}` : ""}`, { cache: "no-store" });
      if (res.status === 401) return void (window.location.href = "/login");
      const data = await res.json();
      if (res.ok) setWeek(data);
    } catch {
      /* the week wall is a view; the chat still works without it */
    }
  }, []);

  useEffect(() => {
    loadWeek(weekStart);
  }, [weekStart, loadWeek]);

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
            setItems((prev) => prev.map((it) => (it.card?.id === card.id ? { ...it, card } : it)));
          } else {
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
      loadWeek(weekStartRef.current);
    },
    [loadAppointments, loadWeek],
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

  // The newest card still waiting for the patient is pencilled onto the week as a dashed ghost.
  const pending = useMemo(() => {
    for (let i = items.length - 1; i >= 0; i--) {
      const c = items[i].card;
      if (c && c.status === "PENDING") return c;
    }
    return null;
  }, [items]);

  // Jump the wall to the week the proposal lands in, once per proposal.
  const lastJump = useRef<string | null>(null);
  useEffect(() => {
    if (!pending || !week || lastJump.current === pending.id) return;
    lastJump.current = pending.id;
    const target = (pending.newSlot ?? pending.oldSlot)?.slice(0, 10);
    if (target && (target < week.start || target > addDays(week.start, 6))) setWeekStart(target);
    setTab("week");
  }, [pending, week]);

  const upcoming = (appts ?? []).filter((a) => a.status === "BOOKED");
  const past = (appts ?? []).filter((a) => a.status !== "BOOKED");
  const first = userName.split(" ")[0];
  const nextUp = upcoming[0];

  const askDay = (d: WeekDay, doc: WeekDoctor) => {
    const p = parts(d.date);
    send(`Show me free times with ${doc.shortName} on ${p.wd} ${p.day} ${p.month}`);
  };

  return (
    <div className="min-h-dvh lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1fr)_440px] lg:overflow-hidden">
      {/* ---------------- Week wall ---------------- */}
      <main className="flex min-w-0 flex-col px-4 pb-8 pt-5 sm:px-8 lg:overflow-y-auto lg:pb-7 lg:pt-6">
        <header className="flex flex-wrap items-center gap-3">
          <Link href="/" aria-label="Raabta home">
            <Wordmark />
          </Link>
          <nav className="ml-auto flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Views">
            {(
              [
                ["week", "My week"],
                ["visits", "My visits"],
                ["doctors", "Doctors"],
              ] as [Tab, string][]
            ).map(([k, label]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className="tab">
                {label}
              </button>
            ))}
            <span className="ml-1 inline-flex items-center gap-2 rounded-full bg-chip p-1">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-tomato text-xs font-bold text-white" aria-hidden>
                {initials(userName)}
              </span>
              <span className="pr-1 text-sm font-semibold max-sm:hidden">{userName}</span>
              <button onClick={logout} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-butter">
                Log out
              </button>
            </span>
          </nav>
        </header>

        <div key={tab} className="rise mt-7 sm:mt-9">
          <h1 className="text-[2.6rem] font-extrabold leading-[0.95] tracking-[-0.05em] sm:text-[4rem]">
            {tab === "week" ? (
              <>
                Your week, <span className="text-tomato">{first}</span>.
              </>
            ) : tab === "visits" ? (
              <>
                Your <span className="text-tomato">visits</span>.
              </>
            ) : (
              <>
                Our <span className="text-tomato">doctors</span>.
              </>
            )}
          </h1>
          <p className="mt-3 text-muted">
            {clinicDate} ·{" "}
            {tab === "week" ? "tap a doctor to see free times, or just tell Raabta what you need" : tab === "visits" ? "everything you have booked with ShifaCare" : "30-minute visits, Monday to Friday"}
            <span className="max-lg:hidden"> →</span>
          </p>
        </div>

        {tab === "week" && (
          <>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1">
                <button aria-label="Previous week" onClick={() => week && setWeekStart(addDays(week.start, -7))} className="grid h-9 w-9 place-items-center rounded-full bg-chip font-bold transition-colors hover:bg-line">
                  ‹
                </button>
                <button onClick={() => setWeekStart(null)} title="Back to this week" className="rounded-full bg-chip px-3.5 py-2 text-sm font-semibold tabular-nums transition-colors hover:bg-line">
                  {week ? `${shortDate(week.start).slice(4)} – ${shortDate(addDays(week.start, 6)).slice(4)}` : "This week"}
                </button>
                <button aria-label="Next week" onClick={() => week && setWeekStart(addDays(week.start, 7))} className="grid h-9 w-9 place-items-center rounded-full bg-chip font-bold transition-colors hover:bg-line">
                  ›
                </button>
              </div>
              <a href="#chat" className="btn btn-tomato py-2 text-sm lg:hidden">
                Talk to Raabta ↓
              </a>
              {nextUp && (
                <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-sm ring-1 ring-line">
                  <DoctorDot name={nextUp.doctorName} size={10} />
                  <span className="text-muted">Next visit</span>
                  <b className="font-semibold">{shortSlot(nextUp.slot)}</b>
                  <span className="text-muted max-sm:hidden">· {nextUp.doctorName}</span>
                </span>
              )}
              <div className="ml-auto flex flex-wrap gap-3 text-xs text-muted max-md:hidden">
                {doctors.map((d) => (
                  <span key={d.name} className="inline-flex items-center gap-1.5">
                    <DoctorDot name={d.name} size={9} />
                    {d.speciality.split(" ")[0]}
                  </span>
                ))}
              </div>
            </div>

            <div className="-mx-4 mt-4 flex-1 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
              <div className="grid min-h-[300px] min-w-[860px] grid-cols-7 gap-2.5 lg:h-full lg:min-h-[440px]">
                {(week?.days ?? Array.from({ length: 7 }, () => null)).map((d, i) =>
                  d ? <DayTile key={d.date} day={d} index={i} pending={pending} flash={flash} busy={busy} onAsk={askDay} /> : <div key={i} className="animate-pulse rounded-[22px] bg-panel" />,
                )}
              </div>
            </div>
          </>
        )}

        {tab === "visits" && (
          <div className="mt-7 grid gap-6 xl:grid-cols-[1fr_300px]">
            <div>
              {apptError && <p className="text-sm font-medium text-danger">{apptError}</p>}
              {appts === null && !apptError && <p className="text-sm text-muted">Loading…</p>}
              {appts && upcoming.length === 0 && <p className="rounded-[22px] bg-panel p-6 text-muted">No upcoming visits. Ask Raabta to book one.</p>}
              <ul className="grid gap-3 sm:grid-cols-2">
                {upcoming.map((a, i) => {
                  const c = doctorColor(a.doctorName);
                  return (
                    <li key={`${a.id}-${a.slot}`} className={`rise flex flex-col rounded-[22px] p-5 ${flash === a.id ? "flash" : ""}`} style={{ background: c.bg, color: c.fg, animationDelay: `${i * 60}ms` }}>
                      <div className="text-sm font-semibold opacity-85">
                        {a.doctorName} · {a.speciality}
                      </div>
                      <div className="mt-6 font-display text-3xl font-extrabold tracking-[-0.04em]">{shortDate(a.date)}</div>
                      <div className="font-display text-xl font-bold">{a.time}</div>
                      {a.reason && <div className="mt-2 text-sm opacity-85">{a.reason}</div>}
                      <button
                        onClick={() => send(`I want to change my ${shortSlot(a.slot)} appointment with ${a.doctorName}`)}
                        disabled={busy}
                        className="mt-4 self-start rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-butter"
                      >
                        Move or cancel
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
            {past.length > 0 && (
              <div className="h-fit rounded-[22px] bg-panel p-5">
                <h2 className="text-lg font-bold">Cancelled</h2>
                <ul className="mt-2 space-y-1 text-sm text-muted">
                  {past.map((a) => (
                    <li key={a.id} className="line-through">
                      {shortSlot(a.slot)} · {a.doctorName}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {tab === "doctors" && (
          <div className="mt-7 grid gap-3 md:grid-cols-3">
            {doctors.map((d, i) => {
              const c = doctorColor(d.name);
              return (
                <div key={d.name} className="rise flex min-h-64 flex-col rounded-[22px] p-5" style={{ background: c.bg, color: c.fg, animationDelay: `${i * 70}ms` }}>
                  <div className="grid h-12 w-12 place-items-center rounded-full bg-white font-display text-lg font-extrabold text-ink">{initials(d.name)}</div>
                  <div className="mt-auto pt-8 font-display text-2xl font-extrabold tracking-[-0.03em]">{d.name}</div>
                  <div className="text-sm font-semibold opacity-90">{d.speciality}</div>
                  <div className="mt-1 text-sm opacity-90">{d.hours}</div>
                  <button
                    disabled={busy}
                    onClick={() => send(`When is ${d.name} free next?`)}
                    className="mt-4 self-start rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-butter"
                  >
                    Find a time
                  </button>
                </div>
              );
            })}
            <p className="text-sm text-muted md:col-span-3">The clinic is closed Saturday and Sunday. In an emergency, call 1122.</p>
          </div>
        )}
      </main>

      {/* ---------------- Raabta chat panel ---------------- */}
      <aside id="chat" className="flex h-[88dvh] min-h-[560px] flex-col bg-tomato text-white lg:h-dvh lg:rounded-l-[32px]" aria-label="Chat with Raabta">
        <div className="flex items-center gap-3 px-6 pb-3 pt-6">
          <span className={`h-9 w-9 shrink-0 rounded-full bg-butter ${busy ? "pulse" : ""}`} aria-hidden />
          <div>
            <h2 className="text-[1.65rem] font-extrabold leading-none tracking-[-0.03em]">Raabta</h2>
            <p className="mt-1 text-xs text-white/90">{busy ? "Checking the real schedule…" : "English or Roman Urdu. Nothing changes until you confirm."}</p>
          </div>
        </div>

        <div ref={scrollRef} className="flex flex-1 flex-col gap-3 overflow-y-auto px-6 pb-4 pt-2">
          {items.length === 0 && (
            <div className="pop space-y-3">
              <div className="max-w-[92%] rounded-[20px] rounded-bl-md bg-white px-4 py-3 leading-relaxed text-ink">
                <BlurWords text={`Assalam o Alaikum, ${first}! I can book, move or cancel your visits. Say it the way you'd say it at the front desk.`} animate />
              </div>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s, i) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    style={{ animationDelay: `${450 + i * 70}ms` }}
                    className="pop rounded-full bg-white/15 px-3.5 py-2 text-left text-sm font-medium ring-1 ring-white/30 transition-colors hover:bg-white hover:text-ink"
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
            <div className="flex flex-col items-start gap-1.5" aria-live="polite">
              {statuses.map((s, i) => (
                <span key={i} className="pop inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-[13px]">
                  <Tick />
                  {s}
                </span>
              ))}
              <span className="pop typing inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-3 text-tomato" role="status" aria-label="Raabta is typing">
                <span />
                <span />
                <span />
              </span>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="m-4 mt-0 flex items-center gap-2 rounded-full bg-white p-1.5 pl-5 text-ink shadow-[0_12px_30px_-14px_#00000066] transition-shadow focus-within:shadow-[0_0_0_4px_#ffd166]"
        >
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Try "Friday same time kar do"'
            aria-label="Message Raabta"
            className="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-muted"
            disabled={busy}
          />
          <button disabled={busy || !input.trim()} className="btn btn-butter px-5 py-2.5">
            Send
          </button>
        </form>
      </aside>
    </div>
  );
}

function DayTile({
  day,
  index,
  pending,
  flash,
  busy,
  onAsk,
}: {
  day: WeekDay;
  index: number;
  pending: ProposalCard | null;
  flash: number | null;
  busy: boolean;
  onAsk: (d: WeekDay, doc: WeekDoctor) => void;
}) {
  const p = parts(day.date);
  const free = day.doctors.reduce((n, d) => n + d.free, 0);
  const ghost = pending?.newSlot?.startsWith(day.date) ? pending : null;
  const base = day.today ? "bg-ink text-white" : day.closed ? "day-closed" : "bg-panel";
  return (
    <div className={`rise flex min-w-0 flex-col gap-1.5 rounded-[22px] p-3 ${base} ${day.past ? "opacity-55" : ""}`} style={{ animationDelay: `${index * 45}ms` }}>
      <div className="flex items-baseline justify-between px-0.5 pb-1">
        <span className="font-display text-[15px] font-bold">{p.wd.slice(0, 3)}</span>
        <span className={`font-display text-[15px] font-medium ${day.today ? "text-white/75" : "text-muted"}`}>{p.day}</span>
      </div>

      {day.doctors.map((d) => {
        const c = doctorColor(d.name);
        const canAsk = !day.past && d.free > 0 && !busy;
        return (
          <button
            key={d.key}
            disabled={!canAsk}
            onClick={() => onAsk(day, d)}
            aria-label={canAsk ? `See ${d.shortName}'s free times on ${p.wd} ${p.day} ${p.month}` : undefined}
            className="blk text-left transition-[transform,box-shadow] duration-200 enabled:hover:-translate-y-0.5 enabled:hover:shadow-[0_10px_20px_-12px_#1e1b18aa] disabled:cursor-default"
            style={{ background: c.bg, color: c.fg }}
          >
            <span className="block">{d.shortName}</span>
            <span className="block font-medium opacity-90">
              {d.start}–{d.end}
            </span>
          </button>
        );
      })}

      {day.mine.map((m) => {
        const c = doctorColor(m.doctorName);
        const moving = pending && pending.type !== "BOOK" && pending.oldSlot === m.slot;
        return (
          <div key={m.id} className={`blk bg-white text-ink ring-2 ${moving ? "line-through opacity-45" : ""} ${flash === m.id ? "flash" : ""}`} style={{ ["--tw-ring-color" as string]: c.bg }}>
            <span className="flex items-center gap-1.5">
              <DoctorDot name={m.doctorName} size={8} />
              You · {m.time}
            </span>
            <span className="block font-medium text-muted">{m.shortName}</span>
          </div>
        );
      })}

      {ghost && (
        <div className="blk blk-ghost pop" style={{ color: GHOST_INK[doctorColor(ghost.doctorName).bg] }}>
          <span className="block">You · {ghost.newSlot!.slice(11, 16)}</span>
          <span className="block font-medium">waiting for confirm</span>
        </div>
      )}

      <div className={`mt-auto px-0.5 pt-2 text-[11.5px] ${day.today ? "text-white/75" : "text-muted"}`}>
        {day.closed ? "Closed" : day.past ? "Past" : day.today ? `Today · ${free} free` : `${free} free slots`}
      </div>
    </div>
  );
}

function Message({ item, busy, onAct, onPick }: { item: ChatItem; busy: boolean; onAct: (c: ProposalCard, a: "confirm" | "discard") => void; onPick: (s: FreeSlot) => void }) {
  if (item.role === "user") {
    return <div className="pop max-w-[86%] self-end whitespace-pre-wrap rounded-[20px] rounded-br-md bg-ink px-4 py-3 text-white">{item.content}</div>;
  }
  const emergency = item.kind === "emergency";
  return (
    <div className="pop flex max-w-[94%] flex-col gap-2.5">
      <div className={`whitespace-pre-wrap rounded-[20px] rounded-bl-md px-4 py-3 leading-relaxed text-ink ${emergency ? "bg-butter" : "bg-white"} ${item.kind === "error" ? "ring-2 ring-butter" : ""}`}>
        {emergency && <div className="mb-1 font-display text-xl font-extrabold">Emergency: call 1122 now</div>}
        {item.kind === "success" && (
          <span className="mr-2 inline-grid h-5 w-5 place-items-center rounded-full bg-amna align-[-3px]">
            <Tick className="h-3 w-3" />
          </span>
        )}
        <BlurWords text={item.content} animate={!!item.fresh} />
      </div>
      {item.card && <Card card={item.card} busy={busy} onAct={onAct} />}
      {item.slots && item.slots.options.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {item.slots.options.map((s, i) => (
            <button
              key={s.date + s.time}
              disabled={busy}
              onClick={() => onPick(s)}
              style={{ animationDelay: `${250 + i * 60}ms` }}
              className="pop rounded-full bg-butter px-3.5 py-1.5 text-sm font-semibold text-ink transition-transform hover:-translate-y-0.5 disabled:opacity-50"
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
  const verb = card.type === "BOOK" ? "Book" : card.type === "RESCHEDULE" ? "Move" : "Cancel";
  const status =
    card.status === "PENDING"
      ? { t: "Waiting for you", c: "bg-butter pulse" }
      : card.status === "CONFIRMED"
        ? { t: "Confirmed", c: "bg-amna" }
        : card.status === "FAILED"
          ? { t: "Not possible", c: "bg-tomato-soft" }
          : { t: "Not changed", c: "bg-chip" };
  return (
    <div className="pop rounded-[24px] bg-white p-4 text-ink shadow-[0_16px_36px_-18px_#00000080]" style={{ animationDelay: "120ms" }}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
          <DoctorDot name={card.doctorName} size={8} />
          {verb} · {card.doctorName}
        </span>
        <span key={card.status} className={`pop shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${status.c}`}>
          {status.t}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-[1.15rem] font-extrabold leading-snug tracking-[-0.02em]">
        {card.oldLabel && <span className={card.type === "CANCEL" ? "" : "text-muted line-through decoration-2"}>{card.oldLabel}</span>}
        {card.oldLabel && card.newLabel && <Arrow className="h-5 w-5 text-tomato" />}
        {card.newLabel && <span>{card.newLabel}</span>}
      </div>
      <div className="mt-0.5 text-sm text-muted">{card.speciality}</div>
      {card.reason && <div className="mt-2 text-sm text-muted">Note: {card.reason}</div>}
      {card.status === "PENDING" && (
        <div className="mt-4 flex gap-2">
          <button disabled={busy} onClick={() => onAct(card, "confirm")} className={`btn flex-1 ${card.type === "CANCEL" ? "btn-tomato" : "btn-ink"}`}>
            {card.type === "CANCEL" ? "Yes, cancel it" : "Confirm"}
          </button>
          <button disabled={busy} onClick={() => onAct(card, "discard")} className="btn btn-chip">
            {card.type === "CANCEL" ? "Keep it" : "Not now"}
          </button>
        </div>
      )}
      {card.status === "CONFIRMED" && (
        <div aria-hidden className="mt-2 flex justify-end">
          <span className="stamp-in rounded-full border-[3px] border-[#3f6212] px-3.5 py-0.5 font-display text-sm font-extrabold uppercase tracking-widest text-[#3f6212]">Done</span>
        </div>
      )}
    </div>
  );
}
