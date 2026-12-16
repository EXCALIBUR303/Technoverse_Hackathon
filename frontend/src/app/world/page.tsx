"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Crosshair, RotateCcw, Sparkles, X } from "lucide-react";
import { useApi, type Devices, type Device } from "@/lib/api";
import { Badge, ErrorBox, Loading, SimulatedBanner, riskTone, statusColor } from "@/components/ui/primitives";
import { NetworkMap } from "@/components/features/NetworkMap";
import { formatPenalty, formatScore, formatSettingState } from "@/lib/format";

const AssetStage = dynamic(() => import("@/components/3d/AssetStage"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center text-sm text-white/60" role="status">
      Loading 3D world…
    </div>
  ),
});

const CHIP = "rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap";

function statusReason(d: Device): string {
  if (d.status === "isolated") return "Isolated in simulation";
  if (d.open_incidents.length > 0) {
    return `${d.open_incidents.length} open incident${d.open_incidents.length > 1 ? "s" : ""}`;
  }
  return d.status === "healthy" ? "Configuration secure" : "Raised by configuration risk";
}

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
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h1 className="text-2xl font-bold text-white md:text-3xl">Cyber World</h1>
              <p className="mt-0.5 text-xs text-white/70 md:text-sm">
                Network score <b className="tabular text-white">{formatScore(data.overall.score)}</b> ·{" "}
                <span className="capitalize">{data.overall.risk.label}</span> risk. Select a device to inspect it.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-full border border-white/12 bg-white/8 p-0.5" role="tablist" aria-label="View">
              {(
                [
                  ["3d", "3D world"],
                  ["network", "Network map"],
                ] as const
              ).map(([k, l]) => (
                <button
                  key={k}
                  role="tab"
                  aria-selected={view === k}
                  onClick={() => setView(k)}
                  data-motion
                  className={`${CHIP} ${view === k ? "bg-white text-night shadow-sm" : "text-white/80 hover:text-white"}`}
                >
                  {l}
                </button>
              ))}
            </div>

            <button
              onClick={() => setFocus((v) => !v)}
              aria-pressed={focus}
              disabled={!d}
              data-motion
              className={`${CHIP} flex items-center gap-1.5 border border-white/12 disabled:opacity-40 ${
                focus && d ? "bg-white text-night" : "bg-white/8 text-white hover:bg-white/15"
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" /> Focus mode
            </button>

            <button
              onClick={() => {
                setSelected(null);
                setFocus(false);
                setExpanded(false);
              }}
              data-motion
              title="Clear device selection and focus mode"
              className={`${CHIP} flex items-center gap-1.5 border border-white/12 bg-white/8 text-white hover:bg-white/15`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset view</span>
            </button>
          </div>
        </div>

        <div className="lg:flex">
          <div className="h-[440px] min-w-0 flex-1 md:h-[600px]">
            {view === "3d" ? (
              <AssetStage
                devices={data.devices}
                edges={data.edges}
                selected={selected}
                onSelect={setSelected}
                focus={focus}
              />
            ) : (
              <div className="flex h-full items-center justify-center p-4">
                <NetworkMap
                  dark
                  devices={data.devices}
                  edges={data.edges}
                  selected={selected}
                  onSelect={setSelected}
                  focus={focus}
                />
              </div>
            )}
          </div>

          {d && (
            <aside
              className="m-3 self-start rounded-[22px] border border-white/15 bg-surface p-5 text-ink shadow-2xl lg:w-[360px] lg:shrink-0"
              aria-live="polite"
              aria-label={`${d.name} details`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="eyebrow">{d.zone} zone</p>
                  <h2 className="mt-0.5 text-xl font-bold text-ink">{d.name}</h2>
                </div>
                <button
                  onClick={() => setSelected(null)}
                  aria-label="Close device details"
                  className="grid h-8 w-8 place-items-center rounded-full border border-line bg-surface text-ink hover:bg-surface2"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold capitalize text-ink">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: statusColor(d.status) }} />
                  {d.status}
                </span>
                <Badge tone={riskTone(d.risk.id)}>{statusReason(d)}</Badge>
              </div>

              <dl className="mt-3.5 grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-surface2/50 py-2.5 text-center">
                {(
                  [
                    ["Config score", formatScore(d.score)],
                    ["Connected", d.connected.length],
                    ["Incidents", d.open_incidents.length],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k} className="px-2">
                    <dd className="tabular font-display text-2xl font-bold text-ink">{v}</dd>
                    <dt className="text-[11px] font-medium text-ink3">{k}</dt>
                  </div>
                ))}
              </dl>

              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface2">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(4, Math.min(100, d.score))}%`, background: statusColor(d.status) }}
                />
              </div>

              {d.open_incidents[0] && (
                <div className="mt-3.5 rounded-xl border border-badline bg-badsoft/60 p-3 text-xs text-ink">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-badstrong uppercase">{d.open_incidents[0].severity}</span>
                    <span className="font-mono text-[11px] text-ink3">{d.open_incidents[0].id}</span>
                  </div>
                  <p className="mt-1 font-medium text-ink">{d.open_incidents[0].event_type}</p>
                </div>
              )}

              {expanded && (
                <ul className="mt-3.5 max-h-48 overflow-y-auto rounded-xl border border-line bg-surface2/35 px-3">
                  {d.items.map((i) => (
                    <li
                      key={i.key}
                      className="flex items-center justify-between gap-3 border-b border-line py-2 text-xs last:border-b-0"
                    >
                      <span className="min-w-0 font-medium text-ink">
                        {i.label}:{" "}
                        <span className="font-mono text-ink2">{formatSettingState(i.value)}</span>
                      </span>
                      <span className={`tabular shrink-0 font-mono font-semibold ${i.secure ? "text-good" : "text-bad"}`}>
                        {i.secure ? "secure" : `-${formatPenalty(i.penalty)}`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-4 grid gap-2">
                <Link
                  href={`/simulator?device=${d.device_id}`}
                  data-motion
                  className="flex items-center justify-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(36,81,245,0.22),0_8px_18px_-10px_rgba(36,81,245,0.55)] hover:bg-[var(--brand-hover)]"
                >
                  Open in Risk Simulator <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={`/nova?device=${d.device_id}`}
                  data-motion
                  className="flex items-center justify-center gap-2 rounded-full bg-violet px-5 py-2.5 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(104,66,255,0.22)] hover:bg-[var(--violet-deep)]"
                >
                  <Sparkles className="h-4 w-4" /> Ask NOVA
                </Link>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setExpanded((v) => !v)}
                    data-motion
                    className="rounded-full border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-surface2"
                  >
                    {expanded ? "Hide details" : "Inspect Device"}
                  </button>
                  <Link
                    href={
                      d.open_incidents[0]
                        ? `/investigation?incident=${encodeURIComponent(d.open_incidents[0].id)}`
                        : "/investigation"
                    }
                    data-motion
                    className="rounded-full border border-line bg-surface px-3 py-2 text-center text-xs font-semibold text-ink hover:bg-surface2"
                  >
                    View Security Events
                  </Link>
                </div>
              </div>
            </aside>
          )}
        </div>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-white/10 px-4 py-3" aria-label="Devices">
          {data.devices.map((x) => (
            <button
              key={x.device_id}
              onClick={() => setSelected(x.device_id)}
              aria-pressed={x.device_id === selected}
              data-motion
              className={`${CHIP} flex shrink-0 items-center gap-1.5 border ${
                x.device_id === selected
                  ? "border-white bg-white text-night shadow-sm"
                  : "border-white/12 bg-white/8 text-white/90 hover:bg-white/16"
              }`}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: statusColor(x.status) }} />
              <span>{x.name}</span>
              <span className="tabular font-mono opacity-65">{formatScore(x.score)}</span>
            </button>
          ))}
        </div>
      </section>
      <SimulatedBanner />
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading what="world" />}>
      <World />
    </Suspense>
  );
}
