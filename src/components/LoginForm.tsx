"use client";
import { useState } from "react";

const DEMO = [
  { email: "bilal@shifacare.example", label: "Bilal (patient)" },
  { email: "usama@shifacare.example", label: "Usama (patient)" },
  { email: "rabia@shifacare.example", label: "Rabia (patient)" },
  { email: "hira@shifacare.example", label: "Hira (patient)" },
  { email: "reception@shifacare.example", label: "Reception" },
  { email: "nadia@shifacare.example", label: "Dr. Nadia" },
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
    <main className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-teal-600 text-lg font-bold text-white">S</div>
          <div>
            <h1 className="text-xl font-semibold">ShifaCare Family Clinic</h1>
            <p className="text-sm text-slate-500">Clinic date: {clinicDate}</p>
          </div>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="text-sm font-medium">Email</span>
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required autoComplete="username"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100" />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Password</span>
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required autoComplete="current-password"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100" />
          </label>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button disabled={busy} className="w-full rounded-lg bg-teal-600 py-2.5 font-medium text-white hover:bg-teal-700 disabled:opacity-60">
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <div className="mt-6">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Demo accounts (password Demo123!)</p>
          <div className="flex flex-wrap gap-2">
            {DEMO.map((d) => (
              <button key={d.email} type="button" onClick={() => { setEmail(d.email); setPassword("Demo123!"); }}
                className="rounded-full border border-slate-300 px-3 py-1 text-xs hover:border-teal-600 hover:text-teal-700">
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
