"use client";
import { useApi } from "@/lib/api";
import { Badge, ErrorBox, Loading, PageHeader, SimulatedBanner } from "@/components/ui/primitives";

type A = { id: string; name: string; purpose: string; permissions: string[]; needed: string[]; excessive_permissions: string[]; shares_data_with_third_parties: boolean; privacy_risk_points: number; risk_level: string };

export default function Privacy() {
  const { data, error } = useApi<{ apps: A[] }>("/privacy");
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="privacy" />;
  return (
    <>
      <PageHeader eyebrow="Privacy Center" title="Do permissions match purpose?">Each fictional app’s requested permissions are compared with what its stated purpose needs. Anything extra counts toward privacy risk.</PageHeader>
      <div className="grid gap-5 md:grid-cols-2">{data.apps.map((a) => (
        <article key={a.id} className="card p-6"><div className="flex items-start justify-between gap-2"><div><h2 className="text-lg font-semibold">{a.name}</h2><p className="text-sm text-ink2">{a.purpose}</p></div><Badge tone={a.risk_level === "high" ? "bad" : a.risk_level === "medium" ? "warn" : "good"}>{a.risk_level} risk</Badge></div>
          <div className="mt-4 flex flex-wrap gap-1.5">{a.permissions.map((p) => <span key={p} className={`rounded-full border px-2.5 py-0.5 text-xs ${a.excessive_permissions.includes(p) ? "border-badline bg-badsoft text-badstrong" : "border-line bg-surface2"}`}>{p.replace(/_/g, " ")}{a.excessive_permissions.includes(p) ? " · not needed" : ""}</span>)}</div>
          <p className="mt-3 text-xs text-ink3">Shares data with third parties: <b>{a.shares_data_with_third_parties ? "yes" : "no"}</b> · {a.privacy_risk_points} risk points</p></article>))}</div>
      <SimulatedBanner>All apps are fictional.</SimulatedBanner>
    </>
  );
}
