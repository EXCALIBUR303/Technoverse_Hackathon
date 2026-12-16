import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";

export function Badge({
  tone = "neutral",
  dot = false,
  children,
}: {
  tone?: "neutral" | "good" | "warn" | "bad" | "blue" | "violet" | "brand";
  dot?: boolean;
  children: ReactNode;
}) {
  const tones = {
    neutral: "bg-surface2 text-ink2 border-line",
    good: "bg-goodsoft text-goodstrong border-goodline",
    warn: "bg-warnsoft text-warnstrong border-warnline",
    bad: "bg-badsoft text-badstrong border-badline",
    blue: "bg-infosoft text-blue border-infoline",
    violet: "bg-violetsoft text-violet border-violet/25",
    brand: "bg-brandsoft text-brandink border-brand/25",
  } as const;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${tones[tone]}`}>
      {dot && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export const sevTone = (s: string) =>
  (s === "critical" ? "bad" : s === "high" ? "warn" : s === "medium" ? "blue" : "neutral") as
    | "bad"
    | "warn"
    | "blue"
    | "neutral";

export const statusColor = (s: string) =>
  ({
    healthy: "var(--status-healthy)",
    warning: "var(--status-warning)",
    critical: "var(--status-critical)",
    isolated: "var(--status-isolated)",
  }[s] ?? "var(--status-unknown)");

export const riskTone = (id: string) =>
  (id === "low" ? "good" : id === "moderate" ? "blue" : id === "high" ? "warn" : "bad") as
    | "good"
    | "blue"
    | "warn"
    | "bad";

export function PageHeader({
  eyebrow,
  title,
  children,
  right,
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-line/80 pb-6 pt-1">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="eyebrow mb-2 flex items-center gap-2">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-brand" />
            {eyebrow}
          </p>
        )}
        <h1 className="display text-3xl text-ink md:text-[2.75rem]">{title}</h1>
        {children && <p className="mt-2.5 text-sm leading-relaxed text-ink2 md:text-base">{children}</p>}
      </div>
      {right}
    </header>
  );
}

export function Button({
  children,
  variant = "primary",
  ...p
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "dark" | "violet" | "nova";
}) {
  const v = {
    primary:
      "bg-brand text-white hover:bg-[var(--brand-hover)] shadow-[0_1px_2px_rgba(36,81,245,0.22),0_8px_18px_-10px_rgba(36,81,245,0.55)]",
    ghost: "bg-surface border border-line text-ink hover:border-linestrong hover:bg-surface2",
    dark: "bg-ink text-white hover:bg-night2 shadow-sm",
    violet: "bg-violet text-white hover:bg-[var(--violet-deep)] shadow-[0_1px_2px_rgba(104,66,255,0.22),0_8px_18px_-10px_rgba(104,66,255,0.45)]",
    nova: "bg-violet text-white hover:bg-[var(--violet-deep)] shadow-[0_1px_2px_rgba(104,66,255,0.22),0_8px_18px_-10px_rgba(104,66,255,0.45)]",
  }[variant];
  return (
    <button
      {...p}
      data-motion
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:border-line disabled:bg-surface2 disabled:text-ink3 disabled:shadow-none ${v} ${p.className ?? ""}`}
    >
      {children}
    </button>
  );
}

export function ScoreRing({
  score,
  size = 132,
  label = "Security score",
}: {
  score: number;
  size?: number;
  label?: string;
}) {
  const r = size / 2 - 11;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, score));
  const color =
    clamped >= 85
      ? "var(--status-healthy)"
      : clamped >= 65
        ? "var(--data-bright)"
        : clamped >= 40
          ? "var(--status-warning)"
          : "var(--status-critical)";
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label} ${Math.round(clamped)} out of 100`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r + 5} style={{ stroke: "var(--line)" }} strokeWidth="1" fill="none" opacity="0.6" />
        <circle cx={size / 2} cy={size / 2} r={r} style={{ stroke: "var(--track)" }} strokeWidth="9" fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          style={{ stroke: color, transition: "stroke-dashoffset .5s ease" }}
          strokeWidth="9"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped / 100)}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="tabular font-display text-3xl font-bold leading-none text-ink">{Math.round(clamped)}</div>
          <div className="mt-1 font-mono text-[10px] uppercase tracking-widest text-ink3">/ 100</div>
        </div>
      </div>
    </div>
  );
}

export function RiskSpectrumBar({ score, dark = false }: { score: number; dark?: boolean }) {
  const clamped = Math.max(2, Math.min(98, score));
  return (
    <div aria-hidden="true" className="w-full">
      <div className="relative flex h-2 w-full overflow-visible rounded-full">
        <span className="h-full w-[40%] rounded-l-full bg-[var(--status-critical)]/80" />
        <span className="h-full w-[25%] bg-[var(--status-warning)]/80" />
        <span className="h-full w-[20%] bg-[var(--blue)]/80" />
        <span className="h-full w-[15%] rounded-r-full bg-[var(--status-healthy)]/85" />
        <span
          style={{ left: `${clamped}%`, transition: "left .4s cubic-bezier(0.2, 0.7, 0.2, 1)" }}
          className={`absolute top-1/2 h-4 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ${
            dark ? "bg-white ring-night" : "bg-ink ring-surface"
          }`}
        />
      </div>
      <div className={`mt-1.5 flex justify-between font-mono text-[10px] ${dark ? "text-white/50" : "text-ink3"}`}>
        <span>Critical &lt;40</span>
        <span>High</span>
        <span>Moderate</span>
        <span>Low ≥85</span>
      </div>
    </div>
  );
}

export function Loading({ what = "data" }: { what?: string }) {
  return (
    <div className="card grid h-40 place-items-center text-sm text-ink3" role="status">
      <div className="flex items-center gap-2.5">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-brand" />
        <span>Loading {what}…</span>
      </div>
    </div>
  );
}

export function ErrorBox({ error }: { error: string }) {
  return (
    <div className="card border-badline bg-badsoft/40 p-6 text-sm text-badstrong" role="alert">
      Could not reach the ConfigShield API ({error}). Start the backend:{" "}
      <code className="font-mono">cd backend && uvicorn app.main:app --port 8000</code>
    </div>
  );
}

export function SimulatedBanner({
  children = "Cybersecurity training simulation with synthetic data — not a certified security audit or real vulnerability scanner.",
}: {
  children?: ReactNode;
}) {
  return (
    <footer className="mt-10 flex items-center gap-2.5 border-t border-line pt-4 text-xs text-ink3">
      <ShieldCheck aria-hidden className="h-4 w-4 shrink-0 text-ink3" />
      <p>{children}</p>
    </footer>
  );
}
