"use client";
import Link from "next/link";
import { useApi, type Mission } from "@/lib/api";
import { ErrorBox, Loading, PageHeader, SimulatedBanner } from "@/components/ui/primitives";
import { useManifest } from "@/components/3d/useManifest";
import { MISSION_ASSETS, THEMES } from "@/lib/themes";
import { Poster } from "@/components/3d/AssetViewer";

export default function Missions() {
  const { data, error } = useApi<{ missions: Mission[] }>("/missions");
  const assets = useManifest();
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="missions" />;
  return (
    <>
      <PageHeader eyebrow="Missions" title="Learn by deciding">Four short scenarios with real feedback. Your answers and scores are saved.</PageHeader>
      <div className="rise grid gap-4 md:grid-cols-2">
        {data.missions.map((m) => {
          const hero = assets?.find((x) => x.id === MISSION_ASSETS[m.id]?.[0]);
          return (
            <Link key={m.id} href={`/missions/${m.id}`} className={`group flex flex-col rounded-[28px] p-6 md:p-7 ${THEMES[m.id]}`} data-motion>
              <div className="flex items-center justify-between gap-3 text-sm"><span className="font-semibold">{m.difficulty}</span><span className="opacity-70">{m.minutes} min · {m.step_count} tasks</span></div>
              <div className="my-3 h-52"><Poster asset={hero} className="h-full w-full transition-transform duration-300 group-hover:scale-105" /></div>
              <h2 className="display text-4xl">{m.title}</h2><p className="mt-2 max-w-md opacity-80">{m.tagline}</p>
              <ul className="mt-4 text-sm">{m.objectives.map((o) => <li key={o} className="border-t border-current/15 py-1.5">{o}</li>)}</ul>
              <p className="mt-auto pt-4 font-semibold">{m.progress.status === "completed" ? `Completed · ${m.progress.score}%` : m.progress.status === "in_progress" ? `In progress · ${m.progress.answered}/${m.progress.total}` : "Start mission →"}</p>
            </Link>
          );
        })}
      </div>
      <SimulatedBanner>Mission artifacts (emails, URLs, apps, logs) are fictional.</SimulatedBanner>
    </>
  );
}
