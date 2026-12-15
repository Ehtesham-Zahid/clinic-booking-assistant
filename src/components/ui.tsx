"use client";
/** Shared Raabta pieces: wordmark, doctor colours, and small React Bits-style motion components
 *  (BlurText, FadeContent, CountUp, RotatingText, SpotlightCard, Magnet). All respect reduced motion. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export function Wordmark({ size = "md", sub = true, light = false }: { size?: "sm" | "md" | "lg"; sub?: boolean; light?: boolean }) {
  const t = size === "lg" ? "text-5xl" : size === "sm" ? "text-2xl" : "text-[2.1rem]";
  const u = size === "lg" ? "text-2xl" : size === "sm" ? "text-base" : "text-lg";
  return (
    <span className="inline-flex items-baseline gap-2 leading-none">
      <span className={`font-display font-extrabold tracking-[-0.045em] ${t}`}>Raabta</span>
      <span className={`font-urdu ${u} ${light ? "text-butter" : "text-tomato"}`} lang="ur" dir="rtl">
        رابطہ
      </span>
      {sub && <span className={`hidden text-sm sm:inline ${light ? "text-white/80" : "text-muted"}`}>by ShifaCare Family Clinic</span>}
    </span>
  );
}

const DOC_COLORS: Record<string, { bg: string; fg: string; soft: string }> = {
  nadia: { bg: "#2f6be8", fg: "#ffffff", soft: "#e3ecfd" },
  kashif: { bg: "#ff8a5b", fg: "#1e1b18", soft: "#ffe7dc" },
  amna: { bg: "#b8e07a", fg: "#1e1b18", soft: "#eef8df" },
};

export function doctorKeyOf(name: string) {
  const n = name.toLowerCase();
  return n.includes("kashif") ? "kashif" : n.includes("amna") ? "amna" : "nadia";
}

export function doctorColor(name: string) {
  return DOC_COLORS[doctorKeyOf(name)];
}

export function DoctorDot({ name, size = 12 }: { name: string; size?: number }) {
  return <span aria-hidden className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: doctorColor(name).bg }} />;
}

export function initials(name: string) {
  return name
    .replace(/^Dr\.\s*/, "")
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("");
}

/** BlurText: words arrive one by one out of a soft blur. */
export function BlurWords({ text, animate, step = 26, delay = 0 }: { text: string; animate: boolean; step?: number; delay?: number }) {
  if (!animate) return <>{text}</>;
  const parts = text.split(/(\s+)/);
  let w = 0;
  return (
    <>
      {parts.map((p, i) =>
        /^\s+$/.test(p) ? (
          p.includes("\n") ? (
            <span key={i} style={{ whiteSpace: "pre-wrap" }}>
              {p}
            </span>
          ) : (
            " "
          )
        ) : (
          <span key={i} className="word-in" style={{ animationDelay: `${delay + Math.min(w++, 60) * step}ms` }}>
            {p}
          </span>
        ),
      )}
    </>
  );
}

function useInView<T extends Element>(once = true, rootMargin = "0px 0px -10% 0px") {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          if (once) io.disconnect();
        } else if (!once) setInView(false);
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once, rootMargin]);
  return [ref, inView] as const;
}

/** FadeContent: blur-and-rise into view once. */
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const [ref, inView] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className={`reveal ${inView ? "is-in" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

/** CountUp: eases a number up when it scrolls into view. */
export function CountUp({ to, duration = 1400, suffix = "" }: { to: number; duration?: number; suffix?: string }) {
  const [ref, inView] = useInView<HTMLSpanElement>();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return void setN(to);
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration]);
  return (
    <span ref={ref} className="tabular-nums">
      {n}
      {suffix}
    </span>
  );
}

/** RotatingText: cycles through phrases with a soft lift. */
export function RotatingText({ items, interval = 2600, className = "" }: { items: string[]; interval?: number; className?: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), interval);
    return () => clearInterval(t);
  }, [items.length, interval]);
  return (
    <span className={`relative inline-block align-bottom ${className}`}>
      <span key={i} className="rot-in">
        {items[i]}
      </span>
    </span>
  );
}

/** SpotlightCard: a soft light follows the pointer. */
export function Spotlight({ children, className = "", color, style }: { children: ReactNode; className?: string; color?: string; style?: CSSProperties }) {
  return (
    <div
      className={`spot ${className}`}
      style={{ ...(color ? ({ "--spot": color } as CSSProperties) : {}), ...style }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
    >
      {children}
    </div>
  );
}

/** Magnet: the element leans a little toward the pointer. */
export function Magnet({ children, strength = 0.22, className = "" }: { children: ReactNode; strength?: number; className?: string }) {
  return (
    <span
      className={`inline-block transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${className}`}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * strength;
        const y = (e.clientY - r.top - r.height / 2) * strength;
        e.currentTarget.style.transform = `translate(${x}px, ${y}px)`;
      }}
      onPointerLeave={(e) => (e.currentTarget.style.transform = "")}
    >
      {children}
    </span>
  );
}

export function Tick({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={className}>
      <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Arrow({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className}>
      <path d="M4 12h15m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
