"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { post, useApi, type Mission, type Progress } from "@/lib/api";
import { Button, ErrorBox, Loading, SimulatedBanner } from "@/components/ui/primitives";
import { MISSION_ASSETS, THEMES } from "@/lib/themes";
import dynamic from "next/dynamic";
import { useManifest } from "@/components/3d/useManifest";

const AssetViewer = dynamic(() => import("@/components/3d/AssetViewer"), { ssr: false, loading: () => <div className="h-44" /> });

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
  const i = override ?? (m.progress.status === "completed" ? m.step_count : Math.min(m.progress.answered, m.step_count - 1));
  const step = m.steps[i];
  const done = m.progress.status === "completed" && i >= m.step_count;
  const submit = async () => { if (!choice) return; setFb(await post<Fb & { progress: Progress }>(`/missions/${id}/answer`, { step_id: step.id, choice })); };
  const next = () => { setChoice(null); setFb(null); if (i + 1 >= m.step_count) router.push(`/missions/${id}/results`); else setI(i + 1); };
  const restart = async () => { await post(`/missions/${id}/reset`); setI(0); setChoice(null); setFb(null); reload(); };
  const art = step?.artifact ?? {};
  const lines = Array.isArray(art.lines) ? (art.lines as string[]) : [];
  return (
    <>
      <div className={`mb-6 grid items-center gap-4 overflow-hidden rounded-[28px] p-6 md:grid-cols-[1fr_1.1fr] md:p-8 ${THEMES[id]}`}>
        <div>
          <Link href="/missions" className="text-sm font-medium opacity-70 hover:underline">← All missions</Link>
          <h1 className="display mt-4 text-4xl md:text-6xl">{m.title}</h1>
          <p className="mt-3 text-sm font-medium">{m.difficulty} · {m.category}</p>
          <p className="mt-2 max-w-md opacity-80">{m.tagline}</p>
        </div>
        <AssetViewer ids={(MISSION_ASSETS[id] ?? []).slice(0, 1)} size={2} className="h-44 w-full" />
      </div>
      <div className="mx-auto grid max-w-5xl grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
      {done ? (
        <div className="card grid gap-4 p-8 text-center"><h2 className="text-2xl font-semibold">Mission complete</h2><div className="flex justify-center gap-3"><Link href={`/missions/${id}/results`} className="rounded-full bg-brand px-6 py-2.5 font-semibold text-ink">View results</Link><Button variant="ghost" onClick={restart}>Retry</Button></div></div>
      ) : (
        <div className="card p-7">
          <div className="mb-4 flex items-center justify-between text-sm text-ink3"><span>Task {i + 1} of {m.step_count}</span><div className="h-1.5 w-40 rounded-full bg-surface2"><div className="h-1.5 rounded-full bg-brand" style={{ width: `${((i + (fb ? 1 : 0)) / m.step_count) * 100}%` }} /></div></div>
          <h2 className="text-xl font-semibold">{step.prompt}</h2>
          {step.kind === "email" && <div className="mt-4 rounded-2xl border border-line bg-surface2 p-4 text-sm"><p><b>From:</b> {s(art.from)}</p><p><b>Subject:</b> {s(art.subject)}</p><p className="mt-3">{s(art.body)}</p></div>}
          {step.kind === "log" && <pre className="mt-4 overflow-x-auto rounded-2xl bg-night p-4 font-mono text-xs leading-6 text-goodonnight">{lines.join("\n")}</pre>}
          {s(art.context) && <p className="mt-3 text-sm text-ink2">{s(art.context)}</p>}
          {s(art.app) && <p className="mt-3 rounded-xl bg-surface2 p-3 text-sm">App under review: <b>{s(art.app)}</b></p>}
          <fieldset className="mt-5 grid gap-2" disabled={!!fb}><legend className="sr-only">Choices</legend>
            {step.choices.map((c) => {
              const state = fb ? (c.id === fb.correct_choice ? "border-good bg-goodsoft" : c.id === choice ? "border-bad bg-badsoft" : "border-line") : c.id === choice ? "border-ink bg-surface2" : "border-line hover:bg-surface2";
              return <label key={c.id} className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 text-sm ${state}`}><input type="radio" name="c" className="accent-ink" checked={choice === c.id} onChange={() => setChoice(c.id)} />{c.label}</label>;
            })}
          </fieldset>
          {fb && <p role="status" className={`mt-4 rounded-2xl p-4 text-sm ${fb.correct ? "bg-goodsoft text-gooddeep" : "bg-badsoft text-baddeep"}`}><b>{fb.correct ? "Correct." : "Not quite."}</b> {fb.explanation}</p>}
          <div className="mt-5 flex justify-end">{fb ? <Button onClick={next}>{i + 1 >= m.step_count ? "See results" : "Next task"}</Button> : <Button onClick={submit} disabled={!choice}>Check answer</Button>}</div>
        </div>
      )}
        <aside aria-label="In this scene" className="grid grid-cols-2 gap-4 lg:grid-cols-1">
          {(MISSION_ASSETS[id] ?? []).slice(1).map((assetId) => (
            <figure key={assetId} className="stage !rounded-2xl p-3">
              <AssetViewer ids={[assetId]} size={2} className="h-36 w-full" />
              <figcaption className="text-center text-xs text-white/80">{assets?.find((a) => a.id === assetId)?.name ?? assetId}</figcaption>
            </figure>
          ))}
        </aside>
      </div>
      <SimulatedBanner />
    </>
  );
}
