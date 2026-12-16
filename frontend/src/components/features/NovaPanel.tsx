import { Sparkles } from "lucide-react";
import type { Nova } from "@/lib/api";
import { Badge } from "@/components/ui/primitives";

/** Renders NOVA's five-part structured answer with a compact, honest provider label. */
export function NovaPanel({
  nova,
  title = "NOVA analysis",
  loading = false,
}: {
  nova: Nova | null;
  title?: string;
  loading?: boolean;
}) {
  return (
    <section
      className="min-w-0 max-w-full overflow-hidden rounded-[24px] rounded-tl-[44px] border border-[var(--violet-line)]/80 bg-gradient-to-b from-[var(--nova-wash-from)] to-[var(--nova-wash-to)] p-5 text-ink shadow-[var(--shadow-1)]"
      aria-label={title}
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-night text-white shadow-sm">
          <Sparkles className="h-5 w-5 text-[var(--nova-on-night)]" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-bold leading-tight text-ink">{title}</h2>
            {nova && (
              <Badge tone={nova.live ? "good" : "violet"}>
                {nova.live ? "Live AI (Gemini)" : "Demo mode"}
              </Badge>
            )}
          </div>
          {nova && (
            <p className="mt-1 text-[11px] leading-snug text-ink2">
              {nova.live ? "Grounded in your live workspace data" : "Built from detection results · no LLM call"}
            </p>
          )}
        </div>
      </div>

      {!nova || loading ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-ink2">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-violet/25 border-t-violet" />
          <span>NOVA is thinking…</span>
        </div>
      ) : (
        <div className="mt-4 divide-y divide-ink/10 text-sm">
          <div className="pb-3">
            <h3 className="eyebrow !text-violet">1 · What happened</h3>
            <p className="mt-1 break-words leading-relaxed text-ink">{nova.what_happened}</p>
          </div>
          <div className="py-3">
            <h3 className="eyebrow !text-violet">2 · Why it matters</h3>
            <p className="mt-1 break-words leading-relaxed text-ink2">{nova.why_it_matters}</p>
          </div>
          <div className="py-3">
            <h3 className="eyebrow !text-violet">3 · Evidence</h3>
            <ul className="mt-1.5 grid gap-1.5 font-mono text-xs text-ink">
              {nova.evidence.map((e, i) => (
                <li
                  key={i}
                  className="break-words rounded-lg border border-white/75 bg-white/60 px-2.5 py-1.5 leading-snug"
                >
                  {e}
                </li>
              ))}
            </ul>
          </div>
          <div className="py-3">
            <h3 className="eyebrow !text-violet">4 · What to do</h3>
            <ul className="mt-1.5 grid gap-1.5 pl-4 text-ink">
              {nova.what_to_do.map((e, i) => (
                <li key={i} className="list-disc break-words leading-relaxed">
                  {e}
                </li>
              ))}
            </ul>
          </div>
          <div className="pt-3">
            <h3 className="eyebrow !text-violet">5 · What you can learn</h3>
            <p className="mt-1 break-words leading-relaxed text-ink2">{nova.what_to_learn}</p>
          </div>

          {nova.fallback_reason && (
            <p className="pt-3 text-xs text-warn">
              Live AI call failed ({nova.fallback_reason}); showing demo-mode answer.
            </p>
          )}
          <p className="pt-3 text-[11px] leading-snug text-ink2/80">{nova.disclaimer}</p>
        </div>
      )}
    </section>
  );
}
