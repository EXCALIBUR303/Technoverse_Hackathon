"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowRight, Sparkles, TrendingUp } from "lucide-react";
import { useApi, type Insight } from "@/lib/api";
import { ErrorBox, Loading } from "@/components/ui/primitives";
import { deviceLabel, formatDelta } from "@/lib/format";

const AssetViewer = dynamic(() => import("@/components/3d/AssetViewer"), {
  ssr: false,
  loading: () => (
    <div className="grid h-44 w-full place-items-center">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-violet/25 border-t-violet" />
    </div>
  ),
});

/** The contextual priority finding NOVA wants you to act on. Everything shown comes from /api/insight. */
export function NovaInsightCard({ className = "" }: { className?: string }) {
  const { data, error, loading } = useApi<Insight>("/insight");
  if (loading) return <Loading what="NOVA insight" />;
  if (error || !data) return <ErrorBox error={error ?? "no data"} />;
  const n = data.nova;

  return (
    <section
      aria-labelledby="nova-insight"
      className={`relative flex flex-col overflow-hidden rounded-[28px] rounded-tl-[64px] bg-gradient-to-br from-[#F2EEFF] via-[#E5DCFF] to-[#D6C8FF] p-6 text-ink shadow-[var(--shadow-2)] ring-1 ring-inset ring-white/75 ${className}`}
    >
      <div className="flex items-center gap-3 pl-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-night text-white shadow-sm">
          <Sparkles className="h-5 w-5 text-[var(--nova-on-night)]" />
        </span>
        <div className="min-w-0">
          <h2 id="nova-insight" className="text-lg font-bold leading-tight text-ink">
            NOVA AI Insight
          </h2>
          <p className="mt-0.5 text-xs font-medium text-ink2">
            {n.live ? "Live AI (Gemini)" : "Demo mode · built from your detection results"}
          </p>
        </div>
      </div>

      <div className="relative my-2 rounded-2xl bg-[radial-gradient(circle_at_50%_58%,rgba(255,255,255,0.72),transparent_68%)]">
        <AssetViewer ids={["nova-core"]} float className="mx-auto h-44 w-full" />
      </div>

      <p className="font-display text-[22px] font-bold leading-[1.2] tracking-tight text-ink">
        {data.headline}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-ink2">{data.detail}</p>

      <div className="mt-4 rounded-2xl border border-white/85 bg-white/68 p-3.5 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="eyebrow !text-violet">Priority remediation</span>
          {data.target?.device_id && (
            <span className="rounded-full bg-violetsoft px-2.5 py-0.5 text-[11px] font-semibold text-violet">
              {deviceLabel(data.target.device_id)}
            </span>
          )}
        </div>
        <div className="mt-2.5 flex items-start gap-4">
          {typeof data.projected_delta === "number" && (
            <div className="shrink-0 border-r border-ink/10 pr-4">
              <p className="tabular flex items-center gap-1 font-display text-3xl font-bold leading-none text-ink">
                <TrendingUp aria-hidden className="h-5 w-5 text-good" />
                {formatDelta(data.projected_delta)}
              </p>
              <p className="mt-1 text-[11px] font-medium text-ink2">modelled score</p>
            </div>
          )}
          <p className="text-sm font-semibold leading-snug text-ink">{data.action}</p>
        </div>
      </div>

      <div className="mt-auto pt-5">
        {data.cta && (
          <Link
            href={data.cta.href}
            data-motion
            className="flex w-full items-center justify-center gap-2 rounded-full bg-night px-5 py-3.5 text-sm font-semibold text-white shadow-md hover:bg-night2"
          >
            {data.cta.label} <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </section>
  );
}
