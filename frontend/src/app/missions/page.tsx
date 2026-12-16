"use client";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { useApi, type Mission } from "@/lib/api";
import { Badge, ErrorBox, Loading, PageHeader, SimulatedBanner } from "@/components/ui/primitives";
import { useManifest } from "@/components/3d/useManifest";
import { MISSION_ASSETS, THEMES } from "@/lib/themes";
import { Poster } from "@/components/3d/AssetViewer";

export default function Missions() {
  const { data, error } = useApi<{ missions: Mission[] }>("/missions");
  const assets = useManifest();
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="missions" />;

  const completed = data.missions.filter((m) => m.progress.status === "completed").length;

  return (
    <>
      <PageHeader
        eyebrow="Missions"
        title="Learn by deciding"
        right={
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink shadow-[var(--shadow-1)]">
            <CheckCircle2 className="h-4 w-4 text-good" />
            <span>
              {completed} of {data.missions.length} completed
            </span>
          </div>
        }
      >
        Four short interactive scenarios with immediate analytical feedback. Your answers and scores are saved.
      </PageHeader>

      <div className="rise grid gap-5 md:grid-cols-2">
        {data.missions.map((m) => {
          const hero = assets?.find((x) => x.id === MISSION_ASSETS[m.id]?.[0]);
          const dark = m.id === "network-control";
          const pct =
            m.progress.status === "completed"
              ? 100
              : Math.round((m.progress.answered / Math.max(1, m.progress.total)) * 100);

          return (
            <Link
              key={m.id}
              href={`/missions/${m.id}`}
              className={`group flex flex-col rounded-[28px] p-6 shadow-[var(--shadow-1)] hover:shadow-[var(--shadow-2)] md:p-7 ${THEMES[m.id]}`}
              data-motion
            >
              <div className="flex items-center justify-between gap-3 text-xs">
                <span
                  className={`rounded-full px-3 py-1 font-semibold ${
                    dark ? "bg-white/12 text-white" : "bg-white/75 text-ink"
                  }`}
                >
                  {m.difficulty}
                </span>
                <span className={`inline-flex items-center gap-1.5 font-medium ${dark ? "text-white/75" : "text-ink2"}`}>
                  <Clock className="h-3.5 w-3.5" />
                  {m.minutes} min · {m.step_count} tasks
                </span>
              </div>

              <div
                className={`my-4 grid h-48 place-items-center overflow-hidden rounded-2xl p-4 ${
                  dark ? "border border-white/10 bg-white/5" : "border border-black/5 bg-white/55"
                }`}
              >
                <Poster
                  asset={hero}
                  className="max-h-40 w-full drop-shadow-[0_14px_18px_rgba(14,23,44,0.16)] transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              <p className={`eyebrow ${dark ? "!text-white/60" : "!text-ink2"}`}>{m.category}</p>
              <h2 className="display mt-1 text-3xl md:text-4xl">{m.title}</h2>
              <p className={`mt-2 max-w-md text-sm leading-relaxed ${dark ? "text-white/80" : "text-ink2"}`}>
                {m.tagline}
              </p>

              <ul className="mt-4 text-sm">
                {m.objectives.map((o) => (
                  <li key={o} className="border-t border-current/12 py-2">
                    {o}
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-4">
                <div className={`mb-3 h-1.5 w-full overflow-hidden rounded-full ${dark ? "bg-white/12" : "bg-black/10"}`}>
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full rounded-full transition-all ${
                      m.progress.status === "completed"
                        ? "bg-[var(--status-healthy)]"
                        : dark
                          ? "bg-[var(--link-hot)]"
                          : "bg-brand"
                    }`}
                  />
                </div>
                <div className="flex items-center justify-between text-sm font-semibold">
                  <span>
                    {m.progress.status === "completed"
                      ? `Completed · ${m.progress.score}%`
                      : m.progress.status === "in_progress"
                        ? `In progress · ${m.progress.answered}/${m.progress.total}`
                        : "Start mission"}
                  </span>
                  {m.progress.status === "completed" ? (
                    <Badge tone="good">Done</Badge>
                  ) : (
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <SimulatedBanner>Mission artifacts (emails, URLs, apps, logs) are fictional.</SimulatedBanner>
    </>
  );
}
