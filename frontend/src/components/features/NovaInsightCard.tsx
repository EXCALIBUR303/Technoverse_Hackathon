"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowRight, Sparkles } from "lucide-react";
import { useApi, type Insight } from "@/lib/api";
import { Loading, ErrorBox } from "@/components/ui/primitives";

const AssetViewer = dynamic(() => import("@/components/3d/AssetViewer"), { ssr: false, loading: () => <div className="h-44" /> });

/** The one contextual finding NOVA wants you to act on. Everything shown comes from /api/insight. */
export function NovaInsightCard({ className = "" }: { className?: string }) {
  const { data, error, loading } = useApi<Insight>("/insight");
  if (loading) return <Loading what="NOVA insight" />;
  if (error || !data) return <ErrorBox error={error ?? "no data"} />;
  const n = data.nova;
  return (
    <section aria-labelledby="nova-insight" className={`relative flex flex-col overflow-hidden rounded-[28px] rounded-tl-[72px] bg-[var(--nova-surface)] p-6 text-ink ${className}`}>
      <div className="flex items-center gap-3 pl-4">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-night text-white"><Sparkles className="h-5 w-5" /></span>
        <div>
          <h2 id="nova-insight" className="text-lg font-semibold leading-tight">NOVA AI Insight</h2>
          <p className="text-xs text-ink2">{n.live ? "Live AI (Gemini)" : "Demo mode · built from your detection results"}</p>
        </div>
      </div>
      <AssetViewer ids={["nova-core"]} float className="mx-auto h-44 w-full" />
      <p className="font-display text-2xl font-semibold leading-tight tracking-tight">{data.headline}</p>
      <p className="mt-2 text-sm text-ink2">{data.detail}</p>
      <div className="mt-4 flex items-start gap-4 border-t border-ink/15 pt-4">
        {typeof data.projected_delta === "number" && (
          <div className="shrink-0"><p className="tabular font-display text-4xl font-bold leading-none">{data.projected_delta > 0 ? "+" : ""}{data.projected_delta}</p><p className="mt-1 text-[11px] text-ink2">modelled score</p></div>
        )}
        <p className="text-sm font-semibold">{data.action}</p>
      </div>
      <div className="mt-auto pt-5">
        {data.cta && <Link href={data.cta.href} data-motion className="flex w-full items-center justify-center gap-2 rounded-full bg-night px-5 py-3.5 text-sm font-semibold text-white hover:bg-night2">{data.cta.label} <ArrowRight className="h-4 w-4" /></Link>}
      </div>
    </section>
  );
}
