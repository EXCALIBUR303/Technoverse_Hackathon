"use client";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ScanSearch, ShieldAlert } from "lucide-react";
import { useApi, type AttackPath } from "@/lib/api";
import { Badge, ErrorBox, Loading, PageHeader, SimulatedBanner, sevTone } from "@/components/ui/primitives";
import { deviceLabel, humanizeTag } from "@/lib/format";

export default function Paths() {
  const { data, error } = useApi<{ paths: AttackPath[]; scan_tags_used: string[] }>("/attack-paths");
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="attack paths" />;

  return (
    <>
      <PageHeader eyebrow="Attack Path Simulator" title="How small issues combine into big risk">
        Paths are derived from the current simulator configuration plus findings from the sample configuration scan. Fix
        the priority control first and the chain breaks.
      </PageHeader>

      {data.paths.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 p-10 text-center">
          <CheckCircle2 className="h-8 w-8 text-good" />
          <p className="text-lg font-bold text-ink">No attack paths in the current configuration</p>
          <p className="text-sm text-ink2">Every known combined exposure path is currently blocked.</p>
        </div>
      ) : (
        <ul className="grid gap-5">
          {data.paths.map((p) => (
            <li key={p.id} className="card p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="eyebrow">{p.id}</p>
                  <h2 className="mt-0.5 text-xl font-bold text-ink">{p.title}</h2>
                </div>
                <Badge tone={sevTone(p.severity)} dot>
                  {p.severity}
                </Badge>
              </div>

              <div className="my-5 flex flex-wrap items-center gap-2">
                {p.nodes.map((n, i) => {
                  const first = i === 0;
                  const last = i === p.nodes.length - 1;
                  return (
                    <span key={n} className="flex items-center gap-2">
                      <span
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold capitalize ${
                          last
                            ? "border-bad bg-badsoft2 text-baddeep"
                            : first
                              ? "border-bad/35 bg-badsoft text-badstrong"
                              : "border-line bg-surface2 text-ink"
                        }`}
                      >
                        {n.replace(/-/g, " ")}
                      </span>
                      {i < p.nodes.length - 1 && <ArrowRight className="h-4 w-4 text-ink3" />}
                    </span>
                  );
                })}
              </div>

              <p className="text-sm leading-relaxed text-ink2">{p.narrative}</p>

              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-ink3">
                <span className="font-medium text-ink2">Triggered by:</span>
                {p.requires.map((tag) => (
                  <span key={tag} className="rounded-md border border-line bg-surface2/75 px-2 py-0.5 font-medium text-ink">
                    {humanizeTag(tag)}
                  </span>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brandsoft px-3.5 py-1 text-xs font-semibold text-brandink">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Fix first: {humanizeTag(p.fix_first_label)}
                </span>

                <div className="flex flex-wrap gap-2">
                  {p.affected_devices.length > 0 ? (
                    p.affected_devices.map((d) => (
                      <Link
                        key={d}
                        href={`/simulator?device=${d}`}
                        data-motion
                        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-ink hover:bg-surface2"
                      >
                        Open {deviceLabel(d)} in simulator <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ))
                  ) : (
                    <Link
                      href="/scanner"
                      data-motion
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-ink hover:bg-surface2"
                    >
                      <ScanSearch className="h-3.5 w-3.5 text-brand" /> Inspect in Security Scanner
                    </Link>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <SimulatedBanner />
    </>
  );
}
