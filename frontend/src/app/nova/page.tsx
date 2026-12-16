"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { post, useApi, type Devices, type Incident, type Nova } from "@/lib/api";
import { Button, ErrorBox, Loading, PageHeader, SimulatedBanner } from "@/components/ui/primitives";
import { NovaPanel } from "@/components/features/NovaPanel";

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
  const ask = async () => { setBusy(true); setOut(null); try { setOut(await post<Nova>("/nova", { topic: ctx, incident_id: incId, device_id: device, question: question || undefined, config: {} })); } finally { setBusy(false); } };
  return (
    <>
      <div className="mb-8 grid items-center gap-6 rounded-[32px] bg-night p-8 text-white md:grid-cols-[auto_1fr]">
        <svg viewBox="0 0 120 120" className="h-28 w-28" role="img" aria-label="NOVA identity mark: faceted core with orbiting rings"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#d9c9ff" /><stop offset="1" stopColor="#7c5cff" /></linearGradient></defs>
          <ellipse cx="60" cy="60" rx="52" ry="18" fill="none" stroke="#7c5cff" strokeOpacity=".6" transform="rotate(-25 60 60)" /><ellipse cx="60" cy="60" rx="52" ry="18" fill="none" stroke="#12a8b5" strokeOpacity=".5" transform="rotate(35 60 60)" />
          <path d="M60 22 L88 44 L80 82 L40 82 L32 44 Z" fill="url(#g)" /><path d="M60 22 L60 60 L88 44 M60 60 L80 82 M60 60 L40 82 M60 60 L32 44" stroke="#0b1020" strokeOpacity=".35" fill="none" /></svg>
        <div><p className="eyebrow !text-violet">NOVA · AI security analyst</p><h1 className="mt-1 text-3xl font-semibold md:text-4xl">Ask about real findings, not generic security.</h1>
          <p className="mt-2 max-w-2xl text-white/70">NOVA only explains detections, scores and scan results this app has computed. Mode: <b className="text-white">{health.data?.nova_provider === "gemini" ? "Live AI (Gemini)" : "Demo mode (no API key configured)"}</b></p></div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <section className="card self-start p-5">
          <PageHeader title="Context" />
          <div className="grid gap-3 text-sm">
            <label className="grid gap-1">Analyse<select className="rounded-xl border border-line bg-surface p-2" value={ctx} onChange={(e) => setCtx(e.target.value as Ctx)}><option value="incident">An incident</option><option value="simulation">A device in the simulator</option><option value="scan">The sample config scan</option><option value="general">General</option></select></label>
            {ctx === "incident" && <label className="grid gap-1">Incident<select className="rounded-xl border border-line bg-surface p-2" value={incId} onChange={(e) => setIncident(e.target.value)}>{inc.data.incidents.map((i) => <option key={i.id} value={i.id}>{i.event_type} · {i.affected_system}</option>)}</select></label>}
            {ctx === "simulation" && <label className="grid gap-1">Device<select className="rounded-xl border border-line bg-surface p-2" value={device} onChange={(e) => setDevice(e.target.value)}>{dev.data.devices.map((d) => <option key={d.device_id} value={d.device_id}>{d.name}</option>)}</select></label>}
            <label className="grid gap-1">Optional question<input className="rounded-xl border border-line bg-surface p-2" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Why does this matter?" /></label>
            <Button variant="violet" onClick={ask} disabled={busy}>{busy ? "Analysing…" : "Ask NOVA"}</Button>
          </div>
        </section>
        {out ? <NovaPanel nova={out} /> : <div className="card grid place-items-center p-10 text-center text-ink3">Choose a context and ask NOVA. Answers follow five parts: what happened, why it matters, evidence, what to do, what you can learn.</div>}
      </div>
      <SimulatedBanner />
    </>
  );
}
export default function Page() { return <Suspense fallback={<Loading what="NOVA" />}><Analyst /></Suspense>; }
