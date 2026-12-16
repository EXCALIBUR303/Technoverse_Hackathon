"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, RotateCcw, Check } from "lucide-react";
import { post, useApi, type Devices, type Nova, type Simulation } from "@/lib/api";
import { Badge, Button, ErrorBox, Loading, PageHeader, ScoreRing, SimulatedBanner, riskTone } from "@/components/ui/primitives";
import { NetworkMap } from "@/components/features/NetworkMap";
import { NovaPanel } from "@/components/features/NovaPanel";

type Rules = { settings: Record<string, { label: string; weight: number; secure_value: boolean; why: string }> };

function Simulator() {
  const q = useSearchParams();
  const devs = useApi<Devices>("/devices");
  const rules = useApi<Rules>("/rules");
  const [deviceId, setDeviceId] = useState<string>(q.get("device") ?? "app-gateway");
  const [proposed, setProposed] = useState<Record<string, boolean>>({});
  const [sim, setSim] = useState<Simulation | null>(null);
  const [nova, setNova] = useState<Nova | null>(null);
  const [msg, setMsg] = useState("");
  const seeded = useRef(false);
  const device = devs.data?.devices.find((d) => d.device_id === deviceId);

  // Pre-apply the NOVA insight suggestion (?setting=debug) once devices have loaded.
  useEffect(() => {
    const s = q.get("setting");
    if (!seeded.current && devs.data && s && device && s in device.config) {
      seeded.current = true;
      setProposed({ [s]: !device.config[s] });
    }
  }, [devs.data, device, q]);

  useEffect(() => {
    if (!devs.data) return;
    let live = true;
    post<Simulation>("/simulate", { device_id: deviceId, config: proposed }).then((s) => live && setSim(s));
    post<Nova>("/nova", { topic: "simulation", device_id: deviceId, config: proposed }).then((n) => live && setNova(n));
    return () => { live = false; };
  }, [deviceId, proposed, devs.data]);

  const view = useMemo(() => (device ? { ...device.config, ...proposed } : {}), [device, proposed]);
  if (devs.error) return <ErrorBox error={devs.error} />;
  if (!devs.data || !device || !rules.data) return <Loading what="simulator" />;
  const rs = rules.data.settings;
  const dirty = Object.keys(proposed).length > 0;
  const toggle = (k: string) => setProposed((p) => { const n = { ...p }; const cur = k in n ? n[k] : device.config[k]; const next = !cur; if (next === device.config[k]) delete n[k]; else n[k] = next; return n; });

  const apply = async () => { const r = await post<Devices>("/simulate/apply", { device_id: deviceId, config: proposed }); devs.setData(r); setProposed({}); setMsg("Applied to the simulation. The network map and overview now use this configuration."); };
  const resetAll = async () => { const r = await post<Devices>("/simulate/reset"); devs.setData(r); setProposed({}); setMsg("Simulation reset to the original insecure demo configuration."); };

  return (
    <>
      <PageHeader eyebrow="What-If Risk Simulator" title="Change a setting. See the score move.">Pick a device, flip a configuration, and compare the secure and insecure outcomes. Scores come from transparent weighted rules — not a black box.</PageHeader>
      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Device">
        {devs.data.devices.map((d) => <button key={d.device_id} role="tab" aria-selected={d.device_id === deviceId} onClick={() => { setDeviceId(d.device_id); setProposed({}); setMsg(""); }} className={`rounded-full border px-4 py-1.5 text-sm font-medium ${d.device_id === deviceId ? "border-ink bg-ink text-white" : "border-line bg-surface hover:bg-surface2"}`}>{d.name}</button>)}
      </div>
      <div className="grid gap-6 xl:grid-cols-[340px_1fr_340px]">
        <section className="card p-5" aria-label="Configuration">
          <h2 className="font-semibold">{device.name} configuration</h2>
          <ul className="mt-4 grid gap-3">
            {Object.keys(device.config).map((k) => {
              const r = rs[k]; const on = view[k]; const secure = on === r.secure_value; const changed = k in proposed;
              return (
                <li key={k} className={`rounded-2xl border p-3 ${changed ? "border-violet bg-violetsoft/40" : "border-line"}`}>
                  <label className="flex cursor-pointer items-center justify-between gap-3">
                    <span><span className="block text-sm font-medium">{r.label}</span><span className="text-xs text-ink3">weight {r.weight} · {secure ? "secure" : "insecure"}</span></span>
                    <input type="checkbox" role="switch" checked={on} onChange={() => toggle(k)} aria-label={r.label} className="peer sr-only" />
                    <span aria-hidden className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${secure ? "bg-good" : "bg-bad"} before:absolute before:left-0.5 before:top-0.5 before:h-5 before:w-5 before:rounded-full before:bg-white before:transition-transform ${on ? "before:translate-x-5" : ""} peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-blue`} />
                  </label>
                  <p className="mt-2 text-xs text-ink2">{r.why}</p>
                </li>
              );
            })}
          </ul>
          <div className="mt-5 grid gap-2">
            <Button onClick={apply} disabled={!dirty}><Check className="h-4 w-4" /> Apply to simulation</Button>
            <Button variant="ghost" onClick={() => { setProposed({}); setMsg(""); }} disabled={!dirty}><RotateCcw className="h-4 w-4" /> Reset scenario</Button>
            <Button variant="ghost" onClick={resetAll}>Restore original demo state</Button>
          </div>
          {msg && <p role="status" className="mt-3 text-xs text-good">{msg}</p>}
        </section>

        <section className="grid gap-6" aria-label="Comparison">
          <div className="card p-6">
            <div className="flex flex-wrap items-center justify-center gap-6 md:gap-10">
              <div className="text-center"><p className="eyebrow mb-2">Before · {device.name}</p><ScoreRing score={sim?.device.before.score ?? device.score} /></div>
              <div className="text-center">
                <ArrowRight className="mx-auto h-6 w-6 text-ink3" />
                <p className={`tabular mt-1 text-3xl font-semibold ${!sim || sim.device.delta === 0 ? "text-ink3" : sim.device.delta > 0 ? "text-good" : "text-bad"}`} aria-live="polite">{sim ? `${sim.device.delta > 0 ? "+" : ""}${sim.device.delta}` : "…"}</p>
                <p className="text-xs text-ink3">device score change</p>
              </div>
              <div className="text-center"><p className="eyebrow mb-2">After (proposed)</p><ScoreRing score={sim?.device.after.score ?? device.score} /></div>
            </div>
            {sim && (
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-surface2 p-3"><p className="text-xs text-ink3">Overall network score</p><p className="tabular text-xl font-semibold">{sim.overall.before} → {sim.overall.after} <span className={sim.overall.delta >= 0 ? "text-good" : "text-bad"}>({sim.overall.delta > 0 ? "+" : ""}{sim.overall.delta})</span></p></div>
                <div className="rounded-2xl bg-surface2 p-3"><p className="text-xs text-ink3">Device risk level</p><p className="mt-1 flex flex-wrap items-center gap-1"><Badge tone={riskTone(sim.device.before.risk.id)}>{sim.device.before.risk.label}</Badge>→<Badge tone={riskTone(sim.device.after.risk.id)}>{sim.device.after.risk.label}</Badge></p></div>
                <div className="rounded-2xl bg-surface2 p-3"><p className="text-xs text-ink3">Affected components</p><p className="text-sm font-medium">{sim.affected_devices.length} ({sim.affected_devices.map((id) => devs.data!.devices.find((d) => d.device_id === id)?.name.split(" ")[0]).join(", ")})</p></div>
              </div>
            )}
          </div>
          <div className="card overflow-x-auto p-5">
            <h2 className="mb-3 font-semibold">Secure vs insecure comparison</h2>
            <table className="w-full text-left text-sm"><thead className="text-xs text-ink3"><tr><th className="py-1">Setting</th><th>Current</th><th>Proposed</th><th className="text-right">Penalty now → proposed</th></tr></thead>
              <tbody>{sim?.device.after.items.map((a) => { const b = sim.device.before.items.find((x) => x.key === a.key)!; return (
                <tr key={a.key} className="border-t border-line"><td className="py-2 font-medium">{a.label}</td><td>{b.value ? "ON" : "OFF"} <Badge tone={b.secure ? "good" : "bad"}>{b.secure ? "secure" : "insecure"}</Badge></td><td>{a.value ? "ON" : "OFF"} <Badge tone={a.secure ? "good" : "bad"}>{a.secure ? "secure" : "insecure"}</Badge></td><td className="tabular text-right">{b.penalty} → {a.penalty}</td></tr>); })}</tbody></table>
            {sim && sim.changes.length > 0 && <p className="mt-3 text-sm text-ink2">Changes: {sim.changes.map((c) => `${c.label} ${c.from ? "TRUE" : "FALSE"} → ${c.to ? "TRUE" : "FALSE"}`).join("; ")}</p>}
          </div>
          <div className="card p-3"><NetworkMap compact devices={devs.data.devices} edges={devs.data.edges} selected={deviceId} highlight={sim?.affected_devices ?? []} onSelect={(id) => { setDeviceId(id); setProposed({}); }} /></div>
        </section>

        <aside className="grid content-start gap-4"><NovaPanel nova={nova} title="NOVA explains this scenario" /></aside>
      </div>
      <SimulatedBanner>{sim?.disclaimer} Scores use the weights in <code>shared/scoring-rules.json</code>.</SimulatedBanner>
    </>
  );
}
export default function Page() { return <Suspense fallback={<Loading what="simulator" />}><Simulator /></Suspense>; }
