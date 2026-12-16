"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Award,
  FileDiff,
  GitBranch,
  Microscope,
  SlidersHorizontal,
} from "lucide-react";
import { useApi, type Devices, type Incident, type Mission } from "@/lib/api";
import {
  Badge,
  ErrorBox,
  Loading,
  RiskSpectrumBar,
  SimulatedBanner,
  riskTone,
  sevTone,
} from "@/components/ui/primitives";
import { NovaInsightCard } from "@/components/features/NovaInsightCard";
import { Poster } from "@/components/3d/AssetViewer";
import { useManifest } from "@/components/3d/useManifest";
import { MISSION_ASSETS } from "@/lib/themes";
import { BRAND } from "@/lib/brand";
import { deviceLabel, formatScore } from "@/lib/format";

const AssetStage = dynamic(() => import("@/components/3d/AssetStage"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center text-sm text-white/60" role="status">
      Loading 3D world…
    </div>
  ),
});

type OverviewData = {
  overall: Devices["overall"];
  device_count: number;
  status_counts: Record<string, number>;
  recent_events: Incident[];
  open_incidents: number;
  attack_paths: number;
  learning: {
    overall_progress: number;
    completed: number;
    total: number;
    next_mission: { id: string; title: string } | null;
  };
};

const QUICK_LINKS = [
  { href: "/simulator", label: "Run What-If Simulation", icon: SlidersHorizontal },
  { href: "/investigation", label: "Open Investigation Lab", icon: Microscope },
  { href: "/attack-paths", label: "View Attack Paths", icon: GitBranch },
  { href: "/drift", label: "Check Drift", icon: FileDiff },
  { href: "/passport", label: "Trust Passport", icon: Award },
] as const;

export default function Overview() {
  const router = useRouter();
  const ov = useApi<OverviewData>("/overview");
  const dv = useApi<Devices>("/devices");
  const ms = useApi<{ missions: Mission[] }>("/missions");
  const assets = useManifest();

  if (ov.error) return <ErrorBox error={ov.error} />;
  if (!ov.data || !dv.data) return <Loading what="overview" />;

  const o = ov.data;
  const healthy = o.status_counts.healthy ?? 0;
  const warning = o.status_counts.warning ?? 0;
  const critical = o.status_counts.critical ?? 0;
  const isolated = o.status_counts.isolated ?? 0;
  const attention = warning + critical;
  const total = Math.max(1, o.device_count);

  const segments = [
    { key: "healthy", label: "Healthy", count: healthy, color: "var(--status-healthy)" },
    { key: "warning", label: "Warning", count: warning, color: "var(--status-warning)" },
    { key: "critical", label: "Critical", count: critical, color: "var(--status-critical)" },
    { key: "isolated", label: "Isolated", count: isolated, color: "var(--status-isolated)" },
  ];

  return (
    <div className="rise grid gap-7">
      <section className="grid items-center gap-8 pt-2 lg:grid-cols-[1.22fr_1fr]">
        <div>
          <p className="eyebrow mb-3 flex items-center gap-2">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-brand" />
            {BRAND.tagline}
          </p>
          <h1 className="display text-[clamp(2.65rem,5.8vw,5rem)] text-ink">
            Your security,
            <br />
            under control.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink2 md:text-lg">
            Find risky configuration, see how it spreads through your infrastructure, and fix what matters first.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/scanner"
              data-motion
              className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(36,81,245,0.22),0_10px_22px_-10px_rgba(36,81,245,0.55)] hover:bg-[var(--brand-hover)]"
            >
              Start security scan <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/world"
              data-motion
              className="inline-flex items-center rounded-full border border-line bg-surface px-6 py-3 text-sm font-semibold text-ink shadow-[var(--shadow-1)] hover:border-linestrong hover:bg-surface2"
            >
              Explore the Cyber World
            </Link>
          </div>
        </div>

        <div className="card p-5 md:p-6" aria-label="Security health">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-baseline gap-2.5">
              <p className="display tabular text-[3.5rem] leading-none text-ink md:text-[4.25rem]">
                {formatScore(o.overall.score)}
              </p>
              <div>
                <p className="font-mono text-xs font-medium text-ink3">/ 100</p>
                <p className="mt-0.5 text-xs font-medium text-ink2">Simulated security health</p>
              </div>
            </div>
            <div className="text-right">
              <Badge tone={riskTone(o.overall.risk.id)} dot>
                {o.overall.risk.label} risk
              </Badge>
              <p className="mt-1.5 text-xs text-ink3">
                {attention} of {o.device_count} devices flagged
              </p>
            </div>
          </div>

          <div className="mt-4">
            <RiskSpectrumBar score={o.overall.score} />
          </div>

          <div className="mt-4 border-t border-line pt-3.5">
            <div className="flex h-2 w-full gap-1 overflow-hidden rounded-full bg-surface2">
              {segments.map(
                (s) =>
                  s.count > 0 && (
                    <span
                      key={s.key}
                      style={{ width: `${(s.count / total) * 100}%`, background: s.color }}
                      className="h-full first:rounded-l-full last:rounded-r-full"
                      title={`${s.label}: ${s.count}`}
                    />
                  ),
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink2">
              {segments
                .filter((s) => s.count > 0 || s.key !== "isolated")
                .map((s) => (
                  <span key={s.key} className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                    <span className="tabular font-semibold text-ink">{s.count}</span> {s.label}
                  </span>
                ))}
            </div>
          </div>

          <ul className="mt-3 border-t border-line">
            {(
              [
                ["Open incidents", o.open_incidents, "/investigation"],
                ["Attack paths", o.attack_paths, "/attack-paths"],
                [`Devices needing attention, of ${o.device_count}`, attention, "/world"],
              ] as const
            ).map(([k, v, href]) => (
              <li key={href} className="border-b border-line last:border-b-0">
                <Link
                  href={href}
                  data-motion
                  className="group flex items-center justify-between py-2.5 transition-colors hover:text-brand"
                >
                  <span className="text-sm text-ink2 group-hover:text-ink">{k}</span>
                  <span className="flex items-center gap-2">
                    <span className="tabular font-display text-xl font-bold text-ink">{v}</span>
                    <ArrowUpRight className="h-4 w-4 text-ink3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_390px]">
        <div className="stage flex flex-col" aria-labelledby="infra">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-1 pt-5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 id="infra" className="text-xl font-semibold text-white">
                Connected infrastructure
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/8 px-2.5 py-0.5 text-xs text-white/80">
                <Activity className="h-3.5 w-3.5 text-[var(--link-hot)]" />
                {o.device_count} live nodes
              </span>
            </div>
            <Link
              href="/world"
              className="shrink-0 whitespace-nowrap rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-xs font-semibold text-white/90 transition-colors hover:bg-white/15"
            >
              Open Cyber World →
            </Link>
          </div>
          <div className="min-h-[450px] flex-1 md:min-h-[470px]">
            <AssetStage
              devices={dv.data.devices}
              edges={dv.data.edges}
              selected={null}
              onSelect={(id) => router.push(`/world?device=${id}`)}
            />
          </div>
        </div>
        <NovaInsightCard />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="card p-5 md:p-6">
          <div className="flex items-baseline justify-between border-b border-line pb-3">
            <h2 className="text-xl font-bold text-ink md:text-2xl">Suspicious events</h2>
            <Link href="/investigation" className="text-sm font-semibold text-brand hover:underline">
              {o.open_incidents} open →
            </Link>
          </div>
          <ul>
            {o.recent_events.map((i) => (
              <li key={i.id} className="border-b border-line last:border-b-0">
                <Link
                  href={`/investigation?incident=${encodeURIComponent(i.id)}`}
                  data-motion
                  className="group grid grid-cols-[88px_1fr] items-center gap-3 rounded-lg px-1 py-3 transition-colors hover:bg-surface2/70 sm:grid-cols-[88px_1fr_auto]"
                >
                  <Badge tone={sevTone(i.severity)} dot>
                    {i.severity}
                  </Badge>
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink group-hover:text-brand">{i.event_type}</span>
                    <span className="text-xs text-ink3 md:text-sm">{deviceLabel(i.affected_system)}</span>
                  </span>
                  <time className="hidden font-mono text-xs text-ink3 sm:block">{i.timestamp}</time>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-5 md:p-6">
          <div className="flex items-baseline justify-between border-b border-line pb-3">
            <h2 className="text-xl font-bold text-ink md:text-2xl">Missions</h2>
            <Link href="/learning" className="text-sm font-semibold text-brand hover:underline">
              {o.learning.completed} of {o.learning.total} complete →
            </Link>
          </div>
          <ul>
            {ms.data?.missions.map((m) => (
              <li key={m.id} className="border-b border-line last:border-b-0">
                <Link
                  href={`/missions/${m.id}`}
                  data-motion
                  className="group flex items-center gap-4 rounded-lg px-1 py-2.5 transition-colors hover:bg-surface2/70"
                >
                  <span className="stage block h-14 w-14 shrink-0 overflow-hidden !rounded-xl p-1.5 shadow-sm">
                    <Poster
                      asset={assets?.find((a) => a.id === MISSION_ASSETS[m.id]?.[0])}
                      className="h-full w-full"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink group-hover:text-brand">{m.title}</span>
                    <span className="text-xs text-ink3 md:text-sm">
                      {m.difficulty} · {m.minutes} min
                    </span>
                  </span>
                  <span className="shrink-0">
                    {m.progress.status === "completed" ? (
                      <Badge tone="good">{m.progress.score}%</Badge>
                    ) : o.learning.next_mission?.id === m.id ? (
                      <Badge tone="brand">Next</Badge>
                    ) : (
                      <ArrowUpRight className="h-4 w-4 text-ink3 group-hover:text-brand" />
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <nav aria-label="Quick actions" className="flex flex-wrap gap-2.5">
        {QUICK_LINKS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            data-motion
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink shadow-[var(--shadow-1)] hover:border-ink hover:bg-surface2"
          >
            <Icon className="h-4 w-4 text-ink3" />
            {label}
          </Link>
        ))}
      </nav>

      <SimulatedBanner />
    </div>
  );
}
