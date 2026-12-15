"use client";
import { Fragment, useCallback, useEffect, useState } from "react";
import Header from "./Header";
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

  return (
    <div className="min-h-screen">
      <Header clinicDate={clinicDate} userName={userName} roleLabel="Reception (admin)" />
      <main className="mx-auto max-w-7xl space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">All appointments</h1>
            <p className="text-sm text-slate-500">Updates live every few seconds. {booked} booked in this view.</p>
          </div>
          <button onClick={reset} disabled={resetting} className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">
            {resetting ? "Resetting…" : "Reset demo data"}
          </button>
        </div>
        {notice && <div className="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-800">{notice}</div>}
        {error && <div className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</div>}

        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-3">
              <select value={doctor} onChange={(e) => setDoctor(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="">All doctors</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="">Any status</option>
                <option value="BOOKED">Booked</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search patient" className="min-w-40 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              {(doctor || date || status || q) && (
                <button onClick={() => { setDoctor(""); setDate(""); setStatus(""); setQ(""); }} className="rounded-lg px-3 py-2 text-sm text-teal-700 hover:bg-teal-50">
                  Clear
                </button>
              )}
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Patient</th>
                    <th className="px-4 py-3">Doctor</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Last change</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-slate-500">Loading…</td>
                    </tr>
                  )}
                  {!loading && rows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-slate-500">No appointments match these filters.</td>
                    </tr>
                  )}
                  {rows.map((r) => {
                    const last = r.history?.[r.history.length - 1];
                    return (
                      <Fragment key={r.id}>
                        <tr onClick={() => setOpenId(openId === r.id ? null : r.id)} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium">
                            {r.patientName}
                            {r.reason && <div className="text-xs font-normal text-slate-500">{r.reason}</div>}
                          </td>
                          <td className="px-4 py-3">
                            {r.doctorName}
                            <div className="text-xs text-slate-500">{r.speciality}</div>
                          </td>
                          <td className="px-4 py-3">{shortDate(r.date)}</td>
                          <td className="px-4 py-3">{r.time}</td>
                          <td className="px-4 py-3">
                            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${r.status === "BOOKED" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>
                              {r.status === "BOOKED" ? "Booked" : "Cancelled"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">{last ? describe(last) : "—"}</td>
                        </tr>
                        {openId === r.id && (
                          <tr className="bg-slate-50">
                            <td colSpan={6} className="px-4 py-3">
                              <div className="text-xs font-semibold uppercase text-slate-500">Change history</div>
                              <ul className="mt-1 space-y-1 text-sm">
                                {(r.history ?? []).map((h, i) => (
                                  <li key={i}>
                                    <span className="text-slate-400">{timeOf(h.at)}</span> · {describe(h)}
                                  </li>
                                ))}
                              </ul>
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
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">Day schedule · {shortDate(gridDate)}</h2>
                <div className="flex items-center gap-2">
                  <button onClick={() => setGridDate(addDays(gridDate, -1))} className="rounded-md border border-slate-300 px-2 py-1 text-sm">‹</button>
                  <input type="date" value={gridDate} onChange={(e) => e.target.value && setGridDate(e.target.value)} className="rounded-md border border-slate-300 px-2 py-1 text-sm" />
                  <button onClick={() => setGridDate(addDays(gridDate, 1))} className="rounded-md border border-slate-300 px-2 py-1 text-sm">›</button>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {grid.map((d) => (
                  <div key={d.doctorId} className="rounded-xl border border-slate-200 p-3">
                    <div className="text-sm font-semibold">{d.doctorName}</div>
                    <div className="mb-2 text-xs text-slate-500">{d.speciality}</div>
                    {!d.works && <div className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-500">Not working this day</div>}
                    <div className="space-y-1">
                      {d.slots.map((s) => (
                        <div key={s.time} className={`flex justify-between rounded-md px-2 py-1 text-xs ${s.appointmentId ? "bg-teal-600 text-white" : s.past ? "bg-slate-50 text-slate-300" : "bg-emerald-50 text-emerald-800"}`}>
                          <span>{s.time}</span>
                          <span>{s.appointmentId ? s.patientName : s.past ? "—" : "Free"}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Activity feed */}
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="mb-3 font-semibold">Change history</h2>
            {activity.length === 0 && <p className="text-sm text-slate-500">No changes yet.</p>}
            <ul className="space-y-3">
              {activity.map((a) => (
                <li key={a.id} className="border-l-2 border-teal-500 pl-3 text-sm">
                  <div className="font-medium">
                    {a.patientName} · {a.doctorName}
                  </div>
                  <div className="text-slate-600">{describe(a)}</div>
                  <div className="text-xs text-slate-400">{timeOf(a.at)}</div>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </main>
    </div>
  );
}
