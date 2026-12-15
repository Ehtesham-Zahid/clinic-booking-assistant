"use client";
import { useEffect, useState } from "react";
import Header from "./Header";
import { Coast, doctorColor } from "./ui";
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
          if (d.doctor) setHours(`${d.doctor.speciality} · ${d.doctor.start} - ${d.doctor.end}`);
        })
        .catch(() => setAppts([]));
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  const byDate = new Map<string, Appointment[]>();
  for (const a of appts ?? []) byDate.set(a.date, [...(byDate.get(a.date) ?? []), a]);

  const c = doctorColor(userName);
  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <Coast className="absolute -left-24 top-20 h-[90%] w-[85%]" />
      <Header clinicDate={clinicDate} userName={userName} roleLabel="Doctor" />
      <main className="relative z-10 mx-auto max-w-3xl space-y-5 px-4 pb-10 sm:px-6">
        <div className="pop-in pt-4">
          <h1 className="text-5xl font-extrabold tracking-[-0.06em]">My schedule</h1>
          <p className="mt-2 inline-flex items-center gap-2">
            <span className="capsule px-4 py-1.5 text-sm" style={{ background: c.bg, color: c.fg }}>{hours || "Loading hours…"}</span>
            <span className="text-sm text-ink">Updates live</span>
          </p>
        </div>
        {appts === null && <p className="text-sm text-ink-soft">Loading…</p>}
        {appts && appts.length === 0 && <p className="pop-in rounded-[28px] bg-white p-6 text-ink-soft">No upcoming appointments.</p>}
        {[...byDate.entries()].map(([date, list], di) => (
          <section key={date} className="pop-in rounded-[28px] bg-white p-5" style={{ animationDelay: `${di * 80}ms` }}>
            <h2 className="mb-3 text-xl font-extrabold tracking-[-0.04em]">{shortDate(date)}</h2>
            <ul className="space-y-2">
              {list.map((a) => (
                <li key={a.id} className="flex items-center gap-4 rounded-3xl bg-water px-4 py-3">
                  <span className="capsule px-3 py-1 text-sm tabular-nums" style={{ background: c.bg, color: c.fg }}>{a.time}</span>
                  <span className="font-semibold">{a.patientName}</span>
                  {a.reason ? <span className="text-sm text-ink-soft">{a.reason}</span> : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
}
