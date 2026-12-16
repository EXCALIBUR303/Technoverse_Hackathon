"use client";
import { useEffect, useState } from "react";
import { Play, Shield, Sparkles, Terminal, Upload } from "lucide-react";
import { api, post, type Nova, type Scan } from "@/lib/api";
import { Badge, Button, PageHeader, ScoreRing, SimulatedBanner, sevTone } from "@/components/ui/primitives";
import { NovaPanel } from "@/components/features/NovaPanel";

export default function Scanner() {
  const [text, setText] = useState("");
  const [res, setRes] = useState<Scan | null>(null);
  const [nova, setNova] = useState<Nova | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ text: string }>("/scan/sample")
      .then((s) => setText(s.text))
      .catch((e: Error) => setErr(e.message));
  }, []);

  const run = async () => {
    setErr("");
    setNova(null);
    setBusy(true);
    try {
      setRes(await post<Scan>("/scan", { text }));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const explain = async () => {
    setErr("");
    try {
      setNova(await post<Nova>("/nova", { topic: "scan", scan_text: text }));
    } catch (e) {
      setErr(`NOVA explanation failed (${(e as Error).message}).`);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Security Scanner" title="Find risky configuration patterns">
        Paste a configuration or <code>.env</code> sample (fictional data only — never paste real credentials). Matches
        use deterministic regex rules; secrets are masked and fingerprinted with SHA-256.
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 bg-night px-4 py-2.5 text-xs text-white/75">
            <label htmlFor="cfg" className="inline-flex items-center gap-2 font-mono font-medium text-white">
              <Terminal className="h-3.5 w-3.5 text-[var(--link-hot)]" />
              sample.env · config input
            </label>
            <span className="font-mono text-[11px] text-white/55">
              {text ? `${text.split(/\r?\n/).length} lines` : "0 lines"}
            </span>
          </div>
          <textarea
            id="cfg"
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            className="block h-[400px] w-full resize-y border-0 bg-night p-4 font-mono text-xs leading-6 text-goodonnight focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2.5 border-t border-line bg-surface p-4">
            <Button onClick={run} disabled={busy}>
              <Play className="h-4 w-4" /> Start security scan
            </Button>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface2">
              <Upload className="h-4 w-4 text-ink3" />
              Load file
              <input
                type="file"
                className="sr-only"
                accept=".env,.txt,.cfg,.ini,.yml,.yaml,.json"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setText(await f.text());
                }}
              />
            </label>
            {res && (
              <Button variant="nova" onClick={explain}>
                <Sparkles className="h-4 w-4" /> Ask NOVA to explain
              </Button>
            )}
          </div>
          {err && (
            <p role="alert" className="border-t border-badline bg-badsoft px-4 py-2.5 text-sm text-badstrong">
              {err}
            </p>
          )}
        </section>

        <section className="grid content-start gap-4">
          {!res ? (
            <div className="card flex min-h-[490px] flex-col justify-between p-6 md:p-8">
              <div>
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-brandsoft text-brand">
                  <Shield className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-xl font-bold text-ink">Run a scan to see findings</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink2">
                  The sample buffer on the left contains realistic configuration issues for training. Click{" "}
                  <b className="text-ink">Start security scan</b> to evaluate it against deterministic security checks.
                </p>
              </div>
              <ul className="mt-6 grid gap-2.5 border-t border-line pt-5 text-xs text-ink2">
                <li className="flex items-center justify-between rounded-xl bg-surface2/60 px-3.5 py-2.5">
                  <span className="font-semibold text-ink">Secret detection &amp; masking</span>
                  <span className="font-mono text-ink3">SHA-256 prefix</span>
                </li>
                <li className="flex items-center justify-between rounded-xl bg-surface2/60 px-3.5 py-2.5">
                  <span className="font-semibold text-ink">Debug &amp; exposure flags</span>
                  <span className="font-mono text-ink3">DEBUG, DB host</span>
                </li>
                <li className="flex items-center justify-between rounded-xl bg-surface2/60 px-3.5 py-2.5">
                  <span className="font-semibold text-ink">Transport &amp; TLS checks</span>
                  <span className="font-mono text-ink3">HTTP vs HTTPS</span>
                </li>
              </ul>
            </div>
          ) : (
            <>
              <div className="card flex flex-wrap items-center gap-6 p-5">
                <ScoreRing score={res.score} label="Scan score" />
                <div className="min-w-0 flex-1">
                  <p className="eyebrow">Scan result</p>
                  <p className="mt-1 text-base font-bold text-ink">
                    {res.findings.length} finding(s) in {res.lines_scanned} lines
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {Object.entries(res.counts).map(([k, v]) => (
                      <Badge key={k} tone={sevTone(k)} dot>
                        {k} {v}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              <ul className="grid gap-3">
                {res.findings.map((f) => (
                  <li key={f.id} className="card p-4">
                    <div className="flex items-start justify-between gap-3">
                      <b className="text-sm font-bold text-ink">{f.title}</b>
                      <Badge tone={sevTone(f.severity)}>{f.severity}</Badge>
                    </div>
                    <p className="mt-1.5 break-all rounded-lg bg-surface2/75 px-2.5 py-1.5 font-mono text-xs text-ink">
                      line {f.line}: {f.evidence}
                    </p>
                    {f.fingerprint && (
                      <p className="mt-1 font-mono text-[11px] text-ink3">sha256: {f.fingerprint}…</p>
                    )}
                    <p className="mt-2 text-sm text-ink2">{f.why}</p>
                    <p className="mt-1.5 text-sm text-ink">
                      <b>Fix:</b> {f.fix}
                    </p>
                  </li>
                ))}
              </ul>

              {nova && <NovaPanel nova={nova} title="NOVA on this scan" />}
            </>
          )}
        </section>
      </div>

      <SimulatedBanner>{res?.disclaimer}</SimulatedBanner>
    </>
  );
}
