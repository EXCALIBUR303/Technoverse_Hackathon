"use client";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { useApi, type Insight } from "@/lib/api";
import { Loading, ErrorBox } from "@/components/ui/primitives";

/** Original 2D illustration (not a 3D asset): a shield + lock with signal bars, in the reference card's line style. */
function ShieldIllustration() {
  return (
    <svg viewBox="0 0 180 120" className="h-28 w-auto" role="img" aria-label="Shield with a lock and rising security bars">
      <g fill="none" stroke="#0e1630" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M60 18 L92 30 V62 C92 82 78 96 60 104 C42 96 28 82 28 62 V30 Z" fill="#fff" />
        <rect x="48" y="52" width="24" height="18" rx="4" fill="#ece6ff" />
        <path d="M53 52 v-6 a7 7 0 0 1 14 0 v6" />
        <circle cx="60" cy="61" r="2" fill="#0e1630" />
        <path d="M108 104 V84 M124 104 V72 M140 104 V58 M156 104 V40" strokeWidth="8" stroke="#0e1630" />
        <path d="M100 104 H164" />
        <circle cx="150" cy="22" r="6" fill="#fff" /><circle cx="166" cy="32" r="4" fill="#fff" />
      </g>
    </svg>
  );
}

export function NovaInsightCard({ className = "" }: { className?: string }) {
  const { data, error, loading } = useApi<Insight>("/insight");
  if (loading) return <Loading what="NOVA insight" />;
  if (error || !data) return <ErrorBox error={error ?? "no data"} />;
  const n = data.nova;
  return (
    <section aria-labelledby="nova-insight" className={`relative overflow-hidden rounded-[28px] rounded-tl-[64px] bg-gradient-to-b from-[#d9c9ff] via-[#c7b0ff] to-[#b79bff] p-6 text-ink shadow-[var(--shadow-2)] ${className}`}>
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-night text-white"><Sparkles className="h-6 w-6" /></span>
        <div>
          <h2 id="nova-insight" className="text-lg font-semibold">NOVA AI Insight</h2>
          <p className="text-xs text-ink/70">{n.live ? "Live AI (Gemini)" : "Demo mode · built from your detection results"}</p>
        </div>
      </div>
      <p className="mt-5 text-[15px] font-medium leading-snug">{data.headline}</p>
      <p className="mt-2 text-sm leading-snug text-ink/80">{data.detail}</p>
      <div className="mt-3 flex items-end justify-between gap-2">
        <ShieldIllustration />
        {typeof data.projected_delta === "number" && (
          <div className="rounded-2xl bg-white/60 px-3 py-2 text-right"><div className="tabular text-2xl font-semibold">{data.projected_delta > 0 ? "+" : ""}{data.projected_delta}</div><div className="text-[11px] text-ink/70">modelled score if fixed</div></div>
        )}
      </div>
      <p className="mt-3 text-base font-semibold">{data.action}</p>
      {data.cta && <Link href={data.cta.href} className="mt-4 flex w-full items-center justify-center rounded-full bg-night px-5 py-3 text-sm font-medium text-white hover:bg-night2">{data.cta.label}</Link>}
    </section>
  );
}
