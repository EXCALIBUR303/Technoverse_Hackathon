"use client";
import { useEffect, useState } from "react";
import { api, post, type Nova, type Scan } from "@/lib/api";
import { Badge, Button, PageHeader, ScoreRing, SimulatedBanner, sevTone } from "@/components/ui/primitives";
import { NovaPanel } from "@/components/features/NovaPanel";

export default function Scanner() {
  const [text, setText] = useState("");
  const [res, setRes] = useState<Scan | null>(null);
  const [nova, setNova] = useState<Nova | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { api<{ text: string }>("/scan/sample").then((s) => setText(s.text)).catch((e: Error) => setErr(e.message)); }, []);
  const run = async () => { setErr(""); setNova(null); try { setRes(await post<Scan>("/scan", { text })); } catch (e) { setErr((e as Error).message); } };
  const explain = async () => setNova(await post<Nova>("/nova", { topic: "scan", scan_text: text }));
  return (
    <>
      <PageHeader eyebrow="Security Scanner" title="Find risky configuration patterns">Paste a config or <code>.env</code> file (sample data only — do not paste real secrets). Matches are found with regex rules; secrets are masked and fingerprinted with SHA-256.</PageHeader>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5"><label htmlFor="cfg" className="eyebrow">Configuration</label>
          <textarea id="cfg" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} className="mt-2 h-96 w-full rounded-xl border border-line bg-night p-4 font-mono text-xs leading-6 text-goodonnight" />
          <div className="mt-3 flex flex-wrap gap-2"><Button onClick={run}>Start security scan</Button>
            <label className="cursor-pointer rounded-full border border-line px-5 py-2.5 text-sm font-medium hover:bg-surface2">Load file<input type="file" className="sr-only" accept=".env,.txt,.cfg,.ini,.yml,.yaml,.json" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} /></label>
            {res && <Button variant="violet" onClick={explain}>Ask NOVA to explain</Button>}</div>{err && <p role="alert" className="mt-2 text-sm text-bad">{err}</p>}</section>
        <section className="grid content-start gap-4">
          {!res ? <div className="card grid h-40 place-items-center text-ink3">Run a scan to see findings.</div> : (
            <>
              <div className="card flex items-center gap-6 p-5"><ScoreRing score={res.score} label="Scan score" /><div><p className="text-sm text-ink2">{res.findings.length} finding(s) in {res.lines_scanned} lines</p><div className="mt-2 flex flex-wrap gap-1.5">{Object.entries(res.counts).map(([k, v]) => <Badge key={k} tone={sevTone(k)}>{k} {v}</Badge>)}</div></div></div>
              <ul className="grid gap-3">{res.findings.map((f) => <li key={f.id} className="card p-4"><div className="flex items-start justify-between gap-3"><b className="text-sm">{f.title}</b><Badge tone={sevTone(f.severity)}>{f.severity}</Badge></div>
                <p className="mt-1 font-mono text-xs text-ink3">line {f.line}: {f.evidence}</p>{f.fingerprint && <p className="font-mono text-[11px] text-ink3">sha256: {f.fingerprint}…</p>}<p className="mt-2 text-sm text-ink2">{f.why}</p><p className="mt-1 text-sm"><b>Fix:</b> {f.fix}</p></li>)}</ul>
              {nova && <NovaPanel nova={nova} title="NOVA on this scan" />}
            </>
          )}
        </section>
      </div>
      <SimulatedBanner>{res?.disclaimer}</SimulatedBanner>
    </>
  );
}
