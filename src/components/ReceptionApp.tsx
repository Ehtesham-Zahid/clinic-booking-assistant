"use client";
import { Fragment, useCallback, useEffect, useState } from "react";
import Header from "./Header";
import { Coast, DoctorDot, doctorColor } from "./ui";
import { shortDate, shortSlot, type Appointment } from "@/lib/client";

interface Activity {
  id: number;
  appointmentId: number;
  action: string;
  oldSlot: string | null;
  newSlot: string | null;
  byRole: string;
  byName: string | null;
  patientName: string;
  doctorName: string;
  at: string;
}

interface DaySlot {
  time: string;
  appointmentId: number | null;
  patientName: string | null;
  past: boolean;
}
interface DayDoctor {
  doctorId: number;
  doctorName: string;
  speciality: string;
  works: boolean;
  slots: DaySlot[];
}

function addDays(date: string, n: number) {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

function describe(h: { action: string; oldSlot: string | null; newSlot: string | null; byRole: string; byName?: string | null }) {
  const by = h.byRole === "SEED" ? "seed data" : h.byRole === "PATIENT" ? "patient" : (h.byName ?? h.byRole.toLowerCase());
  if (h.action === "RESCHEDULED") return `Rescheduled from ${shortSlot(h.oldSlot)} to ${shortSlot(h.newSlot)} by ${by}`;
  if (h.action === "CANCELLED") return `Cancelled (was ${shortSlot(h.oldSlot)}) by ${by}`;
  return `Booked for ${shortSlot(h.newSlot)} by ${by}`;
}

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });

export default function ReceptionApp({ userName, clinicDate, today, doctors }: { userName: string; clinicDate: string; today: string; doctors: { id: number; name: string }[] }) {
  const [rows, setRows] = useState<Appointment[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [doctor, setDoctor] = useState("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [gridDate, setGridDate] = useState(today);
  const [grid, setGrid] = useState<DayDoctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resetting, setResetting] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (doctor) params.set("doctor", doctor);
      if (date) params.set("date", date);
      if (status) params.set("status", status);
      if (q.trim()) params.set("q", q.trim());
      const [a, b, c] = await Promise.all([
        fetch(`/api/admin/appointments?${params}`, { cache: "no-store" }),
        fetch("/api/admin/activity", { cache: "no-store" }),
        fetch(`/api/admin/schedule?date=${gridDate}`, { cache: "no-store" }),
      ]);
      if (a.status === 401) return void (window.location.href = "/login");
      const [da, db, dc] = await Promise.all([a.json(), b.json(), c.json()]);
      if (!a.ok) throw new Error(da.error);
      setRows(da.appointments);
      setActivity(db.activity ?? []);
      setGrid(dc.doctors ?? []);
      setError("");
    } catch {
      setError("Couldn't load appointments. Retrying…");
    } finally {
      setLoading(false);
    }
  }, [doctor, date, status, q, gridDate]);

  useEffect(() => {
    load();
    const t = setInterval(load, 4000); // live view of patient changes
    return () => clearInterval(t);
  }, [load]);

  async function reset() {
    if (!confirm("Reset demo data? This deletes all appointments, chats and history and restores the 3 seed appointments.")) return;
    setResetting(true);
    try {
      const res = await fetch("/api/admin/reset", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setNotice(data.message);
      setTimeout(() => setNotice(""), 4000);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Reset failed");
    } finally {
      setResetting(false);
    }
  }

  const booked = rows.filter((r) => r.status === "BOOKED").length;

  const sel = "rounded-full border-2 border-transparent bg-water px-4 py-2 text-sm font-medium outline-none focus:border-ink";
  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <Coast className="absolute -left-32 top-10 h-[520px] w-[70%]" />
      <Header clinicDate={clinicDate} userName={userName} roleLabel="Reception (admin)" />
      <main className="relative z-10 mx-auto max-w-7xl space-y-5 px-4 pb-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
          <div className="pop-in">
            <h1 className="text-5xl font-extrabold tracking-[-0.06em]">All appointments</h1>
            <p className="mt-2 flex items-center gap-2 text-sm">
              <span className="capsule breathe bg-sun px-3 py-1 text-xs">Live</span>
              Updates every few seconds · <b>{booked}</b> booked in this view
            </p>
          </div>
          <button onClick={reset} disabled={resetting} className="ghost text-sm">
            {resetting ? "Resetting…" : "Reset demo data"}
          </button>
        </div>
        {notice && <div className="pop-in rounded-3xl bg-land px-5 py-3 text-sm font-semibold">{notice}</div>}
        {error && <div className="pop-in rounded-3xl bg-coral/25 px-5 py-3 text-sm font-semibold">{error}</div>}

        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <div className="space-y-5">
            {/* Filters */}
            <div className="flex flex-wrap gap-2 rounded-[28px] bg-white p-3">
              <select aria-label="Doctor" value={doctor} onChange={(e) => setDoctor(e.target.value)} className={sel}>
                <option value="">All doctors</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <input aria-label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={sel} />
              <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={sel}>
                <option value="">Any status</option>
                <option value="BOOKED">Booked</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
              <input aria-label="Search patient" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search patient" className={`${sel} min-w-40 flex-1`} />
              {(doctor || date || status || q) && (
                <button onClick={() => { setDoctor(""); setDate(""); setStatus(""); setQ(""); }} className="capsule bg-sun px-4 py-2 text-sm">
                  Clear
                </button>
              )}
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-[28px] bg-white p-2">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-ink-soft">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Patient</th>
                    <th className="px-4 py-3 font-semibold">Doctor</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Time</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Last change</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-ink-soft">Loading…</td>
                    </tr>
                  )}
                  {!loading && rows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-ink-soft">No appointments match these filters.</td>
                    </tr>
                  )}
                  {rows.map((r) => {
                    const last = r.history?.[r.history.length - 1];
                    return (
                      <Fragment key={r.id}>
                        <tr onClick={() => setOpenId(openId === r.id ? null : r.id)} className={`cursor-pointer transition-colors hover:bg-water ${openId === r.id ? "bg-water" : ""} ${r.status !== "BOOKED" ? "text-ink-soft" : ""}`}>
                          <td className="rounded-l-3xl px-4 py-3 font-semibold">
                            {r.patientName}
                            {r.reason && <div className="text-xs font-normal text-ink-soft">{r.reason}</div>}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <DoctorDot name={r.doctorName} size={10} />
                              {r.doctorName}
                            </div>
                            <div className="pl-[18px] text-xs text-ink-soft">{r.speciality}</div>
                          </td>
                          <td className="px-4 py-3">{shortDate(r.date)}</td>
                          <td className="px-4 py-3 tabular-nums">{r.time}</td>
                          <td className="px-4 py-3">
                            <span className={`capsule px-3 py-1 text-xs ${r.status === "BOOKED" ? "bg-land" : "bg-water-deep line-through"}`}>
                              {r.status === "BOOKED" ? "Booked" : "Cancelled"}
                            </span>
                          </td>
                          <td className="rounded-r-3xl px-4 py-3 text-xs text-ink-soft">{last ? describe(last) : "None"}</td>
                        </tr>
                        {openId === r.id && (
                          <tr>
                            <td colSpan={6} className="px-4 pb-4">
                              <div className="pop-in rounded-3xl bg-water p-4">
                                <div className="text-xs font-bold">Change history</div>
                                <ul className="mt-2 space-y-1 text-sm">
                                  {(r.history ?? []).map((h, i) => (
                                    <li key={i}>
                                      <span className="tabular-nums text-ink-soft">{timeOf(h.at)}</span> · {describe(h)}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Day schedule */}
            <div className="rounded-[28px] bg-white p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl font-extrabold tracking-[-0.04em]">Day schedule · {shortDate(gridDate)}</h2>
                <div className="flex items-center gap-2">
                  <button aria-label="Previous day" onClick={() => setGridDate(addDays(gridDate, -1))} className="capsule grid h-9 w-9 place-items-center bg-water hover:bg-sun">‹</button>
                  <input aria-label="Schedule date" type="date" value={gridDate} onChange={(e) => e.target.value && setGridDate(e.target.value)} className={sel} />
                  <button aria-label="Next day" onClick={() => setGridDate(addDays(gridDate, 1))} className="capsule grid h-9 w-9 place-items-center bg-water hover:bg-sun">›</button>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {grid.map((d) => {
                  const c = doctorColor(d.doctorName);
                  const free = d.slots.filter((s) => !s.appointmentId && !s.past).length;
                  return (
                    <div key={d.doctorId} className="rounded-3xl bg-water p-3">
                      <div className="flex items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-2 text-sm font-bold">
                          <DoctorDot name={d.doctorName} />
                          {d.doctorName}
                        </div>
                        {d.works && <span className="text-xs text-ink-soft">{free} free</span>}
                      </div>
                      <div className="mb-2 px-1 pl-6 text-xs text-ink-soft">{d.speciality}</div>
                      {!d.works && <div className="rounded-3xl bg-white px-3 py-3 text-center text-xs text-ink-soft">Not working this day</div>}
                      <div className="space-y-1">
                        {d.slots.map((s) => (
                          <div
                            key={s.time}
                            className={`flex justify-between rounded-full px-3 py-1.5 text-xs ${s.appointmentId ? "font-semibold" : s.past ? "text-ink-soft/50" : "bg-white"}`}
                            style={s.appointmentId ? { background: c.bg, color: c.fg } : undefined}
                          >
                            <span className="tabular-nums">{s.time}</span>
                            <span>{s.appointmentId ? s.patientName : s.past ? "Past" : "Free"}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Activity feed */}
          <aside className="h-fit rounded-[28px] bg-white p-5">
            <h2 className="mb-3 text-2xl font-extrabold tracking-[-0.04em]">Change history</h2>
            {activity.length === 0 && <p className="text-sm text-ink-soft">No changes yet.</p>}
            <ul className="space-y-2">
              {activity.map((a) => (
                <li key={a.id} className="pop-in flex gap-3 rounded-3xl bg-water p-3 text-sm">
                  <span className="mt-1"><DoctorDot name={a.doctorName} /></span>
                  <div>
                    <div className="font-semibold">
                      {a.patientName} · {a.doctorName}
                    </div>
                    <div className="text-ink-soft">{describe(a)}</div>
                    <div className="text-xs tabular-nums text-ink-soft">{timeOf(a.at)}</div>
                  </div>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </main>
    </div>
  );
}
