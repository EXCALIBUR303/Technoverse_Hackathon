"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { ArrowRight, CheckCircle2, RotateCcw, Sparkles } from "lucide-react";
import { post, useApi } from "@/lib/api";
import { Badge, Button, ErrorBox, Loading, PageHeader, ScoreRing, SimulatedBanner } from "@/components/ui/primitives";

const AssetViewer = dynamic(() => import("@/components/3d/AssetViewer"), {
  ssr: false,
  loading: () => <div className="stage h-44 w-full !rounded-2xl" />,
});

type Result = {
  title: string;
  status: string;
  score: number;
  correct: number;
  total: number;
  objectives: string[];
  nova_feedback: string;
  next_mission: string | null;
  decisions: {
    step_id: string;
    prompt: string;
    choice: string | null;
    correct: boolean;
    correct_choice: string;
    explanation: string;
  }[];
};

export default function Results() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error } = useApi<Result>(`/missions/${id}/result`);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading what="results" />;

  return (
    <>
      <PageHeader
        eyebrow="Mission results"
        title={data.title}
        right={
          <Link
            href="/missions"
            className="rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-surface2"
          >
            ← All missions
          </Link>
        }
      >
        {data.status === "completed"
          ? "Mission completed."
          : `Not finished yet: ${data.correct}/${data.total} answered correctly so far.`}
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="card grid justify-items-center gap-4 self-start p-6 text-center">
          {data.status === "completed" && (
            <div className="stage w-full overflow-hidden !rounded-2xl p-2">
              <AssetViewer ids={["digital-shield"]} size={2.1} tone="dark" className="h-44 w-full" />
            </div>
          )}
          <ScoreRing score={data.score} label="Mission score" />
          <p className="text-sm font-medium text-ink">
            {data.correct} correct · {data.total - data.correct} to review
          </p>
          <div className="grid w-full gap-2">
            {data.next_mission && (
              <Link
                href={`/missions/${data.next_mission}`}
                data-motion
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(36,81,245,0.22)] hover:bg-[var(--brand-hover)]"
              >
                Recommended next mission <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            <Button
              variant="ghost"
              className="w-full"
              onClick={async () => {
                await post(`/missions/${id}/reset`);
                router.push(`/missions/${id}`);
              }}
            >
              <RotateCcw className="h-4 w-4" /> Retry mission
            </Button>
          </div>
        </div>

        <div className="grid min-w-0 gap-5">
          <section className="rounded-[24px] rounded-tl-[44px] border border-[var(--violet-line)]/80 bg-gradient-to-b from-[var(--nova-wash-from)] to-[var(--nova-wash-to)] p-5 text-ink shadow-[var(--shadow-1)]">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-night text-white">
                <Sparkles className="h-4 w-4 text-[var(--nova-on-night)]" />
              </span>
              <div>
                <p className="eyebrow !text-violet">NOVA feedback</p>
                <p className="text-[11px] text-ink2">Demo mode · built from your mission answers</p>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink">{data.nova_feedback}</p>
          </section>

          <section className="card p-5 md:p-6">
            <h2 className="mb-3 text-lg font-bold text-ink">Learning outcomes</h2>
            <ul className="grid gap-2 text-sm text-ink2">
              {data.objectives.map((o) => (
                <li key={o} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-good" />
                  <span>{o}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-5 md:p-6">
            <h2 className="mb-3 text-lg font-bold text-ink">Your decisions</h2>
            <ul className="grid gap-3">
              {data.decisions.map((d) => (
                <li key={d.step_id} className="rounded-2xl border border-line bg-surface2/35 p-4 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-semibold text-ink">{d.prompt}</span>
                    <Badge tone={d.correct ? "good" : "bad"}>
                      {d.choice === null ? "unanswered" : d.correct ? "correct" : "incorrect"}
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink2">{d.explanation}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <SimulatedBanner />
    </>
  );
}
