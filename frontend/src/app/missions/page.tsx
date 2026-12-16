"use client";
import Link from "next/link";
import { useApi, type Mission } from "@/lib/api";
import { Badge, ErrorBox, Loading, PageHeader, SimulatedBanner } from "@/components/ui/primitives";
import { useManifest } from "@/components/3d/useManifest";
import { THEMES } from "@/lib/themes";

export default function Missions() {
  const { data, error } = useApi<{ missions: Mission[] }>("/missions");
  const assets = useManifest();
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="missions" />;
  return (
    <>
      <PageHeader eyebrow="Missions" title="Learn by deciding">Four short scenarios with real feedback. Your answers and scores are saved.</PageHeader>
      <div className="grid gap-5 md:grid-cols-2">
        {data.missions.map((m) => {
          const a = (assets ?? []).filter((x) => x.used_by.includes(m.id));
          const done = a.filter((x) => x.status === "ready").length;
          return (
            <Link key={m.id} href={`/missions/${m.id}`} className={`group relative overflow-hidden rounded-[28px] bg-gradient-to-br p-7 shadow-[var(--shadow-1)] ${THEMES[m.id]}`} data-motion>
              <div className="flex items-center justify-between"><Badge tone="neutral">{m.difficulty}</Badge><span className="text-xs opacity-70">{m.minutes} min · {m.step_count} tasks</span></div>
              <h2 className="mt-6 text-3xl font-semibold">{m.title}</h2><p className="mt-2 max-w-sm opacity-80">{m.tagline}</p>
              <ul className="mt-5 grid gap-1 text-sm opacity-90">{m.objectives.map((o) => <li key={o}>• {o}</li>)}</ul>
              <div className="mt-6 flex items-center justify-between text-sm"><span className="font-medium">{m.progress.status === "completed" ? `Completed · ${m.progress.score}%` : m.progress.status === "in_progress" ? `In progress · ${m.progress.answered}/${m.progress.total}` : "Start mission →"}</span>
                <span className="text-xs opacity-70">3D assets: {done}/{a.length} ready</span></div>
            </Link>
          );
        })}
      </div>
      <SimulatedBanner>Mission artifacts (emails, URLs, apps, logs) are fictional.</SimulatedBanner>
    </>
  );
}
