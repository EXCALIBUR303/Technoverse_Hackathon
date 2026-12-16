"use client";
import { useApi } from "@/lib/api";
import { Badge, ErrorBox, Loading, PageHeader, SimulatedBanner } from "@/components/ui/primitives";
import { BRAND } from "@/lib/brand";

type P = { grade: string; score: number; fingerprint: string; checks: { label: string; value: string | number; ok: boolean }[]; disclaimer: string };

export default function Passport() {
  const { data, error } = useApi<P>("/passport");
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="passport" />;
  return (
    <>
      <PageHeader eyebrow="Trust Passport" title="A shareable trust summary">Combines configuration score, scan score, attack paths, drift and privacy checks into one grade.</PageHeader>
      <div className="mx-auto grid max-w-3xl gap-5 rounded-[32px] border border-line bg-surface p-8 shadow-[var(--shadow-2)]">
        <div className="flex items-center justify-between"><div><p className="eyebrow">{BRAND.name} {BRAND.suffix} · demo workspace</p><h2 className="text-2xl font-semibold">Trust Passport</h2></div>
          <div className="grid h-24 w-24 place-items-center rounded-3xl bg-ink text-5xl font-semibold text-white" aria-label={`Grade ${data.grade}`}>{data.grade}</div></div>
        <p className="tabular text-5xl font-semibold">{data.score}<span className="text-lg text-ink3"> / 100</span></p>
        <ul className="grid gap-2">{data.checks.map((c) => <li key={c.label} className="flex items-center justify-between rounded-xl border border-line p-3 text-sm"><span>{c.label}</span><span className="flex items-center gap-2"><b className="tabular">{c.value}</b><Badge tone={c.ok ? "good" : "warn"}>{c.ok ? "pass" : "attention"}</Badge></span></li>)}</ul>
        <p className="font-mono text-xs text-ink3">Fingerprint {data.fingerprint} · synthetic data</p>
      </div>
      <SimulatedBanner>{data.disclaimer} This passport is a training artefact, not a real certification.</SimulatedBanner>
    </>
  );
}
