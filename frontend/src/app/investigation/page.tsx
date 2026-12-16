"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { CheckCircle2, FileText, ShieldAlert } from "lucide-react";
import { api, post, useApi, type Incident, type Nova } from "@/lib/api";
import { Badge, Button, ErrorBox, Loading, PageHeader, SimulatedBanner, sevTone } from "@/components/ui/primitives";
import { NovaPanel } from "@/components/features/NovaPanel";
import { deviceLabel } from "@/lib/format";

const AssetViewer = dynamic(() => import("@/components/3d/AssetViewer"), {
  ssr: false,
  loading: () => <div className="stage h-44 !rounded-2xl" />,
});

/** Tripo model for each synthetic device. */
const DEVICE_ASSET: Record<string, string> = {
  core: "network-core",
  firewall: "firewall",
  "app-gateway": "gateway-router",
  "identity-gateway": "auth-gateway",
  "web-server": "server-rack",
  "data-vault": "data-vault",
  workstation: "workstation",
  "cloud-storage": "cloud-infra",
};

const ACTIONS = [
  ["mark_reviewed", "Mark as reviewed"],
  ["account_protection", "Simulate account protection"],
  ["isolate_device", "Simulate isolating device"],
] as const;

const SEV_ACCENT: Record<string, string> = {
  critical: "bg-[var(--status-critical)]",
  high: "bg-[var(--status-warning)]",
  medium: "bg-[var(--blue)]",
  low: "bg-[var(--status-unknown)]",
};

function Lab() {
  const q = useSearchParams();
  const list = useApi<{ incidents: Incident[] }>("/incidents");
  const [sel, setSel] = useState<string | null>(q.get("incident"));
  const [sevFilter, setSevFilter] = useState<"all" | "critical" | "high" | "medium">("all");
  const [nova, setNova] = useState<Nova | null>(null);
  const [report, setReport] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const incidents = list.data?.incidents ?? [];
  const filtered = sevFilter === "all" ? incidents : incidents.filter((i) => i.severity === sevFilter);
  const inc = incidents.find((i) => i.id === sel) ?? filtered[0] ?? incidents[0];
  const openCount = incidents.filter((i) => i.status === "open").length;

  useEffect(() => {
    if (!inc) return;
    let live = true;
    post<Nova>("/nova", { topic: "incident", incident_id: inc.id })
      .then((n) => {
        if (live) setNova(n);
      })
      .catch((e: Error) => {
        if (live) setErr(`NOVA explanation unavailable (${e.message}).`);
      });
    return () => {
      live = false;
    };
  }, [inc?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (list.error) return <ErrorBox error={list.error} />;
  if (!list.data) return <Loading what="incidents" />;

  const act = async (a: string) => {
    if (!inc) return;
    setBusy(true);
    setErr("");
    try {
      await post(`/incidents/${encodeURIComponent(inc.id)}/action`, { action: a });
      list.reload();
    } catch (e) {
      setErr(`Action failed (${(e as Error).message}).`);
    } finally {
      setBusy(false);
    }
  };

  const makeReport = async () => {
    if (!inc) return;
    setErr("");
    try {
      setReport(await api<string>(`/incidents/${encodeURIComponent(inc.id)}/report`));
    } catch (e) {
      setErr(`Report generation failed (${(e as Error).message}).`);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Investigation Lab" title="Triage, evidence, response">
        Every incident is produced by deterministic detection rules over synthetic events. Containment actions below are
        simulated.
      </PageHeader>

      {err && (
        <div role="alert" className="mb-5 rounded-2xl border border-badline bg-badsoft px-4 py-3 text-sm text-badstrong">
          {err}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[300px_minmax(0,1fr)_350px]">
        <aside className="card min-w-0 self-start p-3 xl:sticky xl:top-24 xl:max-h-[calc(100dvh-7.5rem)] xl:overflow-y-auto">
          <div className="flex items-center justify-between px-1.5 pb-2.5">
            <div>
              <p className="eyebrow">Incident queue</p>
              <p className="mt-0.5 text-xs font-medium text-ink2">
                {openCount} open · {incidents.length} total
              </p>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap gap-1 px-1" role="group" aria-label="Filter by severity">
            {(["all", "critical", "high", "medium"] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setSevFilter(level)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${
                  sevFilter === level
                    ? "bg-ink text-white"
                    : "bg-surface2 text-ink2 hover:bg-surface3 hover:text-ink"
                }`}
              >
                {level}
              </button>
            ))}
          </div>

          <nav aria-label="Incidents" className="grid gap-1.5">
            {filtered.map((i) => {
              const active = i.id === inc?.id;
              return (
                <button
                  key={i.id}
                  onClick={() => {
                    setSel(i.id);
                    setReport(null);
                    setNova(null);
                    setErr("");
                  }}
                  aria-current={active}
                  className={`relative block w-full overflow-hidden rounded-xl border p-3 pl-4 text-left transition-colors ${
                    active
                      ? "border-brand/35 bg-brandsoft/55 shadow-sm"
                      : "border-transparent bg-surface hover:border-line hover:bg-surface2/70"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`absolute inset-y-2 left-1.5 w-1 rounded-full ${SEV_ACCENT[i.severity] ?? "bg-ink3"}`}
                  />
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold leading-snug text-ink">{i.event_type}</span>
                    <Badge tone={sevTone(i.severity)}>{i.severity}</Badge>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-xs text-ink3">
                    <span>{deviceLabel(i.affected_system)}</span>
                    <span className="capitalize font-medium text-ink2">{i.status}</span>
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>

        {inc && (
          <div className="grid min-w-0 content-start gap-5">
            <section className="card min-w-0 p-5 md:p-6">
              <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_220px]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="eyebrow">{inc.id}</span>
                    <Badge tone={sevTone(inc.severity)} dot>
                      {inc.severity}
                    </Badge>
                    <Badge tone={inc.status === "open" ? "warn" : "good"}>{inc.status}</Badge>
                  </div>
                  <h2 className="mt-2 text-2xl font-bold text-ink">{inc.event_type}</h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink2">{inc.detection_reason}</p>
                </div>

                <div className="stage overflow-hidden !rounded-2xl p-2">
                  <AssetViewer
                    ids={[DEVICE_ASSET[inc.affected_system] ?? "inspection-device"]}
                    size={2.1}
                    tone="dark"
                    className="h-44 w-full"
                  />
                </div>
              </div>

              <div className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
                <div className="rounded-xl border border-line bg-surface2/55 p-3">
                  <div className="text-xs font-medium text-ink3">Affected infrastructure</div>
                  <Link
                    className="mt-1 inline-block font-semibold text-brand hover:underline"
                    href={`/world?device=${inc.affected_system}`}
                  >
                    {deviceLabel(inc.affected_system)} →
                  </Link>
                </div>
                <div className="rounded-xl border border-line bg-surface2/55 p-3">
                  <div className="text-xs font-medium text-ink3">User / Source IP</div>
                  <div className="mt-1 break-all font-mono text-xs font-medium text-ink">
                    {inc.user ?? "—"} · {inc.source_ip ?? "—"}
                  </div>
                </div>
                <div className="rounded-xl border border-line bg-surface2/55 p-3">
                  <div className="text-xs font-medium text-ink3">First seen</div>
                  <div className="mt-1 font-mono text-xs font-medium text-ink">{inc.timestamp}</div>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-line bg-surface2/45 p-4">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  <div>
                    <h3 className="text-sm font-bold text-ink">Risk assessment &amp; simulated playbook</h3>
                    <p className="mt-1 text-sm text-ink2">
                      Severity <b className="text-ink">{inc.severity}</b>. Recommended: {inc.recommended_action}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {ACTIONS.map(([a, l]) => (
                    <Button key={a} variant="ghost" disabled={busy} onClick={() => act(a)}>
                      {l}
                    </Button>
                  ))}
                  <Button variant="dark" onClick={makeReport}>
                    <FileText className="h-4 w-4" /> Generate investigation report
                  </Button>
                </div>
                {inc.actions.length > 0 && (
                  <ul className="mt-3 grid gap-1.5 border-t border-line pt-3 text-xs font-medium text-goodstrong">
                    {inc.actions.map((a, i) => (
                      <li key={i} className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span>{a.note}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            <section className="card min-w-0 p-5 md:p-6">
              <h3 className="mb-4 text-lg font-bold text-ink">Event timeline</h3>
              <ol className="relative grid gap-3.5 border-l-2 border-line pl-5">
                {inc.evidence.map((e) => (
                  <li key={e.event_id} className="relative text-sm">
                    <span
                      aria-hidden
                      className="absolute -left-[27px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand ring-4 ring-surface"
                    />
                    <span className="tabular font-mono text-xs text-ink3">{e.timestamp}</span>
                    <p className="mt-0.5 font-medium text-ink">{e.detail}</p>
                  </li>
                ))}
              </ol>
            </section>

            <section className="card min-w-0 overflow-hidden p-5 md:p-6" aria-label="Evidence table">
              <h3 className="mb-3 text-lg font-bold text-ink">Evidence · synthetic security logs</h3>

              <div className="grid gap-2.5 md:hidden">
                {inc.evidence.map((e) => (
                  <div key={e.event_id} className="rounded-xl border border-line bg-surface2/45 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-ink3">
                      <span className="font-semibold text-ink">{e.event_id}</span>
                      <span>{e.timestamp}</span>
                    </div>
                    <p className="mt-1.5 break-words text-sm font-medium text-ink">{e.detail}</p>
                    <div className="mt-1.5 flex flex-wrap justify-between gap-2 font-mono text-[11px] text-ink3">
                      <span>{e.event_type}</span>
                      <span>
                        {e.user} · {e.source_ip}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[500px] text-left font-mono text-xs [&_td]:py-2.5 [&_td]:pr-3 [&_td]:align-top [&_th]:pb-2 [&_th]:pr-3">
                  <thead className="border-b border-line text-ink3">
                    <tr>
                      <th className="font-medium">ID</th>
                      <th className="font-medium">Time</th>
                      <th className="font-medium">Detail</th>
                      <th className="font-medium">User · source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inc.evidence.map((e) => (
                      <tr key={e.event_id} className="border-b border-line last:border-b-0">
                        <td className="whitespace-nowrap font-semibold text-ink">{e.event_id}</td>
                        <td className="whitespace-nowrap text-ink2">{e.timestamp}</td>
                        <td>
                          <span className="font-sans text-sm font-medium text-ink">{e.detail}</span>
                          <span className="mt-0.5 block text-ink3">{e.event_type}</span>
                        </td>
                        <td className="whitespace-nowrap">
                          <span className="text-ink">{e.user}</span>
                          <span className="mt-0.5 block text-ink3">{e.source_ip}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {report && (
              <section className="card min-w-0 p-5 md:p-6">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="text-lg font-bold text-ink">Investigation report</h3>
                  <a
                    className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-brand hover:bg-surface2"
                    download={`${inc.id}.md`}
                    href={`data:text/markdown;charset=utf-8,${encodeURIComponent(report)}`}
                  >
                    Download .md
                  </a>
                </div>
                <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border border-line bg-surface2/60 p-4 font-mono text-xs leading-relaxed text-ink">
                  {report}
                </pre>
              </section>
            )}
          </div>
        )}

        <aside className="min-w-0 xl:sticky xl:top-24 xl:self-start xl:max-h-[calc(100dvh-7.5rem)] xl:overflow-y-auto no-scrollbar">
          <NovaPanel nova={nova} title="NOVA on this incident" />
        </aside>
      </div>

      <SimulatedBanner>
        All incidents, users and IPs are fictional. Containment actions are simulated and change only this demo’s state.
      </SimulatedBanner>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading what="lab" />}>
      <Lab />
    </Suspense>
  );
}
