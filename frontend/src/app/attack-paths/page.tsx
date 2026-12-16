"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useApi, type AttackPath } from "@/lib/api";
import { Badge, ErrorBox, Loading, PageHeader, SimulatedBanner, sevTone } from "@/components/ui/primitives";

export default function Paths() {
  const { data, error } = useApi<{ paths: AttackPath[]; scan_tags_used: string[] }>("/attack-paths");
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="attack paths" />;
  return (
    <>
      <PageHeader eyebrow="Attack Path Simulator" title="How small issues combine into big risk">Paths are derived from the current simulator configuration plus findings from the sample config scan. Fix the suggested setting first and the path disappears.</PageHeader>
      {data.paths.length === 0 ? <div className="card p-8 text-center text-good">No attack paths in the current configuration. 🎉</div> : (
        <ul className="grid gap-5">{data.paths.map((p) => (
          <li key={p.id} className="card p-6"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="eyebrow">{p.id}</p><h2 className="text-xl font-semibold">{p.title}</h2></div><Badge tone={sevTone(p.severity)}>{p.severity}</Badge></div>
            <div className="my-5 flex flex-wrap items-center gap-2">{p.nodes.map((n, i) => <span key={n} className="flex items-center gap-2"><span className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${i === 0 ? "border-bad/40 bg-badsoft" : i === p.nodes.length - 1 ? "border-bad bg-badsoft2" : "border-line bg-surface2"}`}>{n.replace(/-/g, " ")}</span>{i < p.nodes.length - 1 && <ArrowRight className="h-4 w-4 text-ink3" />}</span>)}</div>
            <p className="text-sm text-ink2">{p.narrative}</p><p className="mt-1 text-xs text-ink3">{p.explanation}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm"><span className="rounded-full bg-brandsoft px-3 py-1 font-medium text-brand-ink">Fix first: {p.fix_first_label}</span>
              {p.affected_devices.map((d) => <Link key={d} href={`/simulator?device=${d}`} className="text-blue hover:underline">Open {d} in simulator</Link>)}</div></li>))}</ul>
      )}
      <SimulatedBanner />
    </>
  );
}
