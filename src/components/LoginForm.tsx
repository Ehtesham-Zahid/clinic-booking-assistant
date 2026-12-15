"use client";
import Link from "next/link";
import { useState } from "react";
import { Arrow, BlurWords, Tick, Wordmark } from "./ui";

const DEMO = [
  { email: "bilal@shifacare.example", label: "Bilal", group: "Patients" },
  { email: "usama@shifacare.example", label: "Usama", group: "Patients" },
  { email: "rabia@shifacare.example", label: "Rabia", group: "Patients" },
  { email: "hira@shifacare.example", label: "Hira", group: "Patients" },
  { email: "reception@shifacare.example", label: "Reception desk", group: "Clinic" },
  { email: "nadia@shifacare.example", label: "Dr. Nadia", group: "Clinic" },
  { email: "kashif@shifacare.example", label: "Dr. Kashif", group: "Clinic" },
  { email: "amna@shifacare.example", label: "Dr. Amna", group: "Clinic" },
];

export default function LoginForm({ clinicDate }: { clinicDate: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");
      window.location.href = data.redirect;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1fr_540px]">
      <section className="flex flex-col px-5 py-6 sm:px-10 lg:py-8">
        <Link href="/" aria-label="Raabta home" className="w-fit">
          <Wordmark />
        </Link>
        <div className="my-auto max-w-md py-10">
          <h1 className="rise text-5xl font-extrabold leading-[0.95] tracking-[-0.05em] sm:text-6xl">
            Welcome <span className="text-tomato">back</span>.
          </h1>
          <p className="rise mt-3 text-muted" style={{ animationDelay: "60ms" }}>
            Patients, reception and doctors all sign in here.
          </p>
          <form onSubmit={submit} className="rise mt-8 space-y-4" style={{ animationDelay: "120ms" }}>
            <label className="block">
              <span className="mb-1.5 block pl-1 text-sm font-semibold">Email</span>
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required autoComplete="username" className="field" placeholder="you@shifacare.example" />
            </label>
            <label className="block">
              <span className="mb-1.5 block pl-1 text-sm font-semibold">Password</span>
              <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required autoComplete="current-password" className="field" />
            </label>
            {error && (
              <p role="alert" className="pop rounded-[18px] bg-tomato-soft px-4 py-2.5 text-sm font-medium text-ink">
                {error}
              </p>
            )}
            <button disabled={busy} className="btn btn-ink w-full py-3.5 text-base">
              {busy ? "Signing in…" : "Sign in"}
              {!busy && <Arrow />}
            </button>
          </form>

          <div className="rise mt-9" style={{ animationDelay: "180ms" }}>
            <p className="text-sm font-semibold">
              Demo accounts <span className="font-normal text-muted">· tap one, then Sign in · password Demo123!</span>
            </p>
            {["Patients", "Clinic"].map((g) => (
              <div key={g} className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="w-16 text-xs text-muted">{g}</span>
                {DEMO.filter((d) => d.group === g).map((d) => {
                  const on = email === d.email;
                  return (
                    <button
                      key={d.email}
                      type="button"
                      onClick={() => {
                        setEmail(d.email);
                        setPassword("Demo123!");
                      }}
                      aria-pressed={on}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${on ? "bg-ink text-white" : "bg-chip hover:bg-line"}`}
                    >
                      {on && <Tick className="h-3 w-3" />}
                      {d.label}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <p className="text-sm text-muted">
          Clinic date {clinicDate} · <b className="text-ink">Emergency? Call 1122</b>
        </p>
      </section>

      <aside className="relative hidden flex-col justify-between overflow-hidden rounded-l-[36px] bg-tomato p-10 text-white lg:flex">
        <h2 className="text-5xl font-extrabold leading-[0.95] tracking-[-0.05em]">
          Book your doctor
          <br />
          the way you talk.
        </h2>
        <div className="flex flex-col gap-3 text-[15px]">
          <div className="pop max-w-[85%] self-end rounded-[20px] rounded-br-md bg-ink px-4 py-3" style={{ animationDelay: "300ms" }}>
            Book me with the dentist on Wednesday at 4
          </div>
          <span className="pop inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-[13px]" style={{ animationDelay: "800ms" }}>
            <Tick /> Checked Dr. Kashif on Wed 16 Dec
          </span>
          <div className="pop max-w-[90%] rounded-[20px] rounded-bl-md bg-white px-4 py-3 text-ink" style={{ animationDelay: "1200ms" }}>
            <BlurWords text="16:00 with Dr. Kashif is free. Press Confirm and it's yours." animate delay={1300} />
          </div>
          <div className="pop rounded-[22px] bg-white p-4 text-ink" style={{ animationDelay: "2100ms" }}>
            <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Book · Dr. Kashif Mir</div>
            <div className="mt-1 font-display text-2xl font-extrabold tracking-[-0.03em]">Wed 16 Dec, 16:00</div>
            <div className="mt-3 flex gap-2">
              <span className="btn btn-ink flex-1 py-2.5">Confirm</span>
              <span className="btn btn-chip py-2.5">Not now</span>
            </div>
          </div>
        </div>
        <p className="text-sm text-white/90">Nothing changes until you press Confirm.</p>
      </aside>
    </main>
  );
}
