"use client";
import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { useApi } from "@/lib/api";
import { Badge, ErrorBox, Loading, PageHeader, SimulatedBanner } from "@/components/ui/primitives";
import { humanizeTag } from "@/lib/format";

type ReportSection = { heading: string; items: string[] };

function parseReport(md: string): { scoreLine: string; sections: ReportSection[] } {
  const lines = md.split(/\r?\n/);
  let scoreLine = "";
  const sections: ReportSection[] = [];
  let current: ReportSection | null = null;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("# ") || line.startsWith("*")) continue;
    if (line.startsWith("**Overall score:**")) {
      scoreLine = line.replace(/\*\*/g, "");
      continue;
    }
    if (line.startsWith("## ")) {
      current = { heading: line.slice(3).trim(), items: [] };
      sections.push(current);
      continue;
    }
    if (line.startsWith("- ") && current) {
      current.items.push(line.slice(2).trim());
    }
  }
  return { scoreLine, sections };
}

function cleanItemText(text: string): string {
  return text.replace(/fix first: ([^\s]+)/i, (_, tag: string) => `fix first: ${humanizeTag(tag)}`);
}

function itemBadge(text: string): { tone: "bad" | "warn" | "blue" | "good" | "neutral"; label: string } | null {
  if (/\[critical\]|\(critical\)/i.test(text)) return { tone: "bad", label: "critical" };
  if (/\[high\]|\(high\)/i.test(text)) return { tone: "warn", label: "high" };
  if (/\[medium\]|\(medium\)/i.test(text)) return { tone: "blue", label: "medium" };
  if (/\(healthy\)|contained/i.test(text)) return { tone: "good", label: "healthy" };
  if (/\(warning\)/i.test(text)) return { tone: "warn", label: "warning" };
  return null;
}

export default function Reports() {
  const { data, error } = useApi<string>("/reports/summary");
  const [rawView, setRawView] = useState(false);

  const parsed = useMemo(() => (data ? parseReport(data) : null), [data]);

  if (error) return <ErrorBox error={error} />;
  if (data === null) return <Loading what="report" />;

  return (
    <>
      <PageHeader
        eyebrow="Reports"
        title="Security summary"
        right={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-full border border-line bg-surface p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setRawView(false)}
                className={`rounded-full px-3 py-1.5 ${!rawView ? "bg-ink text-white" : "text-ink2 hover:text-ink"}`}
              >
                Formatted
              </button>
              <button
                type="button"
                onClick={() => setRawView(true)}
                className={`rounded-full px-3 py-1.5 ${rawView ? "bg-ink text-white" : "text-ink2 hover:text-ink"}`}
              >
                Raw Markdown
              </button>
            </div>
            <a
              className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(36,81,245,0.22)] hover:bg-[var(--brand-hover)]"
              download="configshield-summary.md"
              href={`data:text/markdown;charset=utf-8,${encodeURIComponent(data)}`}
            >
              <Download className="h-4 w-4" /> Download Markdown
            </a>
          </div>
        }
      >
        Live security summary generated from scoring, scanner, attack-path, and incident state.
      </PageHeader>

      {rawView || !parsed ? (
        <pre className="card overflow-auto whitespace-pre-wrap p-6 font-mono text-xs leading-relaxed text-ink">
          {data}
        </pre>
      ) : (
        <div className="grid gap-5">
          {parsed.scoreLine && (
            <div className="card flex flex-wrap items-center justify-between gap-3 bg-surface p-5">
              <div>
                <p className="eyebrow">Workspace posture</p>
                <p className="mt-1 text-lg font-bold text-ink">{parsed.scoreLine}</p>
              </div>
              <Badge tone="blue">Live snapshot</Badge>
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-2">
            {parsed.sections.map((sec) => (
              <section key={sec.heading} className="card p-5 md:p-6">
                <h2 className="border-b border-line pb-2.5 text-lg font-bold text-ink">{sec.heading}</h2>
                <ul className="mt-3 divide-y divide-line text-sm">
                  {sec.items.map((item, idx) => {
                    const badge = itemBadge(item);
                    return (
                      <li key={idx} className="flex items-start justify-between gap-3 py-2.5">
                        <span className="leading-relaxed text-ink2">{cleanItemText(item)}</span>
                        {badge && <Badge tone={badge.tone}>{badge.label}</Badge>}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}

      <SimulatedBanner />
    </>
  );
}
