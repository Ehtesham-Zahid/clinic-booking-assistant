"use client";
import { useEffect, useState } from "react";
import Header from "./Header";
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

  return (
    <div className="min-h-screen">
      <Header clinicDate={clinicDate} userName={userName} roleLabel="Doctor" />
      <main className="mx-auto max-w-3xl space-y-4 p-4">
        <div>
          <h1 className="text-xl font-semibold">My schedule</h1>
          <p className="text-sm text-slate-500">{hours}</p>
        </div>
        {appts === null && <p className="text-sm text-slate-500">Loading…</p>}
        {appts && appts.length === 0 && <p className="rounded-xl bg-white p-4 text-sm text-slate-500">No upcoming appointments.</p>}
        {[...byDate.entries()].map(([date, list]) => (
          <section key={date} className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="mb-2 font-semibold">{shortDate(date)}</h2>
            <ul className="divide-y divide-slate-100">
              {list.map((a) => (
                <li key={a.id} className="flex justify-between py-2 text-sm">
                  <span className="font-medium">{a.time}</span>
                  <span>
                    {a.patientName}
                    {a.reason ? <span className="text-slate-500"> · {a.reason}</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
}
