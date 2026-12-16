"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldAlert, Target, Network } from "lucide-react";
import { useApi, type Devices, type Incident, type Mission } from "@/lib/api";
import { Badge, ErrorBox, Loading, ScoreRing, SimulatedBanner, riskTone, sevTone } from "@/components/ui/primitives";
import { NovaInsightCard } from "@/components/features/NovaInsightCard";
import { NetworkMap } from "@/components/features/NetworkMap";
import { BRAND } from "@/lib/brand";

type Overview = { overall: Devices["overall"]; device_count: number; status_counts: Record<string, number>; recent_events: Incident[]; open_incidents: number; attack_paths: number;
  learning: { overall_progress: number; completed: number; total: number; next_mission: { id: string; title: string } | null } };

export default function Overview() {
  const router = useRouter();
  const ov = useApi<Overview>("/overview");
  const dv = useApi<Devices>("/devices");
  const ms = useApi<{ missions: Mission[] }>("/missions");
  if (ov.error) return <ErrorBox error={ov.error} />;
  if (!ov.data || !dv.data) return <Loading what="overview" />;
  const o = ov.data;
  return (
    <div className="grid gap-6">
      <section className="grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="eyebrow mb-4">{BRAND.tagline}</p>
          <h1 className="text-5xl font-semibold leading-[1.02] tracking-tight md:text-7xl">Your Security.<br /><span className="text-brand">Under Control.</span></h1>
          <p className="mt-5 max-w-xl text-lg text-ink2">Find risky configuration patterns, understand what they mean, and prioritise practical fixes — with a 3D-ready network world, missions and an AI analyst called NOVA.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/scanner" className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 font-medium text-white hover:brightness-95">Start security scan <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/world" className="inline-flex items-center rounded-full border border-line bg-surface px-6 py-3 font-medium hover:bg-surface2">Explore platform</Link>
          </div>
          <p className="mt-4 text-xs text-ink3">Built for developers · Clear findings · Actionable guidance · Demo workspace with synthetic data</p>
        </div>
        <div className="card flex items-center justify-between gap-6 p-6">
          <div>
            <p className="eyebrow">Security overview · Demo workspace</p>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {[["Score", Math.round(o.overall.score)], ["Open incidents", o.open_incidents], ["Attack paths", o.attack_paths]].map(([k, v]) => (
                <div key={k as string} className="rounded-2xl border border-line p-3"><div className="text-xs text-ink3">{k}</div><div className="tabular mt-1 text-3xl font-semibold">{v}</div></div>
              ))}
            </div>
            <div className="mt-3"><Badge tone={riskTone(o.overall.risk.id)}>{o.overall.risk.label} risk</Badge> <span className="ml-1 text-xs text-ink3">{o.device_count} devices · {o.status_counts.warning + o.status_counts.critical} need attention</span></div>
          </div>
          <ScoreRing score={o.overall.score} />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="grid gap-6">
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 font-semibold"><Network className="h-4 w-4 text-blue" /> Connected infrastructure</h2><Link href="/world" className="text-sm text-blue hover:underline">Open Cyber World →</Link></div>
            <NetworkMap devices={dv.data.devices} edges={dv.data.edges} onSelect={(id) => router.push(`/world?device=${id}`)} />
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="card p-5">
              <h2 className="mb-3 flex items-center gap-2 font-semibold"><ShieldAlert className="h-4 w-4 text-warn" /> Recent suspicious events</h2>
              <ul className="grid gap-2">
                {o.recent_events.map((i) => (
                  <li key={i.id}><Link href={`/investigation?incident=${encodeURIComponent(i.id)}`} className="flex items-start justify-between gap-3 rounded-xl border border-line p-3 hover:bg-surface2">
                    <span className="text-sm"><span className="font-medium">{i.event_type}</span><br /><span className="text-xs text-ink3">{i.affected_system} · {i.timestamp}</span></span>
                    <Badge tone={sevTone(i.severity)}>{i.severity}</Badge></Link></li>
                ))}
              </ul>
            </div>
            <div className="card p-5">
              <h2 className="mb-3 flex items-center gap-2 font-semibold"><Target className="h-4 w-4 text-violet" /> Mission progress</h2>
              <p className="text-sm text-ink2">{o.learning.completed} of {o.learning.total} missions complete</p>
              <div className="mt-2 h-2 rounded-full bg-surface2"><div className="h-2 rounded-full bg-violet" style={{ width: `${o.learning.overall_progress}%` }} /></div>
              <ul className="mt-4 grid gap-2">
                {ms.data?.missions.map((m) => (
                  <li key={m.id}><Link href={`/missions/${m.id}`} className="flex items-center justify-between rounded-xl border border-line px-3 py-2 text-sm hover:bg-surface2"><span>{m.title}</span><Badge tone={m.progress.status === "completed" ? "good" : "neutral"}>{m.progress.status.replace("_", " ")}</Badge></Link></li>
                ))}
              </ul>
              {o.learning.next_mission && <p className="mt-3 text-xs text-ink3">Recommended next: <Link className="text-blue" href={`/missions/${o.learning.next_mission.id}`}>{o.learning.next_mission.title}</Link></p>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {[["/simulator", "Run What-If Simulation"], ["/investigation", "Open Investigation Lab"], ["/attack-paths", "View Attack Paths"], ["/drift", "Check Drift"], ["/passport", "Trust Passport"]].map(([h, l]) => (
              <Link key={h} href={h} className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium hover:bg-surface2">{l}</Link>
            ))}
          </div>
        </div>
        <NovaInsightCard className="self-start" />
      </section>
      <SimulatedBanner />
    </div>
  );
}
