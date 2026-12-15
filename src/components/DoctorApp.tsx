"use client";
import { useEffect, useState } from "react";
import Header from "./Header";
import { doctorColor } from "./ui";
import { shortDate, type Appointment } from "@/lib/client";

export default function DoctorApp({ userName, clinicDate }: { userName: string; clinicDate: string }) {
  const [appts, setAppts] = useState<Appointment[] | null>(null);
  const [hours, setHours] = useState("");

  useEffect(() => {
    const load = () =>
      fetch("/api/doctor/schedule", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          setAppts(d.appointments ?? []);
          if (d.doctor) setHours(`${d.doctor.speciality} · ${d.doctor.start} – ${d.doctor.end}`);
        })
        .catch(() => setAppts([]));
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  const byDate = new Map<string, Appointment[]>();
  for (const a of appts ?? []) byDate.set(a.date, [...(byDate.get(a.date) ?? []), a]);

  const c = doctorColor(userName);
  const total = appts?.length ?? 0;
  return (
    <div className="min-h-dvh">
      <Header clinicDate={clinicDate} userName={userName} roleLabel="Doctor" />
      <main className="mx-auto max-w-7xl px-4 pb-12 sm:px-8">
        <div className="rise pt-6">
          <h1 className="text-5xl font-extrabold leading-[0.95] tracking-[-0.05em] sm:text-[4rem]">
            My <span className="text-tomato">schedule</span>.
          </h1>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-muted">
            <span className="rounded-full px-3 py-1 text-sm font-semibold" style={{ background: c.bg, color: c.fg }}>
              {hours || "Loading hours…"}
            </span>
            <span>
              {total} upcoming {total === 1 ? "patient" : "patients"} · updates live
            </span>
          </p>
        </div>
        {appts === null && <p className="mt-8 text-sm text-muted">Loading…</p>}
        {appts && appts.length === 0 && <p className="pop mt-8 rounded-[22px] bg-panel p-6 text-muted">No upcoming appointments.</p>}
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[...byDate.entries()].map(([date, list], di) => (
            <section key={date} className="rise flex flex-col gap-1.5 rounded-[22px] bg-panel p-3" style={{ animationDelay: `${di * 60}ms` }}>
              <h2 className="flex items-baseline justify-between px-1 pb-1 font-display">
                <span className="text-lg font-bold">{shortDate(date).slice(0, 3)}</span>
                <span className="text-muted">{shortDate(date).slice(4)}</span>
              </h2>
              {list.map((a) => (
                <div key={a.id} className="blk" style={{ background: c.bg, color: c.fg }}>
                  <span className="block text-sm tabular-nums">{a.time}</span>
                  <span className="block text-[0.85rem]">{a.patientName}</span>
                  {a.reason && <span className="block font-medium opacity-85">{a.reason}</span>}
                </div>
              ))}
              <div className="mt-auto px-1 pt-2 text-[11.5px] text-muted">
                {list.length} {list.length === 1 ? "visit" : "visits"}
              </div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
