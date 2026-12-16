"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { api, post, useApi, type Incident, type Nova } from "@/lib/api";
import { Badge, Button, ErrorBox, Loading, PageHeader, SimulatedBanner, sevTone } from "@/components/ui/primitives";
import { NovaPanel } from "@/components/features/NovaPanel";

const AssetViewer = dynamic(() => import("@/components/3d/AssetViewer"), { ssr: false, loading: () => <div className="stage mt-4 h-48 !rounded-2xl" /> });
/** Tripo model for each synthetic device. */
const DEVICE_ASSET: Record<string, string> = { core: "network-core", firewall: "firewall", "app-gateway": "gateway-router", "identity-gateway": "auth-gateway", "web-server": "server-rack", "data-vault": "data-vault", workstation: "workstation", "cloud-storage": "cloud-infra" };

const ACTIONS = [["mark_reviewed", "Mark as reviewed"], ["account_protection", "Simulate account protection"], ["isolate_device", "Simulate isolating device"]] as const;

function Lab() {
  const q = useSearchParams();
  const list = useApi<{ incidents: Incident[] }>("/incidents");
  const [sel, setSel] = useState<string | null>(q.get("incident"));
  const [nova, setNova] = useState<Nova | null>(null);
  const [report, setReport] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const incidents = list.data?.incidents ?? [];
  const inc = incidents.find((i) => i.id === sel) ?? incidents[0];

  useEffect(() => {
    if (!inc) return;
    let live = true;
    post<Nova>("/nova", { topic: "incident", incident_id: inc.id }).then((n) => live && setNova(n));
    return () => { live = false; };
  }, [inc?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (list.error) return <ErrorBox error={list.error} />;
  if (!list.data) return <Loading what="incidents" />;
  const act = async (a: string) => { if (!inc) return; setBusy(true); try { await post(`/incidents/${encodeURIComponent(inc.id)}/action`, { action: a }); list.reload(); } finally { setBusy(false); } };
  const makeReport = async () => setReport(await api<string>(`/incidents/${encodeURIComponent(inc!.id)}/report`));

  return (
    <>
      <PageHeader eyebrow="Investigation Lab" title="Triage, evidence, response">Every incident is produced by deterministic detection rules over synthetic events. Actions below are simulated.</PageHeader>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <nav aria-label="Incidents" className="card self-start p-2">
          {incidents.map((i) => (
            <button key={i.id} onClick={() => { setSel(i.id); setReport(null); setNova(null); }} aria-current={i.id === inc?.id} className={`block w-full rounded-xl p-3 text-left ${i.id === inc?.id ? "bg-surface2 ring-1 ring-line" : "hover:bg-surface2"}`}>
              <div className="flex items-center justify-between gap-2"><span className="text-sm font-medium">{i.event_type}</span><Badge tone={sevTone(i.severity)}>{i.severity}</Badge></div>
              <div className="mt-1 flex items-center justify-between text-xs text-ink3"><span>{i.affected_system}</span><span>{i.status}</span></div>
            </button>
          ))}
        </nav>
        {inc && (
          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="grid gap-6">
              <section className="card p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><p className="eyebrow">{inc.id}</p><h2 className="text-2xl font-semibold">{inc.event_type}</h2></div>
                  <div className="flex gap-2"><Badge tone={sevTone(inc.severity)}>{inc.severity}</Badge><Badge tone={inc.status === "open" ? "warn" : "good"}>{inc.status}</Badge></div>
                </div>
                <AssetViewer ids={[DEVICE_ASSET[inc.affected_system] ?? "inspection-device"]} className="stage mt-4 h-48 !rounded-2xl" />
                <p className="mt-3 text-ink2">{inc.detection_reason}</p>
                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                  <div className="rounded-xl bg-surface2 p-3"><div className="text-xs text-ink3">Affected infrastructure</div><Link className="font-medium text-blue" href={`/world?device=${inc.affected_system}`}>{inc.affected_system}</Link></div>
                  <div className="rounded-xl bg-surface2 p-3"><div className="text-xs text-ink3">User / Source IP</div><div className="font-medium">{inc.user ?? "—"} · {inc.source_ip ?? "—"}</div></div>
                  <div className="rounded-xl bg-surface2 p-3"><div className="text-xs text-ink3">First seen</div><div className="font-medium">{inc.timestamp}</div></div>
                </div>
                <h3 className="mt-5 font-semibold">Risk assessment</h3>
                <p className="text-sm text-ink2">Severity <b>{inc.severity}</b>. Recommended: {inc.recommended_action}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {ACTIONS.map(([a, l]) => <Button key={a} variant="ghost" disabled={busy} onClick={() => act(a)}>{l}</Button>)}
                  <Button variant="dark" onClick={makeReport}>Generate investigation report</Button>
                </div>
                {inc.actions.length > 0 && <ul className="mt-3 grid gap-1 text-xs text-good">{inc.actions.map((a, i) => <li key={i}>✓ {a.note}</li>)}</ul>}
              </section>
              <section className="card p-6">
                <h3 className="mb-3 font-semibold">Event timeline</h3>
                <ol className="relative grid gap-3 border-l border-line pl-5">
                  {inc.evidence.map((e) => <li key={e.event_id} className="relative text-sm"><span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full bg-blue" /><span className="tabular text-xs text-ink3">{e.timestamp}</span><br />{e.detail}</li>)}
                </ol>
              </section>
              <section className="card overflow-x-auto p-6" tabIndex={0} aria-label="Evidence table">
                <h3 className="mb-3 font-semibold">Evidence · synthetic security logs</h3>
                <table className="w-full min-w-[480px] text-left font-mono text-xs [&_td]:py-2 [&_td]:pr-3 [&_td]:align-top [&_th]:pr-3"><thead className="text-ink3"><tr><th>ID</th><th>Time</th><th>Detail</th><th>User · source</th></tr></thead>
                  <tbody>{inc.evidence.map((e) => <tr key={e.event_id} className="border-t border-line"><td className="whitespace-nowrap">{e.event_id}</td><td className="whitespace-nowrap">{e.timestamp}</td><td><span className="font-sans">{e.detail}</span><span className="block text-ink3">{e.event_type}</span></td><td>{e.user}<span className="block text-ink3">{e.source_ip}</span></td></tr>)}</tbody></table>
              </section>
              {report && <section className="card p-6"><div className="mb-2 flex justify-between"><h3 className="font-semibold">Investigation report</h3>
                <a className="text-sm text-blue" download={`${inc.id}.md`} href={`data:text/markdown;charset=utf-8,${encodeURIComponent(report)}`}>Download .md</a></div><pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-xl bg-surface2 p-4 text-xs">{report}</pre></section>}
            </div>
            <NovaPanel nova={nova} title="NOVA on this incident" />
          </div>
        )}
      </div>
      <SimulatedBanner>All incidents, users and IPs are fictional. Containment actions are simulated and change only this demo’s state.</SimulatedBanner>
    </>
  );
}
export default function Page() { return <Suspense fallback={<Loading what="lab" />}><Lab /></Suspense>; }
