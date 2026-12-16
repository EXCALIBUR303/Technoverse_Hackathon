"use client";
import { useApi } from "@/lib/api";
import { Badge, ErrorBox, Loading, PageHeader, SimulatedBanner } from "@/components/ui/primitives";

type A = {
  id: string;
  name: string;
  purpose: string;
  permissions: string[];
  needed: string[];
  excessive_permissions: string[];
  shares_data_with_third_parties: boolean;
  privacy_risk_points: number;
  risk_level: string;
};

export default function Privacy() {
  const { data, error } = useApi<{ apps: A[] }>("/privacy");
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="privacy" />;

  return (
    <>
      <PageHeader eyebrow="Privacy Center" title="Do permissions match purpose?">
        Each fictional app’s requested permissions are compared with what its stated purpose requires. Extra permissions
        add directly to privacy risk.
      </PageHeader>

      <div className="grid gap-5 md:grid-cols-2">
        {data.apps.map((a) => {
          const total = Math.max(1, a.permissions.length);
          const neededPct = (a.needed.length / total) * 100;
          const excessivePct = (a.excessive_permissions.length / total) * 100;

          return (
            <article key={a.id} className="card flex flex-col justify-between p-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-ink">{a.name}</h2>
                    <p className="mt-0.5 text-sm text-ink2">{a.purpose}</p>
                  </div>
                  <Badge tone={a.risk_level === "high" ? "bad" : a.risk_level === "medium" ? "warn" : "good"} dot>
                    {a.risk_level} risk
                  </Badge>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-xs text-ink3">
                    <span>
                      {a.needed.length} needed · {a.excessive_permissions.length} excessive
                    </span>
                    <span className="tabular font-mono font-semibold text-ink">{a.privacy_risk_points} pts</span>
                  </div>
                  <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-surface2">
                    {neededPct > 0 && <span style={{ width: `${neededPct}%` }} className="h-full bg-good" />}
                    {excessivePct > 0 && <span style={{ width: `${excessivePct}%` }} className="h-full bg-bad" />}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {a.permissions.map((p) => {
                    const excessive = a.excessive_permissions.includes(p);
                    return (
                      <span
                        key={p}
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          excessive
                            ? "border-badline bg-badsoft text-badstrong"
                            : "border-line bg-surface2/75 text-ink"
                        }`}
                      >
                        {p.replace(/_/g, " ")}
                        {excessive ? " · not needed" : ""}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-line pt-3 text-xs text-ink3">
                <span>Third-party data sharing</span>
                <Badge tone={a.shares_data_with_third_parties ? "warn" : "good"}>
                  {a.shares_data_with_third_parties ? "Yes" : "No"}
                </Badge>
              </div>
            </article>
          );
        })}
      </div>

      <SimulatedBanner>All apps are fictional.</SimulatedBanner>
    </>
  );
}
