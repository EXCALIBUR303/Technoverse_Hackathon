"use client";
import Link from "next/link";
import { post, useApi } from "@/lib/api";
import { Badge, Button, ErrorBox, Loading, PageHeader, SimulatedBanner } from "@/components/ui/primitives";

type Drift = { baseline: { digest: string; at: string } | null; current_digest: string; drifted: boolean; changes: { device_id: string; device_name: string; setting: string; from: boolean; to: boolean; regression: boolean }[] };

export default function DriftPage() {
  const { data, error, setData } = useApi<Drift>("/drift");
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="drift" />;
  return (
    <>
      <PageHeader eyebrow="Drift Detector" title="Did anything change since the baseline?" right={<Button onClick={async () => setData(await post<Drift>("/drift/baseline"))}>{data.baseline ? "Set new baseline" : "Create baseline"}</Button>}>
        A SHA-256 digest of the canonical configuration snapshot is compared with the saved baseline. Change a setting in the <Link className="text-blue underline" href="/simulator">simulator</Link>, apply it, then return here.</PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <section className="card p-6"><Badge tone={!data.baseline ? "neutral" : data.drifted ? "warn" : "good"}>{!data.baseline ? "No baseline yet" : data.drifted ? "Drift detected" : "No drift"}</Badge>
          <dl className="mt-4 grid gap-3 font-mono text-xs"><div><dt className="text-ink3">Baseline digest</dt><dd className="break-all">{data.baseline?.digest ?? "—"}</dd></div><div><dt className="text-ink3">Current digest</dt><dd className="break-all">{data.current_digest}</dd></div></dl></section>
        <section className="card p-6"><h2 className="mb-3 font-semibold">Changes</h2>
          {data.changes.length === 0 ? <p className="text-sm text-ink3">{data.baseline ? "Configuration matches the baseline." : "Create a baseline to start tracking."}</p> :
            <ul className="grid gap-2">{data.changes.map((c) => <li key={c.device_id + c.setting} className="flex items-center justify-between rounded-xl border border-line p-3 text-sm"><span><b>{c.device_name}</b> · {c.setting}: {String(c.from)} → {String(c.to)}</span><Badge tone={c.regression ? "bad" : "good"}>{c.regression ? "security regression" : "improvement"}</Badge></li>)}</ul>}</section>
      </div>
      <SimulatedBanner />
    </>
  );
}
