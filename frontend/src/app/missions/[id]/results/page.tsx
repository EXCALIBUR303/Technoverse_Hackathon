"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { post, useApi } from "@/lib/api";
import { Badge, Button, ErrorBox, Loading, PageHeader, ScoreRing, SimulatedBanner } from "@/components/ui/primitives";

const AssetViewer = dynamic(() => import("@/components/3d/AssetViewer"), { ssr: false, loading: () => <div className="h-40" /> });

type Result = { title: string; status: string; score: number; correct: number; total: number; objectives: string[]; nova_feedback: string; next_mission: string | null;
  decisions: { step_id: string; prompt: string; choice: string | null; correct: boolean; correct_choice: string; explanation: string }[] };

export default function Results() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error } = useApi<Result>(`/missions/${id}/result`);
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="results" />;
  return (
    <>
      <PageHeader eyebrow="Mission results" title={data.title}>{data.status === "completed" ? "Mission completed." : `Not finished yet: ${data.correct}/${data.total} answered correctly so far.`}</PageHeader>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="card grid justify-items-center gap-3 self-start p-6">{data.status === "completed" && <AssetViewer ids={["digital-shield"]} size={2} className="stage h-40 w-full !rounded-2xl" />}<ScoreRing score={data.score} label="Mission score" /><p className="text-sm">{data.correct} correct · {data.total - data.correct} to review</p>
          {data.next_mission && <Link href={`/missions/${data.next_mission}`} className="w-full rounded-full bg-brand py-2.5 text-center text-sm font-semibold text-ink">Recommended next mission →</Link>}
          <Button variant="ghost" onClick={async () => { await post(`/missions/${id}/reset`); router.push(`/missions/${id}`); }}>Retry mission</Button></div>
        <div className="grid gap-4">
          <div className="rounded-[24px] rounded-tl-[48px] bg-gradient-to-b from-[var(--nova-wash-from)] to-[var(--nova-wash-to)] p-5"><p className="eyebrow">NOVA feedback</p><p className="mt-1 text-sm">{data.nova_feedback}</p><p className="mt-2 text-xs text-ink2">Demo-mode feedback built from your answers.</p></div>
          <div className="card p-5"><h2 className="mb-3 font-semibold">Learning outcomes</h2><ul className="list-disc pl-5 text-sm text-ink2">{data.objectives.map((o) => <li key={o}>{o}</li>)}</ul></div>
          <div className="card p-5"><h2 className="mb-3 font-semibold">Your decisions</h2><ul className="grid gap-3">{data.decisions.map((d) => (
            <li key={d.step_id} className="rounded-2xl border border-line p-3 text-sm"><div className="flex items-start justify-between gap-3"><span className="font-medium">{d.prompt}</span><Badge tone={d.correct ? "good" : "bad"}>{d.choice === null ? "unanswered" : d.correct ? "correct" : "incorrect"}</Badge></div><p className="mt-1 text-ink2">{d.explanation}</p></li>))}</ul></div>
        </div>
      </div>
      <SimulatedBanner />
    </>
  );
}
