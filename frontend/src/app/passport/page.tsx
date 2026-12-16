"use client";
import { Award, CheckCircle2, AlertTriangle } from "lucide-react";
import { useApi } from "@/lib/api";
import { Badge, ErrorBox, Loading, PageHeader, ScoreRing, SimulatedBanner } from "@/components/ui/primitives";
import { BRAND } from "@/lib/brand";
import { formatScore } from "@/lib/format";

type P = {
  grade: string;
  score: number;
  fingerprint: string;
  checks: { label: string; value: string | number; ok: boolean }[];
  disclaimer: string;
};

export default function Passport() {
  const { data, error } = useApi<P>("/passport");
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="passport" />;

  return (
    <>
      <PageHeader eyebrow="Trust Passport" title="A shareable trust summary">
        Combines configuration score, scan score, attack paths, drift, and privacy checks into one transparent summary.
      </PageHeader>

      <div className="mx-auto max-w-3xl overflow-hidden rounded-[28px] border border-line bg-surface shadow-[var(--shadow-2)]">
        <div className="stage !rounded-none px-7 py-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="eyebrow flex items-center gap-2 !text-white/65">
                <Award className="h-3.5 w-3.5 text-[var(--link-hot)]" />
                {BRAND.name} {BRAND.suffix} · demo workspace
              </p>
              <h2 className="mt-1 text-2xl font-bold text-white md:text-3xl">Trust Passport</h2>
            </div>
            <div
              className="grid h-20 w-20 place-items-center rounded-2xl border border-white/20 bg-white/10 font-display text-4xl font-bold text-white shadow-inner backdrop-blur-sm"
              aria-label={`Grade ${data.grade}`}
            >
              {data.grade}
            </div>
          </div>
        </div>

        <div className="grid gap-6 p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-6 border-b border-line pb-6">
            <ScoreRing score={data.score} label="Trust score" />
            <div>
              <p className="eyebrow">Composite trust index</p>
              <p className="tabular mt-1 font-display text-4xl font-bold text-ink">
                {formatScore(data.score)}
                <span className="text-lg font-medium text-ink3"> / 100</span>
              </p>
              <p className="mt-1 text-xs text-ink2">
                {data.checks.filter((c) => c.ok).length} of {data.checks.length} baseline checks passing
              </p>
            </div>
          </div>

          <ul className="grid gap-2.5">
            {data.checks.map((c) => (
              <li
                key={c.label}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface2/35 px-4 py-3 text-sm"
              >
                <span className="flex items-center gap-2.5 font-medium text-ink">
                  {c.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-good" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-warn" />
                  )}
                  {c.label}
                </span>
                <span className="flex items-center gap-2.5">
                  <b className="tabular font-mono text-xs text-ink">{c.value}</b>
                  <Badge tone={c.ok ? "good" : "warn"}>{c.ok ? "pass" : "attention"}</Badge>
                </span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 font-mono text-xs text-ink3">
            <span>Fingerprint {data.fingerprint}</span>
            <span>Synthetic workspace data</span>
          </div>
        </div>
      </div>

      <SimulatedBanner>{data.disclaimer} This passport is a training artefact, not a real certification.</SimulatedBanner>
    </>
  );
}
