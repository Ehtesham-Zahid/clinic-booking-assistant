"use client";
import { useState } from "react";
import { Coast, Wordmark } from "./ui";

const DEMO = [
  { email: "bilal@shifacare.example", label: "Bilal", role: "patient", bg: "bg-sky text-white" },
  { email: "usama@shifacare.example", label: "Usama", role: "patient", bg: "bg-sky text-white" },
  { email: "rabia@shifacare.example", label: "Rabia", role: "patient", bg: "bg-sky text-white" },
  { email: "hira@shifacare.example", label: "Hira", role: "patient", bg: "bg-sky text-white" },
  { email: "reception@shifacare.example", label: "Reception", role: "desk", bg: "bg-sun" },
  { email: "nadia@shifacare.example", label: "Dr. Nadia", role: "doctor", bg: "bg-lilac" },
  { email: "kashif@shifacare.example", label: "Dr. Kashif", role: "doctor", bg: "bg-lilac" },
  { email: "amna@shifacare.example", label: "Dr. Amna", role: "doctor", bg: "bg-lilac" },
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
    <main className="relative grid min-h-screen overflow-hidden lg:grid-cols-[1.1fr_1fr]">
      <Coast className="absolute -left-24 top-0 h-full w-[70%] max-lg:hidden" />
      <section className="relative z-10 hidden flex-col justify-between p-12 lg:flex">
        <Wordmark size="lg" />
        <div className="max-w-md pop-in">
          <h1 className="text-6xl font-extrabold leading-[0.95] tracking-[-0.06em]">
            Book your doctor the way you talk.
          </h1>
          <p className="mt-5 text-lg text-ink">
            English or Roman Urdu, &ldquo;kal&rdquo; or &ldquo;next Friday&rdquo;. Raabta checks the real schedule, tells you why a slot won&apos;t work, and changes nothing until you confirm.
          </p>
          <div className="mt-6 flex flex-wrap gap-2 text-sm">
            <span className="capsule bg-sky px-4 py-2 text-white">Dr. Nadia · GP</span>
            <span className="capsule bg-coral px-4 py-2">Dr. Kashif · Dentist</span>
            <span className="capsule bg-lilac px-4 py-2">Dr. Amna · Paediatrician</span>
          </div>
        </div>
        <p className="text-sm text-ink-soft">Clinic date {clinicDate} · Emergency? Call 1122</p>
      </section>

      <section className="relative z-10 flex items-center justify-center p-4 sm:p-8">
        <div className="pop-in w-full max-w-md rounded-[32px] bg-white p-8 shadow-[0_20px_60px_-20px_#2c2e2a40]">
          <div className="mb-6 lg:hidden">
            <Wordmark />
          </div>
          <h2 className="text-3xl font-extrabold tracking-[-0.04em]">Sign in</h2>
          <p className="mt-1 text-sm text-ink-soft">Patients, reception and doctors all sign in here.</p>
          <form onSubmit={submit} className="mt-6 space-y-3">
            <label className="block">
              <span className="mb-1 block pl-4 text-sm font-semibold">Email</span>
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required autoComplete="username" className="field bg-water" />
            </label>
            <label className="block">
              <span className="mb-1 block pl-4 text-sm font-semibold">Password</span>
              <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required autoComplete="current-password" className="field bg-water" />
            </label>
            {error && <p className="pop-in rounded-3xl bg-coral/20 px-4 py-2.5 text-sm font-medium">{error}</p>}
            <button disabled={busy} className="go w-full justify-center py-3 text-base">
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <div className="mt-7">
            <p className="mb-2 text-sm font-semibold">
              Demo accounts <span className="font-normal text-ink-soft">(password Demo123!)</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO.map((d, i) => (
                <button
                  key={d.email}
                  type="button"
                  onClick={() => {
                    setEmail(d.email);
                    setPassword("Demo123!");
                  }}
                  style={{ animationDelay: `${120 + i * 40}ms` }}
                  className={`capsule pop-in px-3.5 py-1.5 text-sm hover:-translate-y-0.5 ${d.bg} ${email === d.email ? "ring-2 ring-ink ring-offset-2" : ""}`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
