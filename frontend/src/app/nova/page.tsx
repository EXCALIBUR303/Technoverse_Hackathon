"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { post, useApi, type Devices, type Incident, type Nova } from "@/lib/api";
import { Button, ErrorBox, Loading, SimulatedBanner } from "@/components/ui/primitives";
import { NovaPanel } from "@/components/features/NovaPanel";
import dynamic from "next/dynamic";

const AssetViewer = dynamic(() => import("@/components/3d/AssetViewer"), { ssr: false, loading: () => <div className="h-52 md:w-64" /> });

type Ctx = "incident" | "simulation" | "scan" | "general";
function Analyst() {
  const q = useSearchParams();
  const inc = useApi<{ incidents: Incident[] }>("/incidents");
  const dev = useApi<Devices>("/devices");
  const health = useApi<{ nova_provider: string }>("/health");
  const [ctx, setCtx] = useState<Ctx>(q.get("device") ? "simulation" : "incident");
  const [incident, setIncident] = useState(q.get("incident") ?? "");
  const [device, setDevice] = useState(q.get("device") ?? "app-gateway");
  const [question, setQuestion] = useState("");
  const [out, setOut] = useState<Nova | null>(null);
  const [busy, setBusy] = useState(false);
  if (inc.error) return <ErrorBox error={inc.error} />;
  if (!inc.data || !dev.data) return <Loading what="NOVA" />;
  const incId = incident || inc.data.incidents[0]?.id;
  const ask = async (topic: Ctx = ctx) => { setCtx(topic); setBusy(true); setOut(null); try { setOut(await post<Nova>("/nova", { topic, incident_id: incId, device_id: device, question: question || undefined, config: {} })); } finally { setBusy(false); } };
  return (
    <>
      <div className="stage mb-8 grid items-center gap-6 p-6 md:grid-cols-[auto_1fr] md:p-8">
        <AssetViewer ids={["nova-core"]} float className="h-52 w-full md:w-64" />
        <div><p className="eyebrow !text-[var(--nova-on-night)]">NOVA · AI security analyst</p><h1 className="display mt-2 text-4xl md:text-5xl">Ask about real findings, not generic security.</h1>
          <p className="mt-2 max-w-2xl text-white/70">NOVA only explains detections, scores and scan results this app has computed. Mode: <b className="text-white">{health.data?.nova_provider === "gemini" ? "Live AI (Gemini)" : "Demo mode (no API key configured)"}</b></p></div>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <section className="card self-start p-5">
          <h2 className="mb-4 text-xl font-semibold">Context</h2>
          <div className="grid grid-cols-1 gap-3 text-sm">
            <label className="grid grid-cols-1 gap-1">Analyse<select className="rounded-xl border border-line bg-surface p-2" value={ctx} onChange={(e) => setCtx(e.target.value as Ctx)}><option value="incident">An incident</option><option value="simulation">A device in the simulator</option><option value="scan">The sample config scan</option><option value="general">General</option></select></label>
            {ctx === "incident" && <label className="grid grid-cols-1 gap-1">Incident<select className="rounded-xl border border-line bg-surface p-2" value={incId} onChange={(e) => setIncident(e.target.value)}>{inc.data.incidents.map((i) => <option key={i.id} value={i.id}>{i.event_type} · {i.affected_system}</option>)}</select></label>}
            {ctx === "simulation" && <label className="grid grid-cols-1 gap-1">Device<select className="rounded-xl border border-line bg-surface p-2" value={device} onChange={(e) => setDevice(e.target.value)}>{dev.data.devices.map((d) => <option key={d.device_id} value={d.device_id}>{d.name}</option>)}</select></label>}
            <label className="grid grid-cols-1 gap-1">Optional question<input className="rounded-xl border border-line bg-surface p-2" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Why does this matter?" /></label>
            <Button variant="violet" onClick={() => ask()} disabled={busy}>{busy ? "Analysing…" : "Ask NOVA"}</Button>
          </div>
        </section>
        {out ? <NovaPanel nova={out} /> : (
          <div className="card p-6 md:p-8">
            <h2 className="text-xl font-semibold">Start with one of these</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {([["incident", "Explain the selected incident"], ["simulation", "Explain a device's settings"], ["scan", "Explain the sample scan"]] as const).map(([topic, label]) => (
                <button key={topic} type="button" onClick={() => ask(topic)} disabled={busy} data-motion className="rounded-full border border-line px-4 py-2 text-sm font-medium hover:border-ink">{label}</button>
              ))}
            </div>
            <p className="mt-8 text-sm text-ink3">Every answer has five parts:</p>
            <ol className="mt-2 list-inside list-decimal text-sm">
              {["What happened", "Why it matters", "Evidence", "What to do", "What you can learn"].map((part) => <li key={part} className="border-b border-line py-2.5">{part}</li>)}
            </ol>
          </div>
        )}
      </div>
      <SimulatedBanner />
    </>
  );
}
export default function Page() { return <Suspense fallback={<Loading what="NOVA" />}><Analyst /></Suspense>; }
