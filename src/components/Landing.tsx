"use client";
import { useEffect, useState } from "react";
import { Arrow, CountUp, DoctorDot, Magnet, Reveal, RotatingText, Spotlight, Tick, Wordmark, doctorColor, initials } from "./ui";

interface Doc {
  name: string;
  shortName: string;
  speciality: string;
  hours: string;
  days: number[];
  start: string;
  end: string;
}

const PHRASES = [
  "Friday same time kar do",
  "Book me with the dentist on Wednesday at 4",
  "kal subah Dr. Nadia free hain?",
  "Cancel my Thursday appointment",
  "Dr. Amna for my son on Tuesday",
  "parson busy hoon, aage kar do",
  "What's the earliest slot this week?",
  "Move it to next Monday, 11 baje",
];

const FAQ = [
  ["Do I need to learn anything?", "No. Type what you would say at the front desk, in English or Roman Urdu. Raabta understands \"kal\", \"parson\", \"same time\" and \"next Friday\"."],
  ["Can the AI book something by mistake?", "No. Raabta only proposes a change. Your appointment moves only when you press Confirm, and the server checks the slot again at that moment."],
  ["What if the slot I want is taken?", "Raabta tells you exactly why (booked, outside the doctor's hours, weekend, in the past) and offers the nearest free times instead."],
  ["Can two people get the same slot?", "No. The database refuses a second booking for the same doctor and time, even if two patients confirm in the same second."],
  ["Who sees my changes?", "You, the reception desk and your doctor. Reception sees every booking, move and cancel live, with a full history."],
  ["Is this for emergencies?", "No. If you describe an emergency, Raabta tells you to call 1122 straight away instead of booking."],
];

export default function Landing({ user, clinicDate, doctors }: { user: { name: string; home: string } | null; clinicDate: string; doctors: Doc[] }) {
  const cta = user ? { href: user.home, label: "Open my dashboard" } : { href: "/login", label: "Try the demo" };
  return (
    <div className="overflow-x-clip">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-transparent bg-ground/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-5 py-4 sm:px-8">
          <a href="#top" aria-label="Raabta home">
            <Wordmark sub={false} />
          </a>
          <nav className="ml-6 hidden items-center gap-6 text-sm font-semibold text-muted md:flex">
            <a href="#how" className="hover:text-ink">
              How it works
            </a>
            <a href="#safe" className="hover:text-ink">
              Guardrails
            </a>
            <a href="#doctors" className="hover:text-ink">
              Doctors
            </a>
            <a href="#clinic" className="hover:text-ink">
              For the clinic
            </a>
            <a href="#faq" className="hover:text-ink">
              FAQ
            </a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {!user && (
              <a href="/login" className="btn btn-chip hidden py-2 text-sm sm:inline-flex">
                Sign in
              </a>
            )}
            <a href={cta.href} className="btn btn-ink whitespace-nowrap px-4 py-2 text-sm">
              {cta.label}
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section id="top" className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-10 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-16">
        <div className="rise">
          <h1 className="text-[2.9rem] font-extrabold leading-[0.95] tracking-[-0.055em] sm:text-[4.2rem] xl:text-[4.6rem]">
            Book your doctor
            <br />
            <RotatingText className="whitespace-nowrap text-tomato" items={["the way you talk.", "in Roman Urdu.", "in one sentence.", "without a queue."]} />
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            Raabta is the appointment assistant for ShifaCare Family Clinic. Tell it what you need, it checks the real schedule, explains anything that won&apos;t work, and changes nothing until you press
            Confirm.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Magnet>
              <a href={cta.href} className="btn btn-ink px-6 py-3.5 text-base">
                {cta.label}
                <Arrow />
              </a>
            </Magnet>
            <a href="#how" className="btn btn-chip px-6 py-3.5 text-base">
              See how it works
            </a>
          </div>
          <p className="mt-5 text-sm text-muted">
            Eight demo accounts ready · password <code className="rounded bg-chip px-1.5 py-0.5 font-semibold text-ink">Demo123!</code>
          </p>
        </div>
        <div className="rise" style={{ animationDelay: "150ms" }}>
          <HeroDemo />
        </div>
      </section>

      {/* Phrase marquee */}
      <section aria-label="Things patients say" className="overflow-hidden bg-ink py-5 text-white">
        <div className="marquee flex w-max gap-3">
          {[...PHRASES, ...PHRASES].map((p, i) => (
            <span key={i} aria-hidden={i >= PHRASES.length} className="whitespace-nowrap rounded-full bg-white/10 px-5 py-2.5 font-display text-lg font-semibold">
              &ldquo;{p}&rdquo;
            </span>
          ))}
        </div>
      </section>

      {/* Numbers */}
      <section className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-5 py-16 sm:px-8 lg:grid-cols-4">
        {[
          { n: 3, s: "", t: "doctors on one shared week" },
          { n: 30, s: " min", t: "visits, on clean slot boundaries" },
          { n: 2, s: "", t: "languages: English and Roman Urdu" },
          { n: 1, s: " tap", t: "to confirm, and only then it's booked" },
        ].map((x, i) => (
          <Reveal key={x.t} delay={i * 80} className="rounded-[22px] bg-panel p-6">
            <div className="font-display text-5xl font-extrabold tracking-[-0.05em] sm:text-6xl">
              <CountUp to={x.n} suffix={x.s} />
            </div>
            <p className="mt-2 text-muted">{x.t}</p>
          </Reveal>
        ))}
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-12 sm:px-8 lg:py-20">
        <Reveal>
          <h2 className="max-w-3xl text-4xl font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-6xl">
            Three steps. <span className="text-tomato">The last one is yours.</span>
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-4 lg:grid-cols-3">
          <Reveal delay={0} className="flex flex-col rounded-[28px] bg-panel p-7">
            <Step n={1} title="Say it" body="Type it the way you'd say it. Dates like kal, parson, next Friday and same time all work." />
            <div className="mt-auto pt-8">
              <div className="ml-auto max-w-[85%] rounded-[18px] rounded-br-md bg-ink px-4 py-3 text-white">Mera Thursday wala appointment Friday same time kar do</div>
            </div>
          </Reveal>
          <Reveal delay={90} className="flex flex-col rounded-[28px] bg-panel p-7">
            <Step n={2} title="Raabta checks" body="It reads the real schedule: doctor hours, weekends, past times, and who is already booked." />
            <div className="mt-auto flex flex-col items-start gap-1.5 pt-8">
              {["Found your Thu 17 Dec 11:00 visit", "Checked Dr. Nadia on Fri 18 Dec", "11:00 is free"].map((s) => (
                <span key={s} className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm">
                  <span className="grid h-4 w-4 place-items-center rounded-full bg-amna">
                    <Tick className="h-2.5 w-2.5" />
                  </span>
                  {s}
                </span>
              ))}
            </div>
          </Reveal>
          <Reveal delay={180} className="flex flex-col rounded-[28px] bg-tomato p-7 text-white">
            <Step n={3} title="You confirm" body="A card shows exactly what will change. Nothing happens until you press Confirm." light />
            <div className="mt-auto pt-8">
              <div className="rounded-[20px] bg-white p-4 text-ink">
                <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Move · Dr. Nadia Rehman</div>
                <div className="mt-1 font-display text-xl font-extrabold tracking-[-0.03em]">Thu 17 → Fri 18, 11:00</div>
                <div className="mt-3 flex gap-2">
                  <span className="btn btn-ink flex-1 py-2 text-sm">Confirm</span>
                  <span className="btn btn-chip py-2 text-sm">Not now</span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Guardrails */}
      <section id="safe" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-12 sm:px-8 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <h2 className="text-4xl font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-6xl">
              Friendly in the chat.
              <br />
              <span className="text-tomato">Strict about the schedule.</span>
            </h2>
            <p className="mt-5 max-w-md text-lg text-muted">The AI talks. The clinic&apos;s rules decide. Every booking goes through the same checks, whether it comes from Raabta or the front desk.</p>
          </Reveal>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["Never double-books", "The database itself refuses a second patient in the same doctor's slot, even in a same-second race.", "#2f6be833"],
              ["Tells you why", "Weekend, outside hours, already taken, in the past: you always get the reason and the nearest free times.", "#ff8a5b44"],
              ["Roman Urdu welcome", "\"kal 4 baje\" and \"Friday kar do\" work, and Raabta replies in the language you used.", "#b8e07a66"],
              ["Confirm before change", "The AI can only propose. The change runs in one transaction, after a fresh check, when you confirm.", "#ffd16677"],
              ["Your data only", "Patients see and change only their own visits. The session decides who you are, never the chat.", "#2f6be833"],
              ["Emergencies go to 1122", "Chest pain or trouble breathing? Raabta skips booking and tells you to call 1122 now.", "#cf431c33"],
            ].map(([t, b, c], i) => (
              <Reveal key={t} delay={(i % 2) * 80}>
                <Spotlight color={c} className="h-full rounded-[22px] border border-line bg-white p-6">
                  <h3 className="text-xl font-bold tracking-[-0.02em]">{t}</h3>
                  <p className="mt-2 text-muted">{b}</p>
                </Spotlight>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Doctors */}
      <section id="doctors" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-12 sm:px-8 lg:py-20">
        <Reveal>
          <h2 className="text-4xl font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-6xl">
            Three doctors. <span className="text-tomato">One week wall.</span>
          </h2>
          <p className="mt-4 max-w-xl text-lg text-muted">Each doctor has a colour. You&apos;ll see the same colours on your week, so you can tell who is in on which day at a glance.</p>
        </Reveal>
        <div className="mt-10 grid gap-3 md:grid-cols-3">
          {doctors.map((d, i) => {
            const c = doctorColor(d.name);
            return (
              <Reveal key={d.name} delay={i * 90}>
                <div className="flex h-full min-h-72 flex-col rounded-[28px] p-6 transition-transform duration-300 hover:-translate-y-1" style={{ background: c.bg, color: c.fg }}>
                  <div className="grid h-14 w-14 place-items-center rounded-full bg-white font-display text-xl font-extrabold text-ink">{initials(d.name)}</div>
                  <div className="mt-auto pt-10">
                    <div className="font-display text-3xl font-extrabold tracking-[-0.035em]">{d.name}</div>
                    <div className="font-semibold opacity-90">{d.speciality}</div>
                    <div className="mt-4 flex gap-1.5" aria-label={`Works ${d.hours}`}>
                      {["M", "T", "W", "T", "F", "S", "S"].map((l, k) => {
                        const on = d.days.includes(k + 1);
                        return (
                          <span key={k} className={`grid h-8 w-8 place-items-center rounded-full text-xs font-bold ${on ? "bg-white text-ink" : "bg-black/10 opacity-70"}`}>
                            {l}
                          </span>
                        );
                      })}
                    </div>
                    <div className="mt-3 text-sm font-semibold opacity-90">
                      {d.start} – {d.end} · 30-minute visits
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
        <p className="mt-4 text-sm text-muted">The clinic is closed on Saturday and Sunday.</p>
      </section>

      {/* Roles */}
      <section id="clinic" className="scroll-mt-24 bg-panel">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
          <Reveal>
            <h2 className="max-w-3xl text-4xl font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-6xl">
              One booking. <span className="text-tomato">Three screens</span> that agree.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-3 lg:grid-cols-3">
            {[
              { t: "Patients", c: "bg-tomato text-white", b: ["Chat with Raabta in English or Roman Urdu", "See the week as a wall of colour blocks", "Confirm or cancel each change with one tap"] },
              { t: "Reception", c: "bg-ink text-white", b: ["Every appointment, filterable by doctor, date and status", "A live change log: who moved what, and when", "Day schedule with free and booked slots per doctor"] },
              { t: "Doctors", c: "bg-white", b: ["Your own upcoming patients, grouped by day", "Updates live as patients move visits", "Nothing to manage: Raabta and reception do the booking"] },
            ].map((r, i) => (
              <Reveal key={r.t} delay={i * 90}>
                <div className={`h-full rounded-[28px] p-7 ${r.c}`}>
                  <h3 className="text-3xl font-extrabold tracking-[-0.035em]">{r.t}</h3>
                  <ul className="mt-6 space-y-3">
                    {r.b.map((x) => (
                      <li key={x} className="flex gap-3">
                        <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-butter text-ink">
                          <Tick className="h-3 w-3" />
                        </span>
                        <span className="opacity-90">{x}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto grid max-w-7xl scroll-mt-24 gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:py-24">
        <Reveal>
          <h2 className="text-4xl font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-6xl">
            Questions, <span className="text-tomato">answered.</span>
          </h2>
          <p className="mt-4 text-lg text-muted">Anything else? Ask Raabta. It&apos;s the whole point.</p>
        </Reveal>
        <div className="space-y-2">
          {FAQ.map(([q, a], i) => (
            <Reveal key={q} delay={i * 50}>
              <details className="group rounded-[22px] bg-panel px-6 py-5 open:bg-white open:ring-1 open:ring-line">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-bold">
                  {q}
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-xl leading-none transition-transform duration-300 group-open:rotate-45 group-open:bg-butter" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="mt-3 text-muted">{a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-3 pb-3 sm:px-5 sm:pb-5">
        <div className="mx-auto max-w-7xl rounded-[36px] bg-tomato px-6 py-16 text-white sm:px-12 lg:py-20">
          <Reveal className="flex flex-wrap items-end justify-between gap-8">
            <div>
              <h2 className="text-5xl font-extrabold leading-[0.95] tracking-[-0.05em] sm:text-7xl">
                Your week is
                <br />
                waiting.
              </h2>
              <p className="mt-4 max-w-md text-lg text-white/90">Sign in as Bilal, try &ldquo;Friday same time kar do&rdquo;, and watch the wall update.</p>
            </div>
            <Magnet strength={0.3}>
              <a href={cta.href} className="btn btn-butter px-7 py-4 text-lg">
                {cta.label}
                <Arrow />
              </a>
            </Magnet>
          </Reveal>
        </div>
      </section>

      {/* Footer */}
      <footer className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-3 px-5 py-10 text-sm text-muted sm:px-8">
        <Wordmark size="sm" />
        <span>ShifaCare Family Clinic · Lahore</span>
        <span>Clinic date {clinicDate}</span>
        <span className="font-semibold text-ink">Emergency? Call 1122</span>
        <span className="ml-auto">Built at Infinity Hack &apos;26</span>
      </footer>
    </div>
  );
}

function Step({ n, title, body, light = false }: { n: number; title: string; body: string; light?: boolean }) {
  return (
    <>
      <span className={`grid h-11 w-11 place-items-center rounded-full font-display text-lg font-extrabold ${light ? "bg-butter text-ink" : "bg-ink text-white"}`}>{n}</span>
      <h3 className="mt-6 text-3xl font-extrabold tracking-[-0.035em]">{title}</h3>
      <p className={`mt-2 ${light ? "text-white/90" : "text-muted"}`}>{body}</p>
    </>
  );
}

/** A looping, scripted replay of the real product: a week wall plus the Raabta panel. */
function HeroDemo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return void setStep(4);
    const durations = [900, 1300, 1100, 1500, 2200, 2600];
    const t = setTimeout(() => setStep((s) => (s + 1) % durations.length), durations[step]);
    return () => clearTimeout(t);
  }, [step]);

  const moving = step >= 3 && step < 5;
  const moved = step === 5;
  const days = [
    { d: "Tue", n: 15, today: true, docs: ["amna", "nadia"] },
    { d: "Wed", n: 16, docs: ["nadia", "kashif"] },
    { d: "Thu", n: 17, docs: ["nadia", "amna"], mine: !moved },
    { d: "Fri", n: 18, docs: ["nadia", "kashif"], ghost: moving, mine: moved },
  ];
  const short: Record<string, string> = { nadia: "Dr. Nadia", kashif: "Dr. Kashif", amna: "Dr. Amna" };

  return (
    <div className="relative grid grid-cols-[1fr_1.05fr] overflow-hidden rounded-[32px] bg-white shadow-[0_40px_80px_-40px_#1e1b1855] ring-1 ring-line" aria-label="Animated preview of Raabta" role="img">
      <div className="p-4">
        <div className="font-display text-lg font-extrabold tracking-[-0.03em]">
          Your week, <span className="text-tomato">Bilal</span>.
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {days.map((x) => (
            <div key={x.n} className={`flex min-h-32 flex-col gap-1 rounded-[16px] p-2 ${x.today ? "bg-ink text-white" : "bg-panel"}`}>
              <div className="flex justify-between text-xs font-bold">
                {x.d}
                <span className={x.today ? "text-white/70" : "text-muted"}>{x.n}</span>
              </div>
              {x.docs.map((k) => {
                const c = doctorColor(k);
                return (
                  <span key={k} className="rounded-lg px-1.5 py-1 text-[10px] font-semibold" style={{ background: c.bg, color: c.fg }}>
                    {short[k]}
                  </span>
                );
              })}
              {x.mine && (
                <span key={`m${moved}`} className={`pop rounded-lg bg-white px-1.5 py-1 text-[10px] font-semibold text-ink ring-2 ring-nadia ${moving && x.n === 17 ? "line-through opacity-45" : ""} ${moved ? "flash" : ""}`}>
                  You · 11:00
                </span>
              )}
              {x.ghost && <span className="pop blk-ghost rounded-lg px-1.5 py-1 text-[10px] font-semibold text-nadia">You · 11:00?</span>}
            </div>
          ))}
        </div>
      </div>
      <div className="flex min-h-[340px] flex-col gap-2 bg-tomato p-4 text-[12.5px] text-white">
        <div className="flex items-center gap-2 pb-1">
          <span className={`h-6 w-6 rounded-full bg-butter ${step === 2 ? "pulse" : ""}`} />
          <span className="font-display text-base font-extrabold">Raabta</span>
        </div>
        {step >= 1 && <div className="pop max-w-[90%] self-end rounded-[14px] rounded-br-sm bg-ink px-3 py-2">Thursday wala appointment Friday same time kar do</div>}
        {step === 2 && (
          <span className="pop typing inline-flex w-fit gap-1 rounded-full bg-white px-3 py-2 text-tomato">
            <span />
            <span />
            <span />
          </span>
        )}
        {step >= 3 && (
          <>
            <span className="pop inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px]">
              <Tick className="h-3 w-3" /> Checked Dr. Nadia, Fri 18 Dec
            </span>
            <div className="pop max-w-[92%] rounded-[14px] rounded-bl-sm bg-white px-3 py-2 text-ink">Friday 11:00 khali hai. Confirm karein?</div>
          </>
        )}
        {step >= 4 && (
          <div className="pop rounded-[16px] bg-white p-3 text-ink">
            <div className="flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-[0.08em] text-muted">
              <DoctorDot name="nadia" size={6} /> Move · Dr. Nadia
            </div>
            <div className="font-display text-[15px] font-extrabold">Thu 17 → Fri 18, 11:00</div>
            {step === 4 ? (
              <div className="mt-2 flex gap-1.5">
                <span className="flex-1 rounded-full bg-ink py-1.5 text-center text-[11px] font-semibold text-white">Confirm</span>
                <span className="rounded-full bg-chip px-3 py-1.5 text-[11px] font-semibold">Not now</span>
              </div>
            ) : (
              <div className="mt-1 flex justify-end">
                <span className="stamp-in rounded-full border-2 border-[#3f6212] px-2 text-[10px] font-extrabold uppercase tracking-widest text-[#3f6212]">Done</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
