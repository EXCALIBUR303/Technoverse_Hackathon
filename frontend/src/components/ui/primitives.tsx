import type { ReactNode } from "react";

export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "good" | "warn" | "bad" | "blue" | "violet" | "brand"; children: ReactNode }) {
  const tones = {
    neutral: "bg-surface2 text-ink2 border-line", good: "bg-emerald-50 text-emerald-700 border-emerald-200", warn: "bg-amber-50 text-amber-700 border-amber-200",
    bad: "bg-red-50 text-red-700 border-red-200", blue: "bg-blue-50 text-blue border-blue-200", violet: "bg-violetsoft text-violet border-violet/30", brand: "bg-brandsoft text-brand border-brand/30",
  } as const;
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export const sevTone = (s: string) => (s === "critical" ? "bad" : s === "high" ? "warn" : s === "medium" ? "blue" : "neutral") as "bad" | "warn" | "blue" | "neutral";
export const statusColor = (s: string) => ({ healthy: "#14a37f", warning: "#e69b13", critical: "#e5484d", isolated: "#7c5cff" }[s] ?? "#8a90a6");
export const riskTone = (id: string) => (id === "low" ? "good" : id === "moderate" ? "blue" : id === "high" ? "warn" : "bad") as "good" | "blue" | "warn" | "bad";

export function PageHeader({ eyebrow, title, children, right }: { eyebrow?: string; title: string; children?: ReactNode; right?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 pt-2">
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="display text-4xl md:text-5xl">{title}</h1>
        {children && <p className="mt-2 text-ink2">{children}</p>}
      </div>
      {right}
    </header>
  );
}

export function Button({ children, variant = "primary", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "dark" | "violet" }) {
  const v = {
    primary: "bg-brand text-ink hover:brightness-95", ghost: "bg-surface border border-line text-ink hover:bg-surface2",
    dark: "bg-ink text-white hover:bg-night2", violet: "bg-violet text-white hover:brightness-95",
  }[variant];
  return <button {...p} data-motion className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium disabled:cursor-not-allowed disabled:border-line disabled:bg-surface2 disabled:text-ink3 ${v} ${p.className ?? ""}`}>{children}</button>;
}

export function ScoreRing({ score, size = 132, label = "Security score" }: { score: number; size?: number; label?: string }) {
  const r = size / 2 - 10, c = 2 * Math.PI * r;
  const color = score >= 85 ? "#14a37f" : score >= 65 ? "#2f5bff" : score >= 40 ? "#e69b13" : "#e5484d";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label} ${score} out of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#ece8e1" strokeWidth="9" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="9" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} style={{ transition: "stroke-dashoffset .5s ease" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div><div className="tabular text-3xl font-semibold leading-none">{Math.round(score)}</div><div className="mt-1 text-[10px] uppercase tracking-widest text-ink3">/ 100</div></div>
      </div>
    </div>
  );
}

export function Loading({ what = "data" }: { what?: string }) {
  return <div className="card grid h-40 place-items-center text-sm text-ink3" role="status">Loading {what}…</div>;
}
export function ErrorBox({ error }: { error: string }) {
  return <div className="card border-red-200 p-6 text-sm text-red-700" role="alert">Could not reach the ConfigShield API ({error}). Start the backend: <code className="font-mono">cd backend && uvicorn app.main:app --port 8000</code></div>;
}
export function SimulatedBanner({ children = "Cybersecurity training simulation with synthetic data — not a certified security audit or real vulnerability scanner." }: { children?: ReactNode }) {
  return <p className="mt-8 rounded-xl border border-dashed border-line bg-surface2 px-4 py-3 text-xs text-ink3">{children}</p>;
}
