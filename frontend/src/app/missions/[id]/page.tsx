"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, Mail, Terminal } from "lucide-react";
import { post, useApi, type Mission, type Progress } from "@/lib/api";
import { Badge, Button, ErrorBox, Loading, SimulatedBanner } from "@/components/ui/primitives";
import { MISSION_ASSETS, THEMES } from "@/lib/themes";
import dynamic from "next/dynamic";
import { useManifest } from "@/components/3d/useManifest";

const AssetViewer = dynamic(() => import("@/components/3d/AssetViewer"), {
  ssr: false,
  loading: () => <div className="h-48 w-full" />,
});

type Fb = { correct: boolean; correct_choice: string; explanation: string };
const s = (v: unknown) => (typeof v === "string" ? v : "");

export default function MissionRun() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: m, error, reload } = useApi<Mission>(`/missions/${id}`);
  const [override, setI] = useState<number | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [fb, setFb] = useState<Fb | null>(null);
  const assets = useManifest();

  if (error) return <ErrorBox error={error} />;
  if (!m) return <Loading what="mission" />;

  const dark = id === "network-control";
  const i = override ?? (m.progress.status === "completed" ? m.step_count : Math.min(m.progress.answered, m.step_count - 1));
  const step = m.steps[i];
  const done = m.progress.status === "completed" && i >= m.step_count;

  const submit = async () => {
    if (!choice) return;
    setFb(await post<Fb & { progress: Progress }>(`/missions/${id}/answer`, { step_id: step.id, choice }));
  };

  const next = () => {
    setChoice(null);
    setFb(null);
    if (i + 1 >= m.step_count) router.push(`/missions/${id}/results`);
    else setI(i + 1);
  };

  const restart = async () => {
    await post(`/missions/${id}/reset`);
    setI(0);
    setChoice(null);
    setFb(null);
    reload();
  };

  const art = step?.artifact ?? {};
  const lines = Array.isArray(art.lines) ? (art.lines as string[]) : [];

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <div
        className={`grid items-center gap-6 overflow-hidden rounded-[28px] p-6 shadow-[var(--shadow-1)] md:grid-cols-[1.2fr_1fr] md:p-8 ${THEMES[id]}`}
      >
        <div>
          <Link
            href="/missions"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              dark ? "bg-white/12 text-white hover:bg-white/20" : "bg-white/75 text-ink hover:bg-white"
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All missions
          </Link>
          <h1 className="display mt-4 text-4xl md:text-5xl">{m.title}</h1>
          <p className={`mt-3 text-xs font-semibold uppercase tracking-wider ${dark ? "text-white/70" : "text-ink2"}`}>
            {m.difficulty} · {m.category} · {m.minutes} min
          </p>
          <p className={`mt-2 max-w-md text-sm leading-relaxed ${dark ? "text-white/85" : "text-ink2"}`}>
            {m.tagline}
          </p>
        </div>

        <div
          className={`overflow-hidden rounded-2xl p-2 ${
            dark ? "border border-white/10 bg-white/5" : "border border-black/5 bg-white/55"
          }`}
        >
          <AssetViewer
            ids={(MISSION_ASSETS[id] ?? []).slice(0, 1)}
            size={2.1}
            tone={dark ? "dark" : "light"}
            className="h-48 w-full"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        {done ? (
          <div className="card grid gap-4 p-8 text-center">
            <h2 className="text-2xl font-bold text-ink">Mission complete</h2>
            <p className="text-sm text-ink2">You finished every task in {m.title}. Review your score or try again.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href={`/missions/${id}/results`}
                className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-hover)]"
              >
                View results
              </Link>
              <Button variant="ghost" onClick={restart}>
                Retry
              </Button>
            </div>
          </div>
        ) : (
          <div className="card p-6 md:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink2">
                Task {i + 1} of {m.step_count}
              </span>
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {Array.from({ length: m.step_count }).map((_, idx) => {
                  const completedStep = idx < i || (idx === i && !!fb);
                  const currentStep = idx === i && !fb;
                  return (
                    <span
                      key={idx}
                      className={`h-2 w-9 rounded-full transition-colors ${
                        completedStep
                          ? "bg-good"
                          : currentStep
                            ? "bg-brand"
                            : "bg-surface3"
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <h2 className="text-xl font-bold text-ink md:text-2xl">{step.prompt}</h2>

            {step.kind === "email" && (
              <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-surface">
                <div className="flex items-center justify-between border-b border-line bg-surface2/75 px-4 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                    <Mail className="h-3.5 w-3.5 text-brand" /> Simulated message
                  </span>
                  <Badge tone="neutral">Inspect carefully</Badge>
                </div>
                <div className="space-y-1.5 p-4 text-sm">
                  <p className="text-xs text-ink2">
                    <span className="font-semibold text-ink">From:</span>{" "}
                    <span className="font-mono">{s(art.from)}</span>
                  </p>
                  <p className="text-xs text-ink2">
                    <span className="font-semibold text-ink">Subject:</span> {s(art.subject)}
                  </p>
                  <p className="mt-3 border-t border-line pt-3 leading-relaxed text-ink">{s(art.body)}</p>
                </div>
              </div>
            )}

            {step.kind === "log" && (
              <div className="mt-4 overflow-hidden rounded-2xl border border-night3 bg-night">
                <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2 text-xs text-white/65">
                  <Terminal className="h-3.5 w-3.5 text-[var(--link-hot)]" />
                  <span className="font-mono">synthetic-auth.log</span>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-goodonnight">
                  {lines.map((line, idx) => `${String(idx + 1).padStart(2, "0")}  ${line}`).join("\n")}
                </pre>
              </div>
            )}

            {s(art.context) && (
              <p className="mt-4 rounded-xl border border-brand/20 bg-brandsoft/55 px-4 py-3 text-sm text-ink">
                {s(art.context)}
              </p>
            )}

            {s(art.app) && (
              <p className="mt-4 rounded-xl border border-line bg-surface2/70 px-4 py-3 text-sm text-ink">
                App under review: <b>{s(art.app)}</b>
              </p>
            )}

            <fieldset className="mt-5 grid gap-2.5" disabled={!!fb}>
              <legend className="sr-only">Choices</legend>
              {step.choices.map((c) => {
                const state = fb
                  ? c.id === fb.correct_choice
                    ? "border-good bg-goodsoft text-gooddeep"
                    : c.id === choice
                      ? "border-bad bg-badsoft text-baddeep"
                      : "border-line bg-surface opacity-70"
                  : c.id === choice
                    ? "border-brand bg-brandsoft/55 ring-1 ring-brand/30 text-ink"
                    : "border-line bg-surface text-ink hover:border-linestrong hover:bg-surface2/60";
                return (
                  <label
                    key={c.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-sm font-medium transition-colors ${state}`}
                  >
                    <input
                      type="radio"
                      name="c"
                      className="h-4 w-4 accent-brand"
                      checked={choice === c.id}
                      onChange={() => setChoice(c.id)}
                    />
                    <span>{c.label}</span>
                  </label>
                );
              })}
            </fieldset>

            {fb && (
              <div
                role="status"
                className={`mt-4 flex items-start gap-2.5 rounded-2xl border p-4 text-sm ${
                  fb.correct
                    ? "border-goodline bg-goodsoft text-gooddeep"
                    : "border-badline bg-badsoft text-baddeep"
                }`}
              >
                {fb.correct ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-good" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-bad" />
                )}
                <p>
                  <b>{fb.correct ? "Correct." : "Not quite."}</b> {fb.explanation}
                </p>
              </div>
            )}

            <div className="mt-6 flex justify-end">
              {fb ? (
                <Button onClick={next}>{i + 1 >= m.step_count ? "See results" : "Next task"}</Button>
              ) : (
                <Button onClick={submit} disabled={!choice}>
                  Check answer
                </Button>
              )}
            </div>
          </div>
        )}

        <aside aria-label="In this scene" className="grid grid-cols-2 gap-4 lg:grid-cols-1">
          {(MISSION_ASSETS[id] ?? []).slice(1).map((assetId) => (
            <figure key={assetId} className="stage !rounded-2xl p-3">
              <AssetViewer ids={[assetId]} size={2} tone="dark" className="h-40 w-full" />
              <figcaption className="mt-1 text-center text-xs font-medium text-white/80">
                {assets?.find((a) => a.id === assetId)?.name ?? assetId}
              </figcaption>
            </figure>
          ))}
        </aside>
      </div>

      <SimulatedBanner />
    </div>
  );
}
