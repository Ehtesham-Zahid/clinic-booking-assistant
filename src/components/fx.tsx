"use client";
/** Playful React Bits-style effects for the landing page: ClickSpark, SplitText, DecryptedText,
 *  TiltedCard and ScrollVelocity. Each one switches itself off under prefers-reduced-motion. */
import { useEffect, useRef, useState, type ReactNode } from "react";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const SPARK_COLORS = ["#cf431c", "#ffd166", "#2f6be8", "#ff8a5b", "#b8e07a"];

/** ClickSpark: a little burst of colour lines wherever you click. */
export function ClickSpark() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (reduced()) return;
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    type S = { x: number; y: number; a: number; t: number; color: string; len: number };
    let sparks: S[] = [];
    let raf = 0;
    const size = () => {
      c.width = window.innerWidth * devicePixelRatio;
      c.height = window.innerHeight * devicePixelRatio;
      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    };
    size();
    const draw = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      sparks = sparks.filter((s) => s.t < 1);
      for (const s of sparks) {
        s.t += 0.035;
        const e = 1 - Math.pow(1 - s.t, 3);
        const d1 = e * 34 + 6;
        const d2 = d1 + s.len * (1 - e);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(s.a) * d1, s.y + Math.sin(s.a) * d1);
        ctx.lineTo(s.x + Math.cos(s.a) * d2, s.y + Math.sin(s.a) * d2);
        ctx.stroke();
      }
      raf = sparks.length ? requestAnimationFrame(draw) : 0;
    };
    const burst = (x: number, y: number, n = 9) => {
      for (let i = 0; i < n; i++) sparks.push({ x, y, a: (Math.PI * 2 * i) / n + Math.random() * 0.3, t: 0, color: SPARK_COLORS[i % SPARK_COLORS.length], len: 12 + Math.random() * 8 });
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const onClick = (e: MouseEvent) => burst(e.clientX, e.clientY);
    const onCustom = (e: Event) => {
      const { x, y } = (e as CustomEvent).detail;
      for (let k = 0; k < 3; k++) setTimeout(() => burst(x + (Math.random() - 0.5) * 120, y + (Math.random() - 0.5) * 80, 12), k * 140);
    };
    window.addEventListener("click", onClick);
    window.addEventListener("raabta:celebrate", onCustom);
    window.addEventListener("resize", size);
    return () => {
      window.removeEventListener("click", onClick);
      window.removeEventListener("raabta:celebrate", onCustom);
      window.removeEventListener("resize", size);
      cancelAnimationFrame(raf);
    };
  }, []);
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[60] h-full w-full" />;
}

export function celebrate(el: Element | null) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  window.dispatchEvent(new CustomEvent("raabta:celebrate", { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2 } }));
}

function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { rootMargin: "0px 0px -12% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

/** SplitText: letters rise into place one after another when the heading scrolls in. */
export function SplitText({ text, className = "", delay = 0, step = 16 }: { text: string; className?: string; delay?: number; step?: number }) {
  const [ref, seen] = useSeen<HTMLSpanElement>();
  let i = 0;
  return (
    <span ref={ref} aria-label={text} className={className}>
      {text.split(" ").map((word, w) => (
        <span key={w} aria-hidden className="inline-block whitespace-nowrap">
          {[...word].map((ch, k) => (
            <span
              key={k}
              className="inline-block transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ transform: seen ? "none" : "translateY(0.7em) rotate(6deg)", opacity: seen ? 1 : 0, transitionDelay: `${delay + i++ * step}ms` }}
            >
              {ch}
            </span>
          ))}
          {w < text.split(" ").length - 1 && " "}
        </span>
      ))}
    </span>
  );
}

/** DecryptedText: when the text changes, it scrambles and resolves left to right. */
export function DecryptedText({ text, className = "", speed = 22 }: { text: string; className?: string; speed?: number }) {
  const [shown, setShown] = useState(text);
  const first = useRef(true);
  useEffect(() => {
    if (first.current || reduced()) {
      first.current = false;
      setShown(text);
      return;
    }
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let n = 0;
    const t = setInterval(() => {
      n += Math.max(1, Math.ceil(text.length / 28));
      setShown(
        [...text]
          .map((ch, i) => (i < n || ch === " " ? ch : chars[Math.floor(Math.random() * chars.length)]))
          .join(""),
      );
      if (n >= text.length) clearInterval(t);
    }, speed);
    return () => clearInterval(t);
  }, [text, speed]);
  return (
    <span className={className} aria-label={text}>
      <span aria-hidden>{shown}</span>
    </span>
  );
}

/** TiltedCard: leans in 3D toward the pointer, with a soft glare. */
export function TiltCard({ children, className = "", style, max = 9 }: { children: ReactNode; className?: string; style?: React.CSSProperties; max?: number }) {
  return (
    <div className="[perspective:900px]">
      <div
        className={`group relative transition-transform duration-300 ease-out will-change-transform [transform-style:preserve-3d] ${className}`}
        style={style}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" || reduced()) return;
          const r = e.currentTarget.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          e.currentTarget.style.transform = `rotateX(${-py * max}deg) rotateY(${px * max}deg) scale(1.02)`;
          e.currentTarget.style.setProperty("--gx", `${(px + 0.5) * 100}%`);
          e.currentTarget.style.setProperty("--gy", `${(py + 0.5) * 100}%`);
        }}
        onPointerLeave={(e) => (e.currentTarget.style.transform = "")}
      >
        {children}
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 [background:radial-gradient(circle_at_var(--gx,50%)_var(--gy,50%),#ffffff55,transparent_55%)] group-hover:opacity-100" />
      </div>
    </div>
  );
}

/** ScrollVelocity: a marquee that drifts on its own and speeds up when you scroll. */
export function ScrollVelocity({ items, direction = 1, className = "" }: { items: string[]; direction?: 1 | -1; className?: string }) {
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reduced()) return;
    let x = 0;
    let lastY = window.scrollY;
    let boost = 0;
    let raf = 0;
    const tick = () => {
      const y = window.scrollY;
      boost = boost * 0.9 + Math.abs(y - lastY) * 0.12;
      lastY = y;
      const el = track.current;
      if (el) {
        const half = el.scrollWidth / 2;
        x -= (0.5 + boost) * direction;
        if (x <= -half) x += half;
        if (x > 0) x -= half;
        el.style.transform = `translate3d(${x}px,0,0)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [direction]);
  return (
    <div className={`overflow-hidden ${className}`}>
      <div ref={track} className="flex w-max gap-3 will-change-transform">
        {[...items, ...items].map((p, i) => (
          <span key={i} aria-hidden={i >= items.length} className="whitespace-nowrap rounded-full bg-white/10 px-5 py-2.5 font-display text-lg font-semibold">
            {p}
          </span>
        ))}
      </div>
    </div>
  );
}

/** HeroBackdrop: a quiet, living background for the hero. A dot grid ripples slowly and blooms
 *  in tomato around the cursor (React Bits "Dot Grid" style), soft doctor-coloured glows drift,
 *  and a few faint appointment chips float by. */
const CHIPS = [
  { t: "10:00", x: "4%", y: "14%", c: "#2f6be8", r: -6, d: 0 },
  { t: "Thu 11:00", x: "30%", y: "7%", c: "#b8e07a", r: 4, d: 1.4 },
  { t: "15:30", x: "2%", y: "80%", c: "#ff8a5b", r: 5, d: 2.2 },
  { t: "Confirmed", x: "36%", y: "88%", c: "#cf431c", r: -4, d: 0.7 },
  { t: "Fri 18", x: "52%", y: "4%", c: "#ffd166", r: -3, d: 3 },
  { t: "12:15", x: "94%", y: "86%", c: "#2f6be8", r: 6, d: 1.9 },
  { t: "Mon 21", x: "92%", y: "10%", c: "#ff8a5b", r: -5, d: 2.6 },
];

export function HeroBackdrop() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    const still = reduced();
    const GAP = 30;
    let w = 0, h = 0, raf = 0, visible = true;
    const mouse = { x: -999, y: -999, tx: -999, ty: -999 };
    const size = () => {
      const r = c.getBoundingClientRect();
      w = r.width; h = r.height;
      c.width = w * devicePixelRatio; c.height = h * devicePixelRatio;
      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    };
    const draw = (time: number) => {
      ctx.clearRect(0, 0, w, h);
      mouse.x += (mouse.tx - mouse.x) * 0.12;
      mouse.y += (mouse.ty - mouse.y) * 0.12;
      const t = time / 1000;
      for (let y = GAP / 2; y < h; y += GAP) {
        for (let x = GAP / 2; x < w; x += GAP) {
          const wave = still ? 0 : (Math.sin(x * 0.012 + y * 0.008 - t * 0.9) + 1) / 2;
          const d = Math.hypot(x - mouse.x, y - mouse.y);
          const near = Math.max(0, 1 - d / 150);
          const rad = 1 + wave * 0.7 + near * 2.4;
          ctx.fillStyle = near > 0.02 ? `rgba(207,67,28,${0.25 + near * 0.6})` : `rgba(110,102,92,${0.16 + wave * 0.14})`;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (!still && visible) raf = requestAnimationFrame(draw);
    };
    const move = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      mouse.tx = e.clientX - r.left; mouse.ty = e.clientY - r.top;
    };
    const leave = () => { mouse.tx = -999; mouse.ty = -999; };
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(draw);
    });
    size();
    io.observe(c);
    raf = requestAnimationFrame(draw);
    const host = c.parentElement!.parentElement!;
    window.addEventListener("resize", size);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf); io.disconnect();
      window.removeEventListener("resize", size);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, []);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="glow absolute -left-24 top-1/3 h-80 w-80 rounded-full bg-nadia/20 blur-3xl" />
      <div className="glow absolute right-[8%] top-[-6rem] h-96 w-96 rounded-full bg-butter/40 blur-3xl" style={{ animationDelay: "-6s" }} />
      <div className="glow absolute bottom-[-8rem] left-[38%] h-80 w-80 rounded-full bg-kashif/25 blur-3xl" style={{ animationDelay: "-12s" }} />
      <canvas ref={ref} className="absolute inset-0 h-full w-full [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_80%)]" />
      {CHIPS.map((k) => (
        <span
          key={k.t}
          className="bob absolute hidden items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 text-xs font-semibold text-muted shadow-[0_8px_20px_-14px_#1e1b18] ring-1 ring-line backdrop-blur-sm md:inline-flex"
          style={{ left: k.x, top: k.y, ["--r" as string]: `${k.r}deg`, animationDelay: `${k.d}s`, animationDuration: `${6 + k.d}s` }}
        >
          <span className="h-2 w-2 rounded-full" style={{ background: k.c }} />
          {k.t}
        </span>
      ))}
    </div>
  );
}
