"use client";
import Link from "next/link";
import { ArrowRight, FileDiff, ShieldCheck } from "lucide-react";
import { post, useApi } from "@/lib/api";
import { Badge, Button, ErrorBox, Loading, PageHeader, SimulatedBanner } from "@/components/ui/primitives";
import { formatSettingState } from "@/lib/format";

type Drift = {
  baseline: { digest: string; at: string } | null;
  current_digest: string;
  drifted: boolean;
  changes: { device_id: string; device_name: string; setting: string; from: boolean; to: boolean; regression: boolean }[];
};

export default function DriftPage() {
  const { data, error, setData } = useApi<Drift>("/drift");
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="drift" />;

  return (
    <>
      <PageHeader
        eyebrow="Drift Detector"
        title="Did anything change since the baseline?"
        right={
          <Button onClick={async () => setData(await post<Drift>("/drift/baseline"))}>
            <FileDiff className="h-4 w-4" /> {data.baseline ? "Set new baseline" : "Create baseline"}
          </Button>
        }
      >
        A SHA-256 digest of the canonical configuration snapshot is compared against your saved baseline. Apply changes
        in the{" "}
        <Link className="font-semibold text-brand hover:underline" href="/simulator">
          What-If Simulator
        </Link>{" "}
        and return here to inspect drift.
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.35fr]">
        <section className="card self-start p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">Snapshot integrity</h2>
            <Badge tone={!data.baseline ? "neutral" : data.drifted ? "warn" : "good"} dot>
              {!data.baseline ? "No baseline yet" : data.drifted ? "Drift detected" : "No drift"}
            </Badge>
          </div>
          <dl className="mt-4 grid gap-3 font-mono text-xs">
            <div className="rounded-xl border border-line bg-surface2/55 p-3">
              <dt className="font-sans text-[11px] font-semibold uppercase tracking-wider text-ink3">
                Baseline digest {data.baseline ? `· ${data.baseline.at.slice(0, 19).replace("T", " ")}` : ""}
              </dt>
              <dd className="mt-1 break-all text-ink">{data.baseline?.digest ?? "—"}</dd>
            </div>
            <div className="rounded-xl border border-line bg-surface2/55 p-3">
              <dt className="font-sans text-[11px] font-semibold uppercase tracking-wider text-ink3">Current digest</dt>
              <dd className="mt-1 break-all text-ink">{data.current_digest}</dd>
            </div>
          </dl>
        </section>

        <section className="card p-6">
          <h2 className="mb-3 text-lg font-bold text-ink">Configuration changes</h2>
          {data.changes.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-line bg-surface2/35 p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <ShieldCheck className="h-4 w-4 text-good" />
                <span>{data.baseline ? "Configuration matches the saved baseline." : "Create a baseline to start tracking changes."}</span>
              </div>
              <Link
                href="/simulator"
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-1.5 text-xs font-semibold text-ink hover:bg-surface2"
              >
                Open What-If Simulator <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <ul className="grid gap-2.5">
              {data.changes.map((c) => (
                <li
                  key={c.device_id + c.setting}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface2/35 px-4 py-3 text-sm"
                >
                  <span>
                    <b className="text-ink">{c.device_name}</b> ·{" "}
                    <span className="text-ink2">{c.setting.replace(/_/g, " ")}:</span>{" "}
                    <span className="font-mono text-xs font-semibold text-ink">
                      {formatSettingState(c.from)} → {formatSettingState(c.to)}
                    </span>
                  </span>
                  <Badge tone={c.regression ? "bad" : "good"}>
                    {c.regression ? "security regression" : "improvement"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <SimulatedBanner />
    </>
  );
}
