"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { ArrowRight, Check, RotateCcw, ShieldCheck } from "lucide-react";
import { post, useApi, type Devices, type Nova, type Simulation } from "@/lib/api";
import {
  Badge,
  Button,
  ErrorBox,
  Loading,
  PageHeader,
  SimulatedBanner,
  riskTone,
  statusColor,
} from "@/components/ui/primitives";
import { NovaPanel } from "@/components/features/NovaPanel";
import { deviceLabel, formatDelta, formatPenalty, formatScore, formatSettingState } from "@/lib/format";

const AssetStage = dynamic(() => import("@/components/3d/AssetStage"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center text-sm text-white/60" role="status">
      Loading 3D network…
    </div>
  ),
});

type Rules = {
  settings: Record<string, { label: string; weight: number; secure_value: boolean; why: string }>;
};

function RiskTrajectoryTrack({ before, after }: { before: number; after: number }) {
  const b = Math.max(0, Math.min(100, before));
  const a = Math.max(0, Math.min(100, after));
  const left = Math.min(b, a);
  const width = Math.abs(a - b);
  const improved = a > b;
  const regressed = a < b;

  return (
    <div className="px-4 pb-4 sm:px-5" aria-hidden="true">
      <div className="relative h-2.5 w-full rounded-full bg-white/10">
        <span className="absolute inset-y-0 left-0 w-[40%] rounded-l-full bg-[var(--status-critical)]/25" />
        <span className="absolute inset-y-0 left-[40%] w-[25%] bg-[var(--status-warning)]/25" />
        <span className="absolute inset-y-0 left-[65%] w-[20%] bg-[var(--blue)]/30" />
        <span className="absolute inset-y-0 left-[85%] w-[15%] rounded-r-full bg-[var(--status-healthy)]/30" />

        {width > 0.2 && (
          <span
            style={{ left: `${left}%`, width: `${width}%`, transition: "all 0.35s cubic-bezier(0.2, 0.7, 0.2, 1)" }}
            className={`absolute inset-y-0 rounded-full ${
              improved
                ? "bg-[var(--delta-up)] shadow-[0_0_12px_rgba(31,206,157,0.6)]"
                : regressed
                  ? "bg-[var(--delta-down)] shadow-[0_0_12px_rgba(255,107,112,0.6)]"
                  : ""
            }`}
          />
        )}

        <span
          title={`Before: ${Math.round(b)}`}
          style={{ left: `${b}%` }}
          className="absolute top-1/2 h-3.5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/55"
        />
        <span
          title={`After: ${Math.round(a)}`}
          style={{ left: `${a}%`, transition: "left 0.35s cubic-bezier(0.2, 0.7, 0.2, 1)" }}
          className="absolute top-1/2 h-4 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow ring-2 ring-night"
        />
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[10px] text-white/50">
        <span>0 · Critical</span>
        <span>40 · High</span>
        <span>65 · Moderate</span>
        <span>85 · Low</span>
        <span>100</span>
      </div>
    </div>
  );
}

function Simulator() {
  const q = useSearchParams();
  const devs = useApi<Devices>("/devices");
  const rules = useApi<Rules>("/rules");
  const [deviceId, setDeviceId] = useState<string>(q.get("device") ?? "app-gateway");
  const [proposed, setProposed] = useState<Record<string, boolean>>({});
  const [sim, setSim] = useState<Simulation | null>(null);
  const [nova, setNova] = useState<Nova | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const seeded = useRef(false);
  const device = devs.data?.devices.find((d) => d.device_id === deviceId);

  // Pre-apply the NOVA insight suggestion (?setting=debug) once devices have loaded.
  useEffect(() => {
    const s = q.get("setting");
    if (!seeded.current && devs.data && device && s && s in device.config) {
      seeded.current = true;
      setProposed({ [s]: !device.config[s] });
    }
  }, [devs.data, device, q]);

  useEffect(() => {
    if (!devs.data) return;
    let live = true;
    post<Simulation>("/simulate", { device_id: deviceId, config: proposed })
      .then((s) => {
        if (live) {
          setErr("");
          setSim(s);
        }
      })
      .catch((e: Error) => {
        if (live) setErr(`Simulation update failed (${e.message}).`);
      });
    post<Nova>("/nova", { topic: "simulation", device_id: deviceId, config: proposed })
      .then((n) => {
        if (live) setNova(n);
      })
      .catch((e: Error) => {
        if (live) setErr((prev) => prev || `NOVA explanation unavailable (${e.message}).`);
      });
    return () => {
      live = false;
    };
  }, [deviceId, proposed, devs.data]);

  const view = useMemo(() => (device ? { ...device.config, ...proposed } : {}), [device, proposed]);

  if (devs.error) return <ErrorBox error={devs.error} />;
  if (!devs.data || !device || !rules.data) return <Loading what="simulator" />;

  const rs = rules.data.settings;
  const dirty = Object.keys(proposed).length > 0;
  const totalWeight = Object.keys(device.config).reduce((sum, k) => sum + (rs[k]?.weight ?? 0), 0);
  const hasInsecure = Object.keys(device.config).some((k) => view[k] !== rs[k]?.secure_value);

  // Preview updated halo and score while changes are proposed.
  const preview = devs.data.devices.map((d) => {
    if (d.device_id !== deviceId || !dirty || !sim) return d;
    const risk = sim.device.after.risk.id;
    const status =
      d.status === "isolated"
        ? ("isolated" as const)
        : risk === "critical" || d.open_incidents.some((i) => i.severity === "critical")
          ? ("critical" as const)
          : d.open_incidents.length || risk === "high" || risk === "moderate"
            ? ("warning" as const)
            : ("healthy" as const);
    return { ...d, score: sim.device.after.score, status };
  });

  const toggle = (k: string) => {
    setMsg("");
    setProposed((p) => {
      const n = { ...p };
      const cur = k in n ? n[k] : device.config[k];
      const next = !cur;
      if (next === device.config[k]) delete n[k];
      else n[k] = next;
      return n;
    });
  };

  const previewHardened = () => {
    setMsg("");
    const next: Record<string, boolean> = {};
    for (const k of Object.keys(device.config)) {
      const sec = rs[k].secure_value;
      if (device.config[k] !== sec) next[k] = sec;
    }
    setProposed(next);
  };

  const apply = async () => {
    setSaving(true);
    setErr("");
    try {
      const r = await post<Devices>("/simulate/apply", { device_id: deviceId, config: proposed });
      devs.setData(r);
      setProposed({});
      setMsg("Applied to the simulation. The network map and overview now use this configuration.");
    } catch (e) {
      setErr(`Could not apply configuration (${(e as Error).message}).`);
    } finally {
      setSaving(false);
    }
  };

  const resetAll = async () => {
    setSaving(true);
    setErr("");
    try {
      const r = await post<Devices>("/simulate/reset");
      devs.setData(r);
      setProposed({});
      setMsg("Simulation reset to the original insecure demo configuration.");
    } catch (e) {
      setErr(`Could not reset simulation (${(e as Error).message}).`);
    } finally {
      setSaving(false);
    }
  };

  const beforeScore = sim ? sim.device.before.score : device.score;
  const afterScore = sim ? sim.device.after.score : device.score;
  const deviceDelta = sim ? sim.device.delta : 0;

  return (
    <>
      <PageHeader eyebrow="What-If Risk Simulator" title="Change a setting. See the score move.">
        Pick a device, flip a configuration, and compare the secure and insecure outcomes. Scores come from transparent
        weighted rules — not a black box.
      </PageHeader>

      <div
        className="no-scrollbar mb-6 flex gap-1.5 overflow-x-auto pb-1 xl:flex-wrap xl:overflow-visible"
        role="tablist"
        aria-label="Device"
      >
        {devs.data.devices.map((d) => {
          const on = d.device_id === deviceId;
          return (
            <button
              key={d.device_id}
              role="tab"
              aria-selected={on}
              onClick={() => {
                setDeviceId(d.device_id);
                setProposed({});
                setMsg("");
                setErr("");
              }}
              data-motion
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${
                on
                  ? "border-ink bg-ink text-white shadow-sm"
                  : "border-line bg-surface text-ink hover:border-linestrong hover:bg-surface2"
              }`}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: statusColor(d.status) }} />
              <span>{d.name}</span>
              <span className={`tabular font-mono text-[11px] ${on ? "text-white/70" : "text-ink3"}`}>
                {formatScore(d.score)}
              </span>
            </button>
          );
        })}
      </div>

      {err && (
        <div role="alert" className="mb-5 rounded-2xl border border-badline bg-badsoft px-4 py-3 text-sm text-badstrong">
          {err}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[336px_minmax(0,1fr)_336px]">
        <section
          className="card order-2 min-w-0 self-start p-5 xl:sticky xl:top-24 xl:order-1"
          aria-label="Configuration"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="eyebrow">Configuration controls</p>
              <h2 className="mt-0.5 text-lg font-bold text-ink">{device.name}</h2>
            </div>
            {hasInsecure && (
              <button
                type="button"
                onClick={previewHardened}
                data-motion
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-brand/25 bg-brandsoft px-2.5 py-1 text-[11px] font-semibold text-brandink hover:bg-brand/15"
              >
                <ShieldCheck className="h-3.5 w-3.5" /> Harden all
              </button>
            )}
          </div>

          <ul className="mt-4 grid gap-3">
            {Object.keys(device.config).map((k) => {
              const r = rs[k];
              const on = view[k];
              const secure = on === r.secure_value;
              const changed = k in proposed;
              const penalty = totalWeight > 0 ? (100 * r.weight) / totalWeight : 0;
              return (
                <li
                  key={k}
                  className={`rounded-2xl border p-3.5 transition-colors ${
                    changed ? "border-violet/45 bg-violetsoft/45" : "border-line bg-surface"
                  }`}
                >
                  <label className="flex cursor-pointer items-center justify-between gap-3">
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-ink">{r.label}</span>
                        {changed && <Badge tone="violet">Modified</Badge>}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono text-ink3">Weight {r.weight}</span>
                        <span className={secure ? "font-semibold text-good" : "font-semibold text-bad"}>
                          {secure ? "secure" : `-${formatPenalty(penalty)} pts`}
                        </span>
                      </span>
                    </span>

                    <span className="flex shrink-0 items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-ink2">
                        {formatSettingState(on)}
                      </span>
                      <span className="relative inline-flex shrink-0 items-center">
                        <input
                          type="checkbox"
                          role="switch"
                          checked={on}
                          onChange={() => toggle(k)}
                          aria-label={r.label}
                          className="peer sr-only"
                        />
                        <span
                          aria-hidden
                          className={`inline-flex h-6 w-11 items-center rounded-full transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-blue ${
                            secure ? "bg-good" : "bg-bad"
                          }`}
                        >
                          <span
                            className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                              on ? "translate-x-5" : "translate-x-0.5"
                            }`}
                          />
                        </span>
                      </span>
                    </span>
                  </label>
                  <p className="mt-2 text-xs leading-relaxed text-ink2">{r.why}</p>
                </li>
              );
            })}
          </ul>

          <div className="mt-5 grid gap-2">
            <Button onClick={apply} disabled={!dirty || saving}>
              <Check className="h-4 w-4" /> Apply to simulation
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setProposed({});
                setMsg("");
              }}
              disabled={!dirty || saving}
            >
              <RotateCcw className="h-4 w-4" /> Reset scenario
            </Button>
            <Button variant="ghost" onClick={resetAll} disabled={saving}>
              Restore original demo state
            </Button>
          </div>
          {msg && (
            <p role="status" className="mt-3 rounded-xl border border-goodline bg-goodsoft px-3 py-2 text-xs font-medium text-goodstrong">
              {msg}
            </p>
          )}
        </section>

        <section className="order-1 grid min-w-0 content-start gap-4 xl:order-2" aria-label="Comparison">
          <div className="stage min-w-0 w-full overflow-hidden">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 pb-3 pt-4 text-center sm:gap-3 sm:px-5 sm:pt-5">
              <div className="min-w-0">
                <p className="eyebrow !text-white/55">Before</p>
                <p className="display tabular mt-1 text-4xl text-white sm:text-5xl md:text-6xl">
                  {formatScore(beforeScore)}
                </p>
                <p className="mt-1 text-xs text-white/65">
                  {sim?.device.before.risk.label ?? device.risk.label} risk
                </p>
              </div>
              <div className="flex flex-col items-center">
                <p
                  className={`tabular rounded-full px-3 py-1 font-display text-xl font-bold shadow-sm sm:px-4 sm:py-1.5 sm:text-2xl ${
                    !sim || deviceDelta === 0
                      ? "bg-white/10 text-white/65"
                      : deviceDelta > 0
                        ? "bg-[var(--delta-up)] text-night"
                        : "bg-[var(--delta-down)] text-night"
                  }`}
                  aria-live="polite"
                >
                  {sim ? formatDelta(deviceDelta) : "…"}
                </p>
                <ArrowRight className="mt-2 h-4 w-4 text-white/45" />
              </div>
              <div className="min-w-0">
                <p className="eyebrow !text-white/55">After (proposed)</p>
                <p className="display tabular mt-1 text-4xl text-white sm:text-5xl md:text-6xl">
                  {formatScore(afterScore)}
                </p>
                <p className="mt-1 text-xs text-white/65">
                  {sim?.device.after.risk.label ?? device.risk.label} risk
                </p>
              </div>
            </div>

            <RiskTrajectoryTrack before={beforeScore} after={afterScore} />

            <div className="h-[370px] border-t border-white/10 sm:h-[400px] md:h-[430px]">
              <AssetStage
                devices={preview}
                edges={devs.data.edges}
                selected={deviceId}
                onSelect={(id) => {
                  setDeviceId(id);
                  setProposed({});
                }}
              />
            </div>
          </div>

          {sim && (
            <dl className="grid min-w-0 gap-3 sm:grid-cols-3">
              <div className="card min-w-0 p-4">
                <dt className="text-xs font-medium text-ink3">Overall network score</dt>
                <dd className="tabular mt-1.5 font-display text-xl font-bold text-ink">
                  {sim.overall.before} → {sim.overall.after}{" "}
                  <span className={sim.overall.delta >= 0 ? "text-good" : "text-bad"}>
                    ({formatDelta(sim.overall.delta)})
                  </span>
                </dd>
              </div>
              <div className="card min-w-0 p-4">
                <dt className="text-xs font-medium text-ink3">{device.name} risk level</dt>
                <dd className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Badge tone={riskTone(sim.device.before.risk.id)}>{sim.device.before.risk.label}</Badge>
                  <span className="text-xs text-ink3">→</span>
                  <Badge tone={riskTone(sim.device.after.risk.id)}>{sim.device.after.risk.label}</Badge>
                </dd>
              </div>
              <div className="card min-w-0 p-4">
                <dt className="text-xs font-medium text-ink3">
                  Affected components ({sim.affected_devices.length})
                </dt>
                <dd className="mt-1.5 flex flex-wrap gap-1">
                  {sim.affected_devices.map((id) => (
                    <span
                      key={id}
                      className="rounded-md bg-surface2 px-2 py-0.5 text-xs font-medium text-ink"
                    >
                      {deviceLabel(id)}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
          )}

          <div className="card min-w-0 overflow-hidden p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-ink">Secure vs insecure comparison</h2>
              {sim && sim.changes.length > 0 && (
                <Badge tone="violet">{sim.changes.length} pending change{sim.changes.length > 1 ? "s" : ""}</Badge>
              )}
            </div>

            <div className="grid gap-2.5 sm:hidden">
              {sim?.device.after.items.map((a) => {
                const b = sim.device.before.items.find((x) => x.key === a.key)!;
                const changed = b.value !== a.value;
                return (
                  <div
                    key={a.key}
                    className={`rounded-xl border p-3 text-xs ${
                      changed ? "border-violet/45 bg-violetsoft/35" : "border-line bg-surface"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-semibold text-ink">
                      <span>{a.label}</span>
                      <span className="tabular font-mono text-ink2">
                        {formatPenalty(b.penalty)} → {formatPenalty(a.penalty)}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="text-ink3">Now:</span>
                      <span className="font-mono">{formatSettingState(b.value)}</span>
                      <Badge tone={b.secure ? "good" : "bad"}>{b.secure ? "secure" : "insecure"}</Badge>
                      <span className="text-ink3">→</span>
                      <span className="font-mono">{formatSettingState(a.value)}</span>
                      <Badge tone={a.secure ? "good" : "bad"}>{a.secure ? "secure" : "insecure"}</Badge>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line text-xs text-ink3">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Setting</th>
                    <th className="py-2 pr-3 font-medium">Current</th>
                    <th className="py-2 pr-3 font-medium">Proposed</th>
                    <th className="py-2 text-right font-medium">Penalty now → proposed</th>
                  </tr>
                </thead>
                <tbody>
                  {sim?.device.after.items.map((a) => {
                    const b = sim.device.before.items.find((x) => x.key === a.key)!;
                    const changed = b.value !== a.value;
                    return (
                      <tr
                        key={a.key}
                        className={`border-b border-line last:border-b-0 ${changed ? "bg-violetsoft/30" : ""}`}
                      >
                        <td className="py-2.5 pr-3 font-medium text-ink">{a.label}</td>
                        <td className="py-2.5 pr-3">
                          <span className="mr-1.5 font-mono text-xs text-ink2">{formatSettingState(b.value)}</span>
                          <Badge tone={b.secure ? "good" : "bad"}>{b.secure ? "secure" : "insecure"}</Badge>
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="mr-1.5 font-mono text-xs text-ink2">{formatSettingState(a.value)}</span>
                          <Badge tone={a.secure ? "good" : "bad"}>{a.secure ? "secure" : "insecure"}</Badge>
                        </td>
                        <td className="tabular py-2.5 text-right font-mono text-xs font-semibold text-ink">
                          {formatPenalty(b.penalty)} → {formatPenalty(a.penalty)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {sim && sim.changes.length > 0 && (
              <p className="mt-3 border-t border-line pt-3 text-xs text-ink2">
                Changes:{" "}
                {sim.changes
                  .map((c) => `${c.label} ${c.from ? "TRUE" : "FALSE"} → ${c.to ? "TRUE" : "FALSE"}`)
                  .join("; ")}
              </p>
            )}
          </div>
        </section>

        <aside className="order-3 grid min-w-0 content-start gap-4 xl:sticky xl:top-24 xl:max-h-[calc(100dvh-7.5rem)] xl:overflow-y-auto no-scrollbar">
          <NovaPanel nova={nova} title="NOVA explains this scenario" />
        </aside>
      </div>

      <SimulatedBanner>
        {sim?.disclaimer} Scores use the weights in <code>shared/scoring-rules.json</code>.
      </SimulatedBanner>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading what="simulator" />}>
      <Simulator />
    </Suspense>
  );
}
