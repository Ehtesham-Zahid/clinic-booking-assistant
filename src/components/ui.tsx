/** Shared Raabta visual pieces: wordmark, the green coastline, doctor colours, animated text. */

export function Wordmark({ size = "md", sub = true }: { size?: "md" | "lg"; sub?: boolean }) {
  const big = size === "lg";
  return (
    <div className="leading-none">
      <div className="flex items-baseline gap-2">
        <span className={`font-extrabold tracking-[-0.05em] ${big ? "text-5xl" : "text-3xl"}`}>Raabta</span>
        <span className={`font-urdu ${big ? "text-2xl" : "text-lg"}`} lang="ur" dir="rtl">
          رابطہ
        </span>
      </div>
      {sub && <div className={`mt-1 text-ink-soft ${big ? "text-sm" : "text-xs"}`}>by ShifaCare Family Clinic</div>}
    </div>
  );
}

/** A big lobe of land whose coastline slowly breathes. Purely decorative. */
export function Coast({ className = "", color = "var(--color-land)" }: { className?: string; color?: string }) {
  const a = "M120 40 C 380 -20 700 30 900 90 C 1060 140 1040 330 990 470 C 940 610 1010 760 880 860 L 60 900 C 20 700 -10 520 40 360 C 80 220 0 80 120 40 Z";
  const b = "M140 60 C 400 10 690 0 920 110 C 1050 170 1000 320 960 480 C 930 620 1040 750 900 870 L 40 900 C 0 690 20 540 60 380 C 100 230 20 100 140 60 Z";
  return (
    <svg aria-hidden viewBox="0 0 1060 900" preserveAspectRatio="none" className={`coast pointer-events-none ${className}`}>
      <path fill={color} d={a}>
        <animate attributeName="d" dur="14s" repeatCount="indefinite" values={`${a};${b};${a}`} calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" />
      </path>
    </svg>
  );
}

const DOCTOR_COLORS: [string, string, string][] = [
  // [match, fill, text-on-fill]
  ["nadia", "#2ba0ff", "#ffffff"],
  ["kashif", "#ff705d", "#2c2e2a"],
  ["amna", "#ebc1ff", "#2c2e2a"],
];
export function doctorColor(name: string) {
  const n = name.toLowerCase();
  const hit = DOCTOR_COLORS.find(([k]) => n.includes(k));
  return hit ? { bg: hit[1], fg: hit[2] } : { bg: "#f5e211", fg: "#2c2e2a" };
}

export function DoctorDot({ name, size = 12 }: { name: string; size?: number }) {
  return <span aria-hidden className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: doctorColor(name).bg }} />;
}

/** Words fade up out of a blur, one after another (BlurText-style). */
export function BlurWords({ text, animate = true }: { text: string; animate?: boolean }) {
  if (!animate) return <>{text}</>;
  const parts = text.split(/(\s+)/);
  let w = 0;
  return (
    <>
      {parts.map((p, i) =>
        /^\s+$/.test(p) ? (
          p
        ) : (
          <span key={i} className="word-in" style={{ animationDelay: `${Math.min(w++ * 28, 1400)}ms` }}>
            {p}
          </span>
        ),
      )}
    </>
  );
}
