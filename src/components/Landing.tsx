"use client";
import { useEffect, useRef, useState } from "react";
import { Arrow, BlurWords, CountUp, DoctorDot, Magnet, Reveal, RotatingText, Spotlight, Tick, Wordmark, doctorColor, initials } from "./ui";
import { ClickSpark, DecryptedText, ScrollVelocity, SplitText, TiltCard, celebrate } from "./fx";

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
      <ClickSpark />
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
            <a href="#play" className="hover:text-ink">
              Try it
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

      {/* Hero: the sentence is the interface */}
      <section id="top" className="relative isolate overflow-hidden">
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-6 right-4 -z-10 hidden select-none font-urdu text-[13rem] leading-[1.6] text-panel lg:block"
        >
          رابطہ
        </span>
        <div className="mx-auto flex max-w-7xl flex-col px-5 pb-14 pt-10 sm:px-8 lg:min-h-[calc(100dvh-4.5rem)] lg:pb-12 lg:pt-14">
          <div className="grid gap-10 lg:grid-cols-[1fr_360px] lg:items-start">
            <div className="rise">
            <h1 className="text-[2.6rem] font-extrabold leading-[0.95] tracking-[-0.055em] sm:text-[3.6rem]">
              Book your doctor
              <br />
              <span className="text-tomato">the way you talk.</span>
            </h1>
            <div className="mt-5 max-w-md">
              <p className="leading-relaxed text-muted">Type it like you&apos;d text a friend. Raabta reads it, checks the real schedule, and changes nothing until you confirm.</p>
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Magnet>
                  <a href={cta.href} className="btn btn-ink px-5 py-3">
                    {cta.label}
                    <Arrow />
                  </a>
                </Magnet>
                <a href="#play" className="btn btn-chip px-5 py-3">
                  Try to break it
                </a>
              </div>
            </div>
            </div>
            <LiveFeed />
          </div>
          <HeroSentence />
        </div>
      </section>

      {/* Phrase marquee */}
      <section aria-label="Things patients say" className="space-y-3 bg-ink py-6 text-white">
        <ScrollVelocity items={PHRASES.slice(0, 4).map((p) => `“${p}”`)} />
        <ScrollVelocity items={PHRASES.slice(4).map((p) => `“${p}”`)} direction={-1} />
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
            <SplitText text="Three steps." /> <SplitText className="text-tomato" text="The last one is yours." delay={150} />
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

      {/* Playground */}
      <section id="play" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-12 sm:px-8 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 className="max-w-3xl text-4xl font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-6xl">
              <SplitText text="Go on," /> <SplitText className="text-tomato" text="try to break it." delay={120} />
            </h2>
            <p className="mt-4 max-w-xl text-lg text-muted">Drag your appointment anywhere on the week, or tap a day. Raabta&apos;s real rules answer back. Can you find all six?</p>
          </div>
        </div>
        <Reveal className="mt-10">
          <Playground />
        </Reveal>
      </section>

      {/* Languages */}
      <section className="bg-panel">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:py-24">
          <div>
            <h2 className="text-4xl font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-6xl">
              <SplitText text="Speaks the way" /> <SplitText className="text-tomato" text="your family does." delay={150} />
            </h2>
            <p className="mt-4 max-w-md text-lg text-muted">English, Roman Urdu, or both in one sentence. Raabta answers in the language you used.</p>
            <div className="mt-8 inline-flex items-baseline gap-3 rounded-[22px] bg-white px-5 py-4">
              <span className="font-urdu text-3xl text-tomato" lang="ur" dir="rtl">
                رابطہ
              </span>
              <span className="text-muted">
                <b className="text-ink">raabta</b> · noun · connection, keeping in touch
              </span>
            </div>
          </div>
          <LanguageSwitch />
        </div>
      </section>

      {/* Guardrails */}
      <section id="safe" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-12 sm:px-8 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <h2 className="text-4xl font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-6xl">
              <SplitText text="Friendly in the chat." />
              <br />
              <SplitText className="text-tomato" text="Strict about the schedule." delay={200} />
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
            <SplitText text="Three doctors." /> <SplitText className="text-tomato" text="One week wall." delay={150} />
          </h2>
          <p className="mt-4 max-w-xl text-lg text-muted">Each doctor has a colour. You&apos;ll see the same colours on your week, so you can tell who is in on which day at a glance.</p>
        </Reveal>
        <div className="mt-10 grid gap-3 md:grid-cols-3">
          {doctors.map((d, i) => {
            const c = doctorColor(d.name);
            return (
              <Reveal key={d.name} delay={i * 90}>
                <TiltCard className="flex h-full min-h-72 flex-col rounded-[28px] p-6" style={{ background: c.bg, color: c.fg }}>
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
                </TiltCard>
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
              <SplitText text="One booking." /> <SplitText className="text-tomato" text="Three screens" delay={120} /> <SplitText text="that agree." delay={260} />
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
            <SplitText text="Questions," /> <SplitText className="text-tomato" text="answered." delay={120} />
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
                <SplitText text="Your week is" />
                <br />
                <SplitText text="waiting." delay={180} />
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

/** Top-right of the hero: what Raabta has been doing at the clinic today, one new line every couple of seconds. */
const FEED: { who: string; what: string; tone: string }[] = [
  { who: "Bilal", what: "moved Thu → Fri, 11:00", tone: "#2f6be8" },
  { who: "Hira", what: "booked Dr. Amna, Thu 12:30", tone: "#b8e07a" },
  { who: "Usama", what: "asked for Saturday, took Mon 10:00", tone: "#cf431c" },
  { who: "Rabia", what: "booked Dr. Kashif, Wed 16:30", tone: "#ff8a5b" },
  { who: "Dr. Nadia", what: "has 12:00 free again", tone: "#2f6be8" },
  { who: "Hira", what: "cancelled Fri 15:00", tone: "#ffd166" },
];
function LiveFeed() {
  const [n, setN] = useState(3);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setN((x) => x + 1), 2200);
    return () => clearInterval(t);
  }, []);
  const rows = [0, 1, 2].map((k) => n - k);
  return (
    <div className="rise hidden rounded-[26px] bg-white p-4 shadow-[0_30px_60px_-40px_#1e1b18aa] ring-1 ring-line lg:block" style={{ animationDelay: "160ms" }} aria-hidden>
      <div className="flex items-center justify-between px-1 pb-3">
        <span className="font-display text-base font-bold tracking-[-0.02em]">Today at ShifaCare</span>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-muted">
          <span className="pulse h-2 w-2 rounded-full bg-tomato" />
          live
        </span>
      </div>
      <div className="space-y-1.5">
        {rows.map((id, k) => {
          const f = FEED[id % FEED.length];
          return (
            <div
              key={id}
              className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-[opacity,background-color] duration-500 ${k === 0 ? "rise bg-chip" : "bg-transparent"} ${k === 2 ? "opacity-45" : ""}`}
            >
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: f.tone }} />
              <span className="min-w-0 flex-1 truncate text-sm">
                <b className="font-semibold">{f.who}</b> <span className="text-muted">{f.what}</span>
              </span>
              <span className="shrink-0 text-xs text-muted">{k === 0 ? "now" : `${k * 2}m`}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-line px-1 pt-3 text-xs text-muted">
        <span>Every change confirmed by the patient</span>
        <Tick className="h-4 w-4 text-ink" />
      </div>
    </div>
  );
}

/* ---------------- Hero: a sentence types itself, gets read, and becomes a booking ---------------- */
type Mark = { label: string; bg: string; fg: string; hl: string };
const M = {
  nadia: { label: "", bg: "#2f6be8", fg: "#fff", hl: "rgba(47,107,232,.22)" },
  kashif: { label: "", bg: "#ff8a5b", fg: "#1e1b18", hl: "rgba(255,138,91,.38)" },
  amna: { label: "", bg: "#b8e07a", fg: "#1e1b18", hl: "rgba(184,224,122,.6)" },
  butter: { label: "", bg: "#ffd166", fg: "#1e1b18", hl: "rgba(255,209,102,.6)" },
};
const mk = (k: keyof typeof M, label: string): Mark => ({ ...M[k], label });
type Line = {
  lang: string;
  words: { t: string; m?: Mark }[];
  reply: string;
  verb: string;
  doc: "nadia" | "kashif" | "amna";
  card: [string, string?];
  button: string;
};
const LINES: Line[] = [
  {
    lang: "Roman Urdu",
    words: [{ t: "Thursday", m: mk("nadia", "your visit · Thu 17") }, { t: "wala" }, { t: "appointment" }, { t: "Friday", m: mk("butter", "new day · Fri 18") }, { t: "same time", m: mk("amna", "11:00") }, { t: "kar" }, { t: "do" }],
    reply: "Friday 11:00 khali hai. Confirm karein?",
    verb: "Move · Dr. Nadia",
    doc: "nadia",
    card: ["Thu 17, 11:00", "Fri 18, 11:00"],
    button: "Confirm",
  },
  {
    lang: "English",
    words: [{ t: "Book" }, { t: "me" }, { t: "with" }, { t: "the" }, { t: "dentist", m: mk("kashif", "Dr. Kashif") }, { t: "on" }, { t: "Wednesday", m: mk("butter", "Wed 16") }, { t: "at 4", m: mk("amna", "16:00 · free") }],
    reply: "16:00 with Dr. Kashif is free. Book it?",
    verb: "Book · Dr. Kashif",
    doc: "kashif",
    card: ["Wed 16, 16:00"],
    button: "Confirm",
  },
  {
    lang: "Mixed",
    words: [{ t: "Kal", m: mk("butter", "Wed 16") }, { t: "subah", m: mk("amna", "morning") }, { t: "Dr. Amna", m: mk("nadia", "not in on Wednesdays") }, { t: "free" }, { t: "hain?" }],
    reply: "Dr. Amna Wednesday ko nahi hoti. Thursday 11:00 free hai?",
    verb: "Book · Dr. Amna",
    doc: "amna",
    card: ["Thu 17, 11:00"],
    button: "Book Thursday",
  },
];
type HPhase = "type" | "read" | "answer" | "press" | "done" | "out";

function HeroSentence() {
  const [li, setLi] = useState(0);
  const [phase, setPhase] = useState<HPhase>("type");
  const [chars, setChars] = useState(0);
  const [marks, setMarks] = useState(0);
  const btn = useRef<HTMLSpanElement>(null);
  const line = LINES[li];
  const text = line.words.map((w) => w.t).join(" ");
  const marked = line.words.filter((w) => w.m).length;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setChars(LINES[0].words.map((w) => w.t).join(" ").length);
      setMarks(9);
      setPhase("answer");
      return;
    }
    let t: ReturnType<typeof setTimeout>;
    if (phase === "type") t = chars < text.length ? setTimeout(() => setChars((c) => c + 1), 20 + Math.random() * 22) : setTimeout(() => setPhase("read"), 220);
    else if (phase === "read") t = marks < marked ? setTimeout(() => setMarks((m) => m + 1), 280) : setTimeout(() => setPhase("answer"), 200);
    else if (phase === "answer") t = setTimeout(() => setPhase("press"), 1400);
    else if (phase === "press") t = setTimeout(() => {
      setPhase("done");
      celebrate(btn.current);
    }, 260);
    else if (phase === "done") t = setTimeout(() => setPhase("out"), 1300);
    else t = setTimeout(() => {
      setLi((i) => (i + 1) % LINES.length);
      setChars(0);
      setMarks(0);
      setPhase("type");
    }, 300);
    return () => clearTimeout(t);
  }, [phase, chars, marks, text.length, marked]);

  const jump = (i: number) => {
    setLi(i);
    setChars(0);
    setMarks(0);
    setPhase("type");
  };

  // render the typed sentence word by word
  let left = chars;
  let markNo = 0;
  const answered = phase === "answer" || phase === "press" || phase === "done";
  const c = doctorColor(line.doc);

  return (
    <div className={`mt-12 flex flex-1 flex-col transition-opacity duration-300 lg:mt-0 lg:justify-center ${phase === "out" ? "opacity-0" : "opacity-100"}`}>
      <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Language">
        {LINES.map((l, i) => (
          <button
            key={l.lang}
            role="tab"
            aria-selected={i === li}
            onClick={() => jump(i)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${i === li ? "bg-ink text-white" : "bg-chip text-muted hover:text-ink"}`}
          >
            {l.lang}
          </button>
        ))}
        <span className="ml-2 hidden text-sm text-muted sm:inline">a patient types:</span>
      </div>

      <p className="mt-7 min-h-[2.4em] font-display text-[2.3rem] font-extrabold leading-[1.5] tracking-[-0.045em] sm:text-[3.4rem] xl:text-[4.4rem]" aria-label={text}>
        <span aria-hidden>
          {line.words.map((w, i) => {
            const shown = w.t.slice(0, Math.max(0, left));
            left -= w.t.length + 1;
            if (!shown) return null;
            const on = !!w.m && markNo++ < marks;
            return (
              <span key={`${li}-${i}`}>
                <span className="relative inline-block whitespace-nowrap">
                  {on && (
                    <span className="hl absolute -inset-x-[0.08em] bottom-[0.12em] -z-10 h-[0.42em] -rotate-1 rounded-[0.12em]" style={{ background: w.m!.hl }} />
                  )}
                  {on && (
                    <span
                      className="pop absolute bottom-[88%] left-0 whitespace-nowrap rounded-full px-2.5 py-1 font-sans text-[11px] font-bold tracking-normal shadow-[0_8px_18px_-12px_#1e1b18] sm:text-[13px]"
                      style={{ background: w.m!.bg, color: w.m!.fg }}
                    >
                      {w.m!.label}
                    </span>
                  )}
                  {shown}
                </span>{" "}
              </span>
            );
          })}
          {phase === "type" && <span className="caret ml-1 inline-block h-[0.8em] w-[0.08em] translate-y-[0.08em] rounded-full bg-tomato" />}
        </span>
      </p>

      <div className={`mt-6 flex flex-col gap-4 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] sm:flex-row sm:items-center ${answered ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}>
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-tomato">
            <span className="h-4 w-4 rounded-full bg-butter" />
          </span>
          <span className="max-w-xs text-[15px] font-medium leading-snug">{answered && <BlurWords key={li} text={line.reply} animate step={14} />}</span>
        </div>
        <div className="flex flex-wrap items-center gap-4 rounded-[22px] bg-white py-3 pl-5 pr-3 shadow-[0_24px_50px_-30px_#1e1b1899] ring-1 ring-line sm:ml-auto">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
              <span className="h-2 w-2 rounded-full" style={{ background: c.bg }} />
              {line.verb}
            </div>
            <div className="flex items-center gap-2 font-display text-xl font-extrabold tracking-[-0.03em]">
              {line.card[1] ? (
                <>
                  <span className="text-muted line-through decoration-2">{line.card[0]}</span>
                  <Arrow className="h-4 w-4 text-tomato" />
                  <span>{line.card[1]}</span>
                </>
              ) : (
                line.card[0]
              )}
            </div>
          </div>
          <span
            ref={btn}
            className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-bold transition-all duration-200 ${
              phase === "done" ? "bg-amna text-ink" : phase === "press" ? "scale-90 bg-ink text-white" : "pulse bg-ink text-white"
            }`}
          >
            {phase === "done" ? (
              <>
                <Tick className="h-4 w-4" /> Booked
              </>
            ) : (
              line.button
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Playground: drag the appointment, meet the rules ---------------- */
type Rule = "past" | "weekend" | "hours" | "boundary" | "taken" | "confirmed";
const RULES: { k: Rule; label: string }[] = [
  { k: "past", label: "In the past" },
  { k: "weekend", label: "Weekend" },
  { k: "hours", label: "Outside hours" },
  { k: "boundary", label: "Odd time" },
  { k: "taken", label: "Already taken" },
  { k: "confirmed", label: "Confirmed move" },
];
const PDAYS = [
  { n: 14, wd: "Mon", long: "Monday 14", past: true },
  { n: 15, wd: "Tue", long: "Tuesday 15", today: true },
  { n: 16, wd: "Wed", long: "Wednesday 16" },
  { n: 17, wd: "Thu", long: "Thursday 17" },
  { n: 18, wd: "Fri", long: "Friday 18" },
  { n: 19, wd: "Sat", long: "Saturday 19", closed: true },
  { n: 20, wd: "Sun", long: "Sunday 20", closed: true },
];
const TIMES = ["09:30", "11:00", "12:15"];

function Playground() {
  const [at, setAt] = useState({ day: 17, time: "11:00" });
  const [time, setTime] = useState("11:00");
  const [over, setOver] = useState<number | null>(null);
  const [proposal, setProposal] = useState<{ day: number; time: string } | null>(null);
  const [msg, setMsg] = useState<{ text: string; tone: "idle" | "no" | "ok" | "done"; id: number }>({ text: "Drag the white “You” block to another day. Pick a time first if you like.", tone: "idle", id: 0 });
  const [found, setFound] = useState<Set<Rule>>(new Set());
  const [bump, setBump] = useState<{ day: number; id: number } | null>(null);
  const badgeRef = useRef<HTMLDivElement>(null);

  const say = (text: string, tone: "no" | "ok" | "done") => setMsg((m) => ({ text, tone, id: m.id + 1 }));
  const hit = (r: Rule) =>
    setFound((f) => {
      if (f.has(r)) return f;
      const n = new Set(f).add(r);
      if (n.size === RULES.length) setTimeout(() => celebrate(badgeRef.current), 200);
      return n;
    });

  const attempt = (day: number) => {
    const d = PDAYS.find((x) => x.n === day)!;
    setProposal(null);
    const no = (rule: Rule, text: string) => {
      hit(rule);
      say(text, "no");
      setBump({ day, id: Date.now() });
    };
    if (day === at.day && time === at.time) return say("It's already there. Try another day, or change the time.", "no");
    if (d.past) return no("past", `${d.long} December is in the past. I can only book from today onwards.`);
    if (d.closed) return no("weekend", `The clinic is closed on ${d.wd === "Sat" ? "Saturdays" : "Sundays"}. Dr. Nadia is back on Monday at 10:00.`);
    if (time === "09:30") return no("hours", "Dr. Nadia sees patients from 10:00 to 13:00, so 09:30 is too early. 10:00 is the first slot.");
    if (time === "12:15") return no("boundary", "Visits start on the hour or the half hour. 12:00 or 12:30 would work.");
    if (day === 16 && time === "11:00") return no("taken", "11:00 on Wednesday 16 is already booked by another patient. 10:30 and 11:30 are free.");
    setProposal({ day, time });
    say(`${d.long} December at ${time} is free with Dr. Nadia. Shall I move it?`, "ok");
  };

  const confirm = () => {
    if (!proposal) return;
    setAt(proposal);
    setProposal(null);
    hit("confirmed");
    say("Done! Your visit is moved. Reception can already see it.", "done");
  };

  const reset = () => {
    setAt({ day: 17, time: "11:00" });
    setTime("11:00");
    setProposal(null);
    setFound(new Set());
    setMsg({ text: "Fresh start. Drag the white “You” block somewhere.", tone: "idle", id: msg.id + 1 });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
      <div className="rounded-[28px] border border-line bg-white p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">Time</span>
          {TIMES.map((t) => (
            <button key={t} onClick={() => setTime(t)} aria-pressed={time === t} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold tabular-nums transition-colors ${time === t ? "bg-ink text-white" : "bg-chip hover:bg-line"}`}>
              {t}
            </button>
          ))}
          <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-muted">
            <DoctorDot name="nadia" size={9} /> Dr. Nadia · Mon–Fri 10:00–13:00
          </span>
        </div>
        <div className="-mx-1 overflow-x-auto px-1 pb-1">
          <div className="grid min-w-[620px] grid-cols-7 gap-2">
            {PDAYS.map((d) => {
              const mine = at.day === d.n;
              const ghost = proposal?.day === d.n;
              return (
                <div
                  key={`${d.n}-${bump?.day === d.n ? bump.id : 0}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Move to ${d.long} at ${time}`}
                  onClick={() => attempt(d.n)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), attempt(d.n))}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOver(d.n);
                  }}
                  onDragLeave={() => setOver((o) => (o === d.n ? null : o))}
                  onDrop={(e) => {
                    e.preventDefault();
                    setOver(null);
                    attempt(d.n);
                  }}
                  className={`flex min-h-48 cursor-pointer flex-col gap-1.5 rounded-[18px] p-2 transition-[transform,box-shadow] duration-200 ${d.today ? "bg-ink text-white" : d.closed ? "day-closed" : "bg-panel"} ${d.past ? "opacity-55" : ""} ${over === d.n ? "-translate-y-1 shadow-[0_0_0_3px_#ffd166]" : "hover:-translate-y-0.5"} ${bump?.day === d.n ? "shake" : ""}`}
                >
                  <div className="flex justify-between px-0.5 text-sm font-bold">
                    {d.wd}
                    <span className={d.today ? "text-white/70" : "text-muted"}>{d.n}</span>
                  </div>
                  {!d.closed && <span className="blk bg-nadia text-[11px] text-white">Dr. Nadia</span>}
                  {d.n === 16 && <span className="blk bg-white/70 text-[11px] text-muted">11:00 booked</span>}
                  {mine && (
                    <div
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", "visit");
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="blk cursor-grab bg-white text-[11px] text-ink ring-2 ring-nadia active:cursor-grabbing"
                      title="Drag me"
                    >
                      You · {at.time}
                      <span className="block font-medium text-muted">drag me</span>
                    </div>
                  )}
                  {ghost && (
                    <span className="blk blk-ghost pop text-[11px] text-nadia">
                      You · {proposal!.time}?
                    </span>
                  )}
                  <span className={`mt-auto text-[10.5px] ${d.today ? "text-white/70" : "text-muted"}`}>{d.closed ? "Closed" : d.past ? "Past" : d.today ? "Today" : ""}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-[28px] bg-tomato p-5 text-white">
        <div className="flex items-center gap-2">
          <span className={`h-7 w-7 rounded-full bg-butter ${msg.tone === "ok" ? "pulse" : ""}`} />
          <span className="font-display text-xl font-extrabold">Raabta</span>
        </div>
        <div key={msg.id} className={`pop rounded-[18px] rounded-bl-md bg-white px-4 py-3 leading-relaxed text-ink ${msg.tone === "no" ? "ring-4 ring-butter" : ""}`}>
          <BlurWords text={msg.text} animate={msg.id > 0} step={22} />
        </div>
        {proposal && (
          <div className="pop rounded-[20px] bg-white p-4 text-ink">
            <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Move · Dr. Nadia Rehman</div>
            <div className="mt-1 font-display text-xl font-extrabold tracking-[-0.02em]">
              {PDAYS.find((d) => d.n === at.day)!.wd} {at.day} → {PDAYS.find((d) => d.n === proposal.day)!.wd} {proposal.day}, {proposal.time}
            </div>
            <div className="mt-3 flex gap-2">
              <button onClick={confirm} className="btn btn-ink flex-1 py-2.5">
                Confirm
              </button>
              <button onClick={() => (setProposal(null), say("No problem, nothing changed.", "no"))} className="btn btn-chip py-2.5">
                Not now
              </button>
            </div>
          </div>
        )}
        <div ref={badgeRef} className="mt-auto rounded-[20px] bg-white/12 p-4 ring-1 ring-white/25">
          <div className="flex items-center justify-between text-sm font-semibold">
            <span>
              Rules found <b className="font-display text-lg">{found.size}</b>/6
            </span>
            {found.size > 0 && (
              <button onClick={reset} className="rounded-full bg-white/15 px-3 py-1 text-xs hover:bg-white hover:text-ink">
                Reset
              </button>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {RULES.map((r) => {
              const on = found.has(r.k);
              return (
                <span key={`${r.k}${on}`} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${on ? "pop-badge bg-butter text-ink" : "bg-white/10 text-white/80"}`}>
                  {on && <Tick className="h-3 w-3" />}
                  {r.label}
                </span>
              );
            })}
          </div>
          {found.size === RULES.length && <p className="pop mt-3 text-sm font-semibold">All six! That&apos;s every rule Raabta checks before anything is booked.</p>}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Language switch ---------------- */
const LANGS = {
  English: { u: "I'm busy the day after tomorrow. Can you move my appointment to Friday, same time?", r: "Friday 18 December at 11:00 is free with Dr. Nadia. Shall I move it?" },
  "Roman Urdu": { u: "Parson busy hoon, appointment Friday same time kar do.", r: "Friday 18 December, 11 baje Dr. Nadia ke saath khali hai. Confirm karein?" },
  Mixed: { u: "Kal nahi ho sakta, can we do Friday morning instead?", r: "Friday subah 10:00 aur 11:00 dono free hain. Kaunsa time chahiye?" },
};
type Lang = keyof typeof LANGS;

function LanguageSwitch() {
  const [lang, setLang] = useState<Lang>("Roman Urdu");
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const keys = Object.keys(LANGS) as Lang[];
    const t = setInterval(() => setLang((l) => keys[(keys.indexOf(l) + 1) % keys.length]), 3800);
    return () => clearInterval(t);
  }, [auto]);
  const keys = Object.keys(LANGS) as Lang[];
  return (
    <div className="rounded-[32px] bg-tomato p-5 text-white sm:p-7">
      <div className="relative mb-6 grid grid-cols-3 rounded-full bg-white/15 p-1" role="tablist" aria-label="Language">
        <span aria-hidden className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-full bg-white transition-transform duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)]" style={{ transform: `translateX(${keys.indexOf(lang) * 100}%)` }} />
        {keys.map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={lang === k}
            onClick={() => {
              setAuto(false);
              setLang(k);
            }}
            className={`relative z-10 rounded-full py-2 text-sm font-semibold transition-colors ${lang === k ? "text-ink" : "text-white"}`}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="flex min-h-56 flex-col gap-3 text-[15px]">
        <div className="max-w-[88%] self-end rounded-[20px] rounded-br-md bg-ink px-4 py-3">
          <DecryptedText text={LANGS[lang].u} />
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-[13px]">
          <Tick /> Checked Dr. Nadia on Fri 18 Dec
        </span>
        <div className="max-w-[92%] rounded-[20px] rounded-bl-md bg-white px-4 py-3 text-ink">
          <DecryptedText text={LANGS[lang].r} />
        </div>
      </div>
    </div>
  );
}
