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
