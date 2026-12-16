"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useApi, type Devices, type Incident, type Mission } from "@/lib/api";
import { Badge, ErrorBox, Loading, SimulatedBanner, riskTone, sevTone } from "@/components/ui/primitives";
import { NovaInsightCard } from "@/components/features/NovaInsightCard";
import { Poster } from "@/components/3d/AssetViewer";
import { useManifest } from "@/components/3d/useManifest";
import { MISSION_ASSETS } from "@/lib/themes";
import { BRAND } from "@/lib/brand";

const AssetStage = dynamic(() => import("@/components/3d/AssetStage"), { ssr: false, loading: () => <div className="grid h-full place-items-center text-sm text-white/60" role="status">Loading 3D world…</div> });

type Overview = { overall: Devices["overall"]; device_count: number; status_counts: Record<string, number>; recent_events: Incident[]; open_incidents: number; attack_paths: number;
  learning: { overall_progress: number; completed: number; total: number; next_mission: { id: string; title: string } | null } };

export default function Overview() {
  const router = useRouter();
  const ov = useApi<Overview>("/overview");
  const dv = useApi<Devices>("/devices");
  const ms = useApi<{ missions: Mission[] }>("/missions");
  const assets = useManifest();
  if (ov.error) return <ErrorBox error={ov.error} />;
  if (!ov.data || !dv.data) return <Loading what="overview" />;
  const o = ov.data;
  const attention = (o.status_counts.warning ?? 0) + (o.status_counts.critical ?? 0);
  return (
    <div className="rise grid gap-8">
      <section className="grid items-end gap-8 pt-4 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <p className="eyebrow mb-4">{BRAND.tagline}</p>
          <h1 className="display text-[clamp(2.75rem,6.4vw,5.5rem)]">Your security,<br />under control.</h1>
          <p className="mt-5 max-w-xl text-lg text-ink2">Find risky configuration, see how it spreads through your infrastructure, and fix what matters first.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/scanner" data-motion className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 font-semibold text-ink hover:brightness-95">Start security scan <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/world" data-motion className="inline-flex items-center rounded-full border border-ink/25 px-6 py-3 font-semibold hover:bg-surface">Explore the Cyber World</Link>
          </div>
        </div>
        <div aria-label="Security health">
          <div className="flex items-end justify-between gap-4 border-b border-ink pb-3">
            <p className="display tabular text-[clamp(4.5rem,9vw,8rem)]">{Math.round(o.overall.score)}</p>
            <div className="pb-2 text-right"><Badge tone={riskTone(o.overall.risk.id)}>{o.overall.risk.label} risk</Badge><p className="mt-1 text-xs text-ink3">simulated security health, of 100</p></div>
          </div>
          <ul>
            {([["Open incidents", o.open_incidents, "/investigation"], ["Attack paths", o.attack_paths, "/attack-paths"], [`Devices needing attention, of ${o.device_count}`, attention, "/world"]] as const).map(([k, v, href]) => (
              <li key={href}><Link href={href} data-motion className="group flex items-center justify-between border-b border-line py-2.5 hover:bg-surface">
                <span className="text-sm text-ink2">{k}</span>
                <span className="flex items-center gap-2"><span className="tabular font-display text-2xl font-semibold">{v}</span><ArrowUpRight className="h-4 w-4 text-ink3 group-hover:text-ink" /></span>
              </Link></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <div className="stage flex flex-col" aria-labelledby="infra">
          <div className="flex items-center justify-between gap-3 p-5 pb-0">
            <h2 id="infra" className="text-xl font-semibold">Connected infrastructure</h2>
            <Link href="/world" className="shrink-0 whitespace-nowrap text-sm text-white/70 hover:text-white">Open Cyber World →</Link>
          </div>
          <div className="min-h-[420px] flex-1"><AssetStage devices={dv.data.devices} edges={dv.data.edges} selected={null} onSelect={(id) => router.push(`/world?device=${id}`)} /></div>
        </div>
        <NovaInsightCard />
      </section>

      <section className="grid gap-10 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <div className="flex items-baseline justify-between border-b border-ink pb-2"><h2 className="text-2xl font-semibold">Suspicious events</h2><Link href="/investigation" className="text-sm font-medium text-blue hover:underline">{o.open_incidents} open →</Link></div>
          <ul>
            {o.recent_events.map((i) => (
              <li key={i.id} className="border-b border-line">
                <Link href={`/investigation?incident=${encodeURIComponent(i.id)}`} data-motion className="grid grid-cols-[84px_1fr] items-center gap-3 py-3 hover:bg-surface sm:grid-cols-[84px_1fr_auto]">
                  <Badge tone={sevTone(i.severity)}>{i.severity}</Badge>
                  <span><span className="block font-semibold">{i.event_type}</span><span className="text-sm text-ink3">{i.affected_system}</span></span>
                  <time className="hidden font-mono text-xs text-ink3 sm:block">{i.timestamp}</time>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="flex items-baseline justify-between border-b border-ink pb-2"><h2 className="text-2xl font-semibold">Missions</h2><Link href="/learning" className="text-sm font-medium text-blue hover:underline">{o.learning.completed} of {o.learning.total} complete →</Link></div>
          <ul>
            {ms.data?.missions.map((m) => (
              <li key={m.id} className="border-b border-line">
                <Link href={`/missions/${m.id}`} data-motion className="flex items-center gap-4 py-2 hover:bg-surface">
                  <span className="stage block h-14 w-14 shrink-0 overflow-hidden !rounded-xl p-1"><Poster asset={assets?.find((a) => a.id === MISSION_ASSETS[m.id]?.[0])} className="h-full w-full" /></span>
                  <span className="min-w-0 flex-1"><span className="block font-semibold">{m.title}</span><span className="text-sm text-ink3">{m.difficulty} · {m.minutes} min</span></span>
                  <span className="text-sm font-medium text-ink2">{m.progress.status === "completed" ? `${m.progress.score}%` : o.learning.next_mission?.id === m.id ? "Next" : ""}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <nav aria-label="Quick actions" className="flex flex-wrap gap-2">
        {([["/simulator", "Run What-If Simulation"], ["/investigation", "Open Investigation Lab"], ["/attack-paths", "View Attack Paths"], ["/drift", "Check Drift"], ["/passport", "Trust Passport"]] as const).map(([h, l]) => (
          <Link key={h} href={h} data-motion className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium hover:border-ink">{l}</Link>
        ))}
      </nav>
      <SimulatedBanner />
    </div>
  );
}
