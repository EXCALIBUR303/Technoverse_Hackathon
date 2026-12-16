import { Sparkles } from "lucide-react";
import type { Nova } from "@/lib/api";
import { Badge } from "@/components/ui/primitives";

/** Renders NOVA's five-part structured answer with an honest provider label. */
export function NovaPanel({ nova, title = "NOVA analysis", loading = false }: { nova: Nova | null; title?: string; loading?: boolean }) {
  return (
    <section className="rounded-[24px] rounded-tl-[48px] bg-gradient-to-b from-[var(--nova-wash-from)] to-[var(--nova-wash-to)] p-5" aria-label={title} aria-live="polite">
      <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-night text-white"><Sparkles className="h-5 w-5" /></span>
        <div><h2 className="font-semibold">{title}</h2>{nova && <Badge tone={nova.live ? "good" : "violet"}>{nova.label}</Badge>}</div></div>
      {!nova || loading ? <p className="mt-4 text-sm text-ink2">NOVA is thinking…</p> : (
        <div className="mt-4 grid gap-3 text-sm">
          <div><h3 className="eyebrow">1 · What happened</h3><p>{nova.what_happened}</p></div>
          <div><h3 className="eyebrow">2 · Why it matters</h3><p>{nova.why_it_matters}</p></div>
          <div><h3 className="eyebrow">3 · Evidence</h3><ul className="list-disc pl-5">{nova.evidence.map((e, i) => <li key={i}>{e}</li>)}</ul></div>
          <div><h3 className="eyebrow">4 · What to do</h3><ul className="list-disc pl-5">{nova.what_to_do.map((e, i) => <li key={i}>{e}</li>)}</ul></div>
          <div><h3 className="eyebrow">5 · What you can learn</h3><p>{nova.what_to_learn}</p></div>
          {nova.fallback_reason && <p className="text-xs text-warn">Live AI call failed ({nova.fallback_reason}); showing demo-mode answer.</p>}
          <p className="text-[11px] text-ink2/80">{nova.disclaimer}</p>
        </div>
      )}
    </section>
  );
}
