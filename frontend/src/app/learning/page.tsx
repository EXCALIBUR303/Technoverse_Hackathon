"use client";
import Link from "next/link";
import { useApi } from "@/lib/api";
import { Badge, ErrorBox, Loading, PageHeader, ScoreRing, SimulatedBanner } from "@/components/ui/primitives";

type L = { overall_progress: number; completed: number; total: number; categories: { category: string; mission_id: string; title: string; score: number; status: string }[];
  achievements: { id: string; title: string }[]; investigations: { id: string; type: string; status: string }[]; next_mission: { id: string; title: string } | null };

export default function Learning() {
  const { data, error } = useApi<L>("/learning");
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="progress" />;
  return (
    <>
      <PageHeader eyebrow="Learning progress" title="What you know so far">Progress is stored from your real mission answers and investigation actions.</PageHeader>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card grid justify-items-center gap-3 p-6"><ScoreRing score={data.overall_progress} label="Overall progress" /><p className="text-sm text-ink2">{data.completed} of {data.total} missions completed</p>
          {data.next_mission ? <Link href={`/missions/${data.next_mission.id}`} className="w-full rounded-full bg-brand py-2.5 text-center text-sm font-semibold text-ink">Next: {data.next_mission.title}</Link> : <p className="text-sm text-good">All missions complete 🎉</p>}</div>
        <div className="card p-6 lg:col-span-2"><h2 className="mb-4 font-semibold">Security knowledge</h2>
          <ul className="grid gap-4">{data.categories.map((c) => <li key={c.mission_id}><div className="mb-1 flex justify-between text-sm"><Link href={`/missions/${c.mission_id}`} className="font-medium hover:underline">{c.category}</Link><span className="text-ink3">{c.status === "completed" ? `${c.score}%` : c.status.replace("_", " ")}</span></div><div className="h-2 rounded-full bg-surface2"><div className="h-2 rounded-full bg-violet" style={{ width: `${c.score}%` }} /></div></li>)}</ul></div>
        <div className="card p-6"><h2 className="mb-3 font-semibold">Achievements</h2>{data.achievements.length ? <ul className="grid gap-2">{data.achievements.map((a) => <li key={a.id}><Badge tone="violet">{a.title}</Badge></li>)}</ul> : <p className="text-sm text-ink3">Complete a mission to earn your first achievement.</p>}</div>
        <div className="card p-6 lg:col-span-2"><h2 className="mb-3 font-semibold">Previous investigations</h2>{data.investigations.length ? <ul className="grid gap-2">{data.investigations.map((i) => <li key={i.id} className="flex justify-between rounded-xl border border-line p-3 text-sm"><Link className="text-blue underline" href={`/investigation?incident=${encodeURIComponent(i.id)}`}>{i.type}</Link><Badge tone="good">{i.status}</Badge></li>)}</ul> : <p className="text-sm text-ink3">No investigations handled yet. Open the <Link className="text-blue underline" href="/investigation">Investigation Lab</Link>.</p>}</div>
      </div>
      <SimulatedBanner />
    </>
  );
}
