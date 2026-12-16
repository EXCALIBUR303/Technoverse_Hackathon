"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Sparkles } from "lucide-react";
import { post, useApi, type Devices, type Incident, type Nova } from "@/lib/api";
import { Badge, Button, ErrorBox, Loading, SimulatedBanner } from "@/components/ui/primitives";
import { NovaPanel } from "@/components/features/NovaPanel";
import { deviceLabel } from "@/lib/format";
import dynamic from "next/dynamic";

const AssetViewer = dynamic(() => import("@/components/3d/AssetViewer"), {
  ssr: false,
  loading: () => <div className="h-52 w-full md:w-64" />,
});

type Ctx = "incident" | "simulation" | "scan" | "general";

const TOPICS: { id: Ctx; label: string }[] = [
  { id: "incident", label: "Incident" },
  { id: "simulation", label: "Simulator" },
  { id: "scan", label: "Config scan" },
  { id: "general", label: "General" },
];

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
  const [err, setErr] = useState("");

  if (inc.error) return <ErrorBox error={inc.error} />;
  if (!inc.data || !dev.data) return <Loading what="NOVA" />;

  const incId = incident || inc.data.incidents[0]?.id;
  const isLive = health.data?.nova_provider === "gemini";

  const ask = async (topic: Ctx = ctx) => {
    setCtx(topic);
    setBusy(true);
    setOut(null);
    setErr("");
    try {
      setOut(
        await post<Nova>("/nova", {
          topic,
          incident_id: incId,
          device_id: device,
          question: question || undefined,
          config: {},
        }),
      );
    } catch (e) {
      setErr(`NOVA request failed (${(e as Error).message}).`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="stage mb-7 grid items-center gap-6 p-6 md:grid-cols-[240px_1fr] md:p-8">
        <AssetViewer ids={["nova-core"]} float tone="dark" className="h-52 w-full md:w-60" />
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="eyebrow !text-[var(--nova-on-night)]">NOVA · AI security analyst</p>
            <Badge tone={isLive ? "good" : "violet"}>{isLive ? "Live AI (Gemini)" : "Demo mode"}</Badge>
          </div>
          <h1 className="display mt-2.5 text-3xl text-white md:text-5xl">
            Ask about real findings, not generic security.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/75 md:text-base">
            NOVA explains detections, scores, and scan results computed by this workspace.{" "}
            <span className="text-white/95">
              {isLive
                ? "Connected to Gemini."
                : "Demo mode (built from workspace detections — no external LLM key configured)."}
            </span>
          </p>
        </div>
      </div>

      {err && (
        <div role="alert" className="mb-5 rounded-2xl border border-badline bg-badsoft px-4 py-3 text-sm text-badstrong">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <section className="card p-5 lg:sticky lg:top-24">
          <p className="eyebrow">Analysis target</p>
          <h2 className="mt-0.5 text-xl font-bold text-ink">Context</h2>

          <div className="mt-4 grid grid-cols-2 gap-1.5" role="group" aria-label="Analyse">
            {TOPICS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setCtx(t.id)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  ctx === t.id
                    ? "border-ink bg-ink text-white"
                    : "border-line bg-surface2/50 text-ink2 hover:bg-surface2 hover:text-ink"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 text-sm">
            {ctx === "incident" && (
              <label className="grid grid-cols-1 gap-1.5">
                <span className="text-xs font-semibold text-ink2">Incident</span>
                <select
                  className="truncate rounded-xl border border-line bg-surface py-2 pl-3 pr-8 text-sm text-ink"
                  value={incId}
                  onChange={(e) => setIncident(e.target.value)}
                >
                  {inc.data.incidents.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.event_type} · {deviceLabel(i.affected_system)}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {ctx === "simulation" && (
              <label className="grid grid-cols-1 gap-1.5">
                <span className="text-xs font-semibold text-ink2">Device</span>
                <select
                  className="truncate rounded-xl border border-line bg-surface py-2 pl-3 pr-8 text-sm text-ink"
                  value={device}
                  onChange={(e) => setDevice(e.target.value)}
                >
                  {dev.data.devices.map((d) => (
                    <option key={d.device_id} value={d.device_id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="grid grid-cols-1 gap-1.5">
              <span className="text-xs font-semibold text-ink2">Optional question</span>
              <input
                className="rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink3"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Why does this matter?"
              />
            </label>

            <Button variant="nova" onClick={() => ask()} disabled={busy} className="mt-1 w-full">
              <Sparkles className="h-4 w-4" /> {busy ? "Analysing…" : "Ask NOVA"}
            </Button>
          </div>
        </section>

        {out ? (
          <NovaPanel nova={out} />
        ) : (
          <div className="card p-6 md:p-8">
            <p className="eyebrow">Quick prompts</p>
            <h2 className="mt-0.5 text-xl font-bold text-ink">Start with one of these</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {(
                [
                  ["incident", "Explain the selected incident"],
                  ["simulation", "Explain a device's settings"],
                  ["scan", "Explain the sample scan"],
                ] as const
              ).map(([topic, label]) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => ask(topic)}
                  disabled={busy}
                  data-motion
                  className="rounded-full border border-line bg-surface2/55 px-4 py-2 text-sm font-semibold text-ink hover:border-violet hover:bg-violetsoft/60"
                >
                  {label}
                </button>
              ))}
            </div>

            <p className="mt-8 text-xs font-semibold uppercase tracking-wider text-ink3">
              Every NOVA answer follows five structured parts
            </p>
            <ol className="mt-3 divide-y divide-line text-sm">
              {[
                ["01", "What happened", "Concise summary anchored in workspace telemetry"],
                ["02", "Why it matters", "Security impact and risk level implications"],
                ["03", "Evidence", "Exact log lines, weights, or scanner matches"],
                ["04", "What to do", "Concrete remediation steps ordered by impact"],
                ["05", "What you can learn", "Core defensive takeaway for real systems"],
              ].map(([num, part, desc]) => (
                <li key={part} className="flex items-start gap-3 py-3">
                  <span className="font-mono text-xs font-semibold text-violet">{num}</span>
                  <div>
                    <span className="font-semibold text-ink">{part}</span>
                    <span className="ml-2 text-ink3">— {desc}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      <SimulatedBanner />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading what="NOVA" />}>
      <Analyst />
    </Suspense>
  );
}
