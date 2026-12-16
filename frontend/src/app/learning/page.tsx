"use client";
import Link from "next/link";
import { ArrowRight, Award, CheckCircle2, Lock, Microscope } from "lucide-react";
import { useApi } from "@/lib/api";
import { Badge, ErrorBox, Loading, PageHeader, ScoreRing, SimulatedBanner } from "@/components/ui/primitives";

type L = {
  overall_progress: number;
  completed: number;
  total: number;
  categories: { category: string; mission_id: string; title: string; score: number; status: string }[];
  achievements: { id: string; title: string }[];
  investigations: { id: string; type: string; status: string }[];
  next_mission: { id: string; title: string } | null;
};

const MILESTONES = [
  { id: "first", title: "First mission completed", hint: "Finish any training scenario" },
  { id: "perfect", title: "Perfect score on a mission", hint: "Answer every task accurately" },
  { id: "all", title: "All missions completed", hint: "Complete all four tracks" },
] as const;

export default function Learning() {
  const { data, error } = useApi<L>("/learning");
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="progress" />;

  const unlockedIds = new Set(data.achievements.map((a) => a.id));

  return (
    <>
      <PageHeader eyebrow="Learning progress" title="What you know so far">
        Progress is stored from your mission answers and containment actions in the Investigation Lab.
      </PageHeader>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card flex flex-col items-center justify-between gap-4 p-6 text-center">
          <div>
            <p className="eyebrow">Overall readiness</p>
            <div className="mt-4 flex justify-center">
              <ScoreRing score={data.overall_progress} label="Overall progress" />
            </div>
            <p className="mt-3 text-sm font-medium text-ink2">
              {data.completed} of {data.total} missions completed
            </p>
          </div>
          {data.next_mission ? (
            <Link
              href={`/missions/${data.next_mission.id}`}
              data-motion
              className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(36,81,245,0.22)] hover:bg-[var(--brand-hover)]"
            >
              Next: {data.next_mission.title} <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Badge tone="good" dot>
              All missions complete
            </Badge>
          )}
        </section>

        <section className="card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-ink">Security knowledge</h2>
            <Link href="/missions" className="text-xs font-semibold text-brand hover:underline">
              View all missions →
            </Link>
          </div>
          <ul className="grid gap-4">
            {data.categories.map((c) => {
              const done = c.status === "completed";
              return (
                <li key={c.mission_id} className="rounded-xl border border-line bg-surface2/35 p-3.5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <Link href={`/missions/${c.mission_id}`} className="font-semibold text-ink hover:text-brand">
                      {c.category} <span className="font-normal text-ink3">· {c.title}</span>
                    </Link>
                    <Badge tone={done ? "good" : c.status === "in_progress" ? "blue" : "neutral"}>
                      {done ? `${c.score}%` : c.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface3">
                    <div
                      className={`h-full rounded-full transition-all ${done ? "bg-good" : "bg-brand"}`}
                      style={{ width: `${c.score}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card p-6">
          <div className="mb-4 flex items-center gap-2">
            <Award className="h-4 w-4 text-violet" />
            <h2 className="text-lg font-bold text-ink">Achievements</h2>
          </div>
          <ul className="grid gap-2.5">
            {MILESTONES.map((m) => {
              const unlocked = unlockedIds.has(m.id);
              const matched = data.achievements.find((a) => a.id === m.id);
              return (
                <li
                  key={m.id}
                  className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${
                    unlocked ? "border-violet/30 bg-violetsoft/55 text-ink" : "border-line bg-surface2/45 text-ink3"
                  }`}
                >
                  {unlocked ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet" />
                  ) : (
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-ink3" />
                  )}
                  <div>
                    <p className={`font-semibold ${unlocked ? "text-ink" : "text-ink2"}`}>
                      {matched?.title ?? m.title}
                    </p>
                    <p className="text-xs text-ink3">{m.hint}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Microscope className="h-4 w-4 text-brand" />
              <h2 className="text-lg font-bold text-ink">Previous investigations</h2>
            </div>
            <Link
              href="/investigation"
              className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-ink hover:bg-surface2"
            >
              Open Investigation Lab →
            </Link>
          </div>
          {data.investigations.length ? (
            <ul className="grid gap-2.5">
              {data.investigations.map((i) => (
                <li
                  key={i.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface2/35 px-4 py-3 text-sm"
                >
                  <Link
                    className="font-semibold text-ink hover:text-brand"
                    href={`/investigation?incident=${encodeURIComponent(i.id)}`}
                  >
                    {i.type}
                  </Link>
                  <Badge tone="good">{i.status}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-surface2/35 p-6 text-center">
              <p className="text-sm text-ink2">
                No investigations handled yet. Triage an incident and apply a simulated containment action to record your
                progress.
              </p>
              <Link
                href="/investigation"
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-surface2"
              >
                Go to Investigation Lab <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </section>
      </div>

      <SimulatedBanner />
    </>
  );
}
