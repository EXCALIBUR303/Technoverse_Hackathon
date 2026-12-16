"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Crosshair } from "lucide-react";
import { useApi, type Devices } from "@/lib/api";
import { Badge, Button, ErrorBox, Loading, PageHeader, SimulatedBanner, statusColor } from "@/components/ui/primitives";
import { NetworkMap } from "@/components/features/NetworkMap";

const AssetStage = dynamic(() => import("@/components/3d/AssetStage"), { ssr: false, loading: () => <Loading what="3D stage" /> });

function World() {
  const q = useSearchParams();
  const { data, error } = useApi<Devices>("/devices");
  const [selected, setSelected] = useState<string | null>(q.get("device"));
  const [view, setView] = useState<"network" | "3d">("network");
  const [focus, setFocus] = useState(false);
  const [expanded, setExpanded] = useState(false);
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="world" />;
  const d = data.devices.find((x) => x.device_id === selected) ?? null;
  return (
    <>
      <PageHeader eyebrow="Cyber World" title="Your digital infrastructure" right={
        <div className="flex gap-1 rounded-full border border-line bg-surface p-1" role="tablist" aria-label="View">
          {([["network", "Network map"], ["3d", "3D stage"]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)} className={`rounded-full px-4 py-1.5 text-sm font-medium ${view === k ? "bg-ink text-white" : "text-ink2"}`}>{l}</button>
          ))}
        </div>}>Select any device to inspect it. The 3D stage renders Tripo-generated GLB models once they are installed; until then each slot is an honest “asset pending” card.</PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="rounded-[28px] bg-gradient-to-b from-night to-night2 p-4">
          <div className="mb-3 flex items-center justify-between text-white">
            <p className="text-sm text-white/70">Overall score <b className="tabular text-white">{Math.round(data.overall.score)}</b> · {data.overall.risk.label} risk</p>
            <div className="flex gap-2">
              <button onClick={() => setFocus((v) => !v)} aria-pressed={focus} className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium ${focus ? "bg-white text-ink" : "bg-white/10"}`}><Crosshair className="h-3.5 w-3.5" /> Focus mode</button>
              <button onClick={() => { setSelected(null); setFocus(false); }} className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium">Reset view</button>
            </div>
          </div>
          {view === "network" ? <NetworkMap dark devices={data.devices} edges={data.edges} selected={selected} onSelect={setSelected} focus={focus} className="min-h-[420px]" />
            : <div className="h-[520px]"><AssetStage devices={data.devices} selected={selected} onSelect={setSelected} focus={focus} /></div>}
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-white/70">{["healthy", "warning", "critical", "isolated"].map((s) => <span key={s} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: statusColor(s) }} />{s}</span>)}</div>
        </div>
        <aside className="card self-start p-5" aria-live="polite">
          {!d ? <p className="text-sm text-ink3">Select a device to see its status, issues and actions.</p> : (
            <>
              <div className="flex items-start justify-between"><div><p className="eyebrow">{d.zone} zone</p><h2 className="text-xl font-semibold">{d.name}</h2></div><Badge tone={d.status === "healthy" ? "good" : d.status === "warning" ? "warn" : d.status === "isolated" ? "violet" : "bad"}>{d.status}</Badge></div>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-xl bg-surface2 p-2"><dt className="text-[11px] text-ink3">Score</dt><dd className="tabular text-xl font-semibold">{Math.round(d.score)}</dd></div>
                <div className="rounded-xl bg-surface2 p-2"><dt className="text-[11px] text-ink3">Connected</dt><dd className="tabular text-xl font-semibold">{String(d.connected.length).padStart(2, "0")}</dd></div>
                <div className="rounded-xl bg-surface2 p-2"><dt className="text-[11px] text-ink3">Incidents</dt><dd className="tabular text-xl font-semibold">{d.open_incidents.length}</dd></div>
              </dl>
              {d.open_incidents[0] && <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm">Issue: {d.open_incidents[0].event_type} ({d.open_incidents[0].severity}) in the synthetic environment.</p>}
              {expanded && <ul className="mt-4 grid gap-2">{d.items.map((i) => <li key={i.key} className="rounded-xl border border-line p-2 text-xs"><b>{i.label}</b> — {i.value ? "ON" : "OFF"} · {i.secure ? "secure" : `insecure (-${i.penalty})`}</li>)}</ul>}
              <div className="mt-5 grid gap-2">
                <Button variant="ghost" onClick={() => setExpanded((v) => !v)}>{expanded ? "Hide device details" : "Inspect Device"}</Button>
                <Link href={d.open_incidents[0] ? `/investigation?incident=${encodeURIComponent(d.open_incidents[0].id)}` : "/investigation"} className="rounded-full border border-line px-5 py-2.5 text-center text-sm font-medium hover:bg-surface2">View Security Events</Link>
                <Link href={`/nova?device=${d.device_id}`} className="rounded-full bg-violetsoft px-5 py-2.5 text-center text-sm font-medium text-violet">Ask NOVA</Link>
                <Link href={`/simulator?device=${d.device_id}`} className="rounded-full bg-brand px-5 py-2.5 text-center text-sm font-medium text-white">Open in Risk Simulator</Link>
              </div>
            </>
          )}
        </aside>
      </div>
      <SimulatedBanner />
    </>
  );
}
export default function Page() { return <Suspense fallback={<Loading what="world" />}><World /></Suspense>; }
