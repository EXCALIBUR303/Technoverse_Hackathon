"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Crosshair, X } from "lucide-react";
import { useApi, type Devices } from "@/lib/api";
import { ErrorBox, Loading, SimulatedBanner, statusColor } from "@/components/ui/primitives";
import { NetworkMap } from "@/components/features/NetworkMap";

const AssetStage = dynamic(() => import("@/components/3d/AssetStage"), { ssr: false, loading: () => <div className="grid h-full place-items-center text-sm text-white/60" role="status">Loading 3D world…</div> });

const CHIP = "rounded-full px-3.5 py-1.5 text-xs font-semibold";

function World() {
  const q = useSearchParams();
  const { data, error } = useApi<Devices>("/devices");
  const [selected, setSelected] = useState<string | null>(q.get("device"));
  const [view, setView] = useState<"3d" | "network">("3d");
  const [focus, setFocus] = useState(false);
  const [expanded, setExpanded] = useState(false);
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="world" />;
  const d = data.devices.find((x) => x.device_id === selected) ?? null;
  return (
    <div className="rise grid gap-4">
      <section className="stage" aria-label="Cyber World">
        <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-0">
          <div>
            <h1 className="text-2xl font-semibold md:text-3xl">Cyber World</h1>
            <p className="mt-1 text-sm text-white/65">Network score <b className="tabular text-white">{Math.round(data.overall.score)}</b>, {data.overall.risk.label.toLowerCase()} risk. Select a device to inspect it.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="flex rounded-full bg-white/10 p-0.5" role="tablist" aria-label="View">
              {([["3d", "3D world"], ["network", "Network map"]] as const).map(([k, l]) => (
                <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)} data-motion className={`${CHIP} ${view === k ? "bg-white text-night" : "text-white/80 hover:text-white"}`}>{l}</button>
              ))}
            </div>
            <button onClick={() => setFocus((v) => !v)} aria-pressed={focus} disabled={!d} data-motion className={`${CHIP} flex items-center gap-1.5 disabled:opacity-40 ${focus && d ? "bg-white text-night" : "bg-white/10 hover:bg-white/20"}`}><Crosshair className="h-3.5 w-3.5" /> Focus mode</button>
            <button onClick={() => { setSelected(null); setFocus(false); setExpanded(false); }} data-motion className={`${CHIP} bg-white/10 hover:bg-white/20`}>Reset view</button>
          </div>
        </div>

        <div className="lg:flex">
          <div className="h-[460px] min-w-0 flex-1 md:h-[600px]">
            {view === "3d" ? <AssetStage devices={data.devices} edges={data.edges} selected={selected} onSelect={setSelected} focus={focus} />
              : <div className="p-4"><NetworkMap dark devices={data.devices} edges={data.edges} selected={selected} onSelect={setSelected} focus={focus} /></div>}
          </div>
          {d && (
            <aside className="m-3 self-start rounded-[20px] bg-surface p-5 text-ink lg:w-[340px] lg:shrink-0" aria-live="polite" aria-label={`${d.name} details`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="eyebrow">{d.zone} zone</p>
                  <h2 className="text-xl font-semibold">{d.name}</h2>
                </div>
                <button onClick={() => setSelected(null)} aria-label="Close device details" className="grid h-8 w-8 place-items-center rounded-full border border-line hover:bg-surface2"><X className="h-4 w-4" /></button>
              </div>
              <p className="mt-2 flex items-center gap-2 text-sm font-medium capitalize"><span className="h-2.5 w-2.5 rounded-full" style={{ background: statusColor(d.status) }} />{d.status}</p>
              <dl className="mt-3 grid grid-cols-3 divide-x divide-line border-y border-line py-3 text-center">
                {([["Score", Math.round(d.score)], ["Connected", d.connected.length], ["Incidents", d.open_incidents.length]] as const).map(([k, v]) => (
                  <div key={k}><dd className="tabular font-display text-2xl font-semibold">{v}</dd><dt className="text-[11px] text-ink3">{k}</dt></div>
                ))}
              </dl>
              {d.open_incidents[0] && <p className="mt-3 text-sm"><b className={d.open_incidents[0].severity === "critical" ? "text-bad" : "text-warn"}>{d.open_incidents[0].severity}:</b> {d.open_incidents[0].event_type} in the synthetic environment.</p>}
              {expanded && <ul className="mt-3 max-h-44 overflow-y-auto">{d.items.map((i) => <li key={i.key} className="flex justify-between gap-3 border-t border-line py-2 text-xs"><span className="font-medium">{i.label}: {i.value ? "ON" : "OFF"}</span><span className={i.secure ? "text-good" : "text-bad"}>{i.secure ? "secure" : `-${i.penalty}`}</span></li>)}</ul>}
              <div className="mt-4 grid gap-2">
                <Link href={`/simulator?device=${d.device_id}`} data-motion className="flex items-center justify-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-ink hover:brightness-95">Open in Risk Simulator <ArrowRight className="h-4 w-4" /></Link>
                <Link href={`/nova?device=${d.device_id}`} data-motion className="rounded-full bg-violetsoft px-5 py-2.5 text-center text-sm font-semibold text-violet">Ask NOVA</Link>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setExpanded((v) => !v)} data-motion className="rounded-full border border-line px-3 py-2 text-xs font-semibold hover:bg-surface2">{expanded ? "Hide details" : "Inspect Device"}</button>
                  <Link href={d.open_incidents[0] ? `/investigation?incident=${encodeURIComponent(d.open_incidents[0].id)}` : "/investigation"} data-motion className="rounded-full border border-line px-3 py-2 text-center text-xs font-semibold hover:bg-surface2">View Security Events</Link>
                </div>
              </div>
            </aside>
          )}
        </div>

        <div className="flex gap-1.5 overflow-x-auto border-t border-white/10 p-3" aria-label="Devices">
          {data.devices.map((x) => (
            <button key={x.device_id} onClick={() => setSelected(x.device_id)} aria-pressed={x.device_id === selected} data-motion className={`${CHIP} flex shrink-0 items-center gap-1.5 ${x.device_id === selected ? "bg-white text-night" : "bg-white/10 hover:bg-white/20"}`}>
              <span className="h-2 w-2 rounded-full" style={{ background: statusColor(x.status) }} />{x.name} <span className="tabular font-mono opacity-60">{Math.round(x.score)}</span>
            </button>
          ))}
        </div>
      </section>
      <SimulatedBanner />
    </div>
  );
}
export default function Page() { return <Suspense fallback={<Loading what="world" />}><World /></Suspense>; }
